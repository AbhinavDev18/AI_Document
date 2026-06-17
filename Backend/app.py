from flask import Flask, request, jsonify
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from werkzeug.utils import secure_filename

from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

from langchain_text_splitters import RecursiveCharacterTextSplitter

from langchain_community.document_loaders import (
    PyPDFLoader,
    UnstructuredPowerPointLoader,
    TextLoader,
    Docx2txtLoader
)

from datetime import datetime
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import PromptTemplate

from dotenv import load_dotenv
from pymongo import MongoClient

import bcrypt
import uuid
import os

load_dotenv()

app = Flask(__name__)

app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

jwt = JWTManager(app)

client = MongoClient(os.getenv("MONGO_URI"))

db = client["rag_chatbot"]

users_collection = db["users"]
chats_collection = db["chats"]
messages_collection = db["messages"]

embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=os.getenv("GEMINI_API_KEY")
)

@app.route("/register", methods=["POST"])
def register():

    data = request.get_json()

    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not username or not email or not password:
        return jsonify({
            "error": "Missing required fields"
        }), 400

    existing_user = users_collection.find_one({
        "email": email
    })

    if existing_user:
        return jsonify({
            "error": "Email already exists"
        }), 400

    hashed_password = bcrypt.hashpw(
        password.encode(),
        bcrypt.gensalt()
    )

    user = {
        "_id": str(uuid.uuid4()),
        "username": username,
        "email": email,
        "password": hashed_password.decode()
    }

    users_collection.insert_one(user)

    return jsonify({
        "message": "User registered successfully"
    }), 201

@app.route("/login", methods=["POST"])
def login():

    data = request.get_json()

    email = data.get("email")
    password = data.get("password")

    user = users_collection.find_one({
        "email": email
    })

    if not user:
        return jsonify({
            "error": "Invalid credentials"
        }), 401

    if not bcrypt.checkpw(
        password.encode(),
        user["password"].encode()
    ):
        return jsonify({
            "error": "Invalid credentials"
        }), 401

    token = create_access_token(
        identity=user["_id"]
    )

    return jsonify({
        "token": token
    })

@app.route("/me")
@jwt_required()
def me():

    user_id = get_jwt_identity()

    user = users_collection.find_one(
        {"_id": user_id},
        {"password": 0}
    )

    return jsonify(user)

@app.route("/chat", methods=["POST"])
@jwt_required()
def create_chat():

    user_id = get_jwt_identity()

    file = request.files.get("file")

    if not file:
        return jsonify({
            "error": "No file uploaded"
        }), 400

    filename = secure_filename(file.filename)

    if filename == "":
        return jsonify({
            "error": "Invalid filename"
        }), 400

    extension = filename.lower().split(".")[-1]

    allowed_extensions = [
        "pdf",
        "pptx",
        "txt",
        "docx"
    ]

    if extension not in allowed_extensions:
        return jsonify({
            "error": "Unsupported file type"
        }), 400

    os.makedirs("uploads", exist_ok=True)
    os.makedirs("chroma_db", exist_ok=True)

    unique_filename = (
        f"{uuid.uuid4()}_{filename}"
    )

    file_path = os.path.join(
        "uploads",
        unique_filename
    )

    file.save(file_path)

    if extension == "pdf":
        loader = PyPDFLoader(file_path)

    elif extension == "pptx":
        loader = UnstructuredPowerPointLoader(
            file_path
        )

    elif extension == "txt":
        loader = TextLoader(file_path)

    else:
        loader = Docx2txtLoader(file_path)

    docs = loader.load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200
    )

    chunks = splitter.split_documents(docs)

    chat_id = str(uuid.uuid4())

    vector_path = (
        f"./chroma_db/{chat_id}"
    )

    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=vector_path
    )

    chat = {
        "_id": chat_id,
        "user_id": user_id,
        "title": os.path.splitext(
            filename
        )[0],
        "filename": unique_filename,
        "vector_path": vector_path
    }

    chats_collection.insert_one(chat)

    return jsonify({
        "chat_id": chat_id,
        "title": chat["title"]
    }), 201

@app.route("/chats", methods=["GET"])
@jwt_required()
def list_chats():

    user_id = get_jwt_identity()

    chats = chats_collection.find(
        {"user_id": user_id},
        {
            "_id": 1,
            "title": 1
        }
    )

    result = []

    for chat in chats:
        result.append({
            "chat_id": chat["_id"],
            "title": chat["title"]
        })

    return jsonify(result), 200

@app.route("/chat/<chat_id>/query", methods=["POST"])
@jwt_required()
def query_chat(chat_id):

    user_id = get_jwt_identity()

    data = request.get_json()

    query = data.get("query")

    if not query:
        return jsonify({
            "error": "Query is required"
        }), 400

    chat = chats_collection.find_one({
        "_id": chat_id,
        "user_id": user_id
    })

    if not chat:
        return jsonify({
            "error": "Chat not found"
        }), 404

    vectorstore = Chroma(
        persist_directory=chat["vector_path"],
        embedding_function=embeddings
    )

    retriever = vectorstore.as_retriever(
        search_kwargs={"k": 5}
    )

    docs = retriever.invoke(query)

    context = "\n\n".join(
        doc.page_content
        for doc in docs
    )

    previous_messages = list(
        messages_collection.find(
            {"chat_id": chat_id}
        )
        .sort("created_at", -1)
        .limit(10)
    )

    previous_messages.reverse()

    history_text = ""

    for msg in previous_messages:

        history_text += (
            f"{msg['role']}: "
            f"{msg['content']}\n"
        )

    prompt = PromptTemplate.from_template(
        """
You are a helpful assistant.

Use the document context to answer.

Conversation History:
{history}

Document Context:
{context}

Question:
{question}

Answer:
"""
    )

    final_prompt = prompt.format(
        history=history_text,
        context=context,
        question=query
    )

    response = llm.invoke(final_prompt)

    answer = response.content

    messages_collection.insert_one({
        "_id": str(uuid.uuid4()),
        "chat_id": chat_id,
        "role": "user",
        "content": query,
        "created_at": datetime.utcnow()
    })

    messages_collection.insert_one({
        "_id": str(uuid.uuid4()),
        "chat_id": chat_id,
        "role": "assistant",
        "content": answer,
        "created_at": datetime.utcnow()
    })

    return jsonify({
        "answer": answer
    })

@app.route("/chat/<chat_id>/history", methods=["GET"])
@jwt_required()
def get_chat_history(chat_id):

    user_id = get_jwt_identity()

    chat = chats_collection.find_one({
        "_id": chat_id,
        "user_id": user_id
    })

    if not chat:
        return jsonify({
            "error": "Chat not found"
        }), 404

    messages = messages_collection.find(
        {"chat_id": chat_id}
    ).sort("created_at", 1)

    history = []

    for message in messages:

        history.append({
            "id": message["_id"],
            "role": message["role"],
            "content": message["content"],
            "created_at": message["created_at"]
        })

    return jsonify(history)

@app.route("/chat/<chat_id>", methods=["DELETE"])
@jwt_required()
def delete_chat(chat_id):

    user_id = get_jwt_identity()

    chat = chats_collection.find_one({
        "_id": chat_id,
        "user_id": user_id
    })

    if not chat:
        return jsonify({
            "error": "Chat not found"
        }), 404

    upload_path = os.path.join(
        "uploads",
        chat["filename"]
    )

    if os.path.exists(upload_path):
        os.remove(upload_path)

    if os.path.exists(chat["vector_path"]):
        shutil.rmtree(
            chat["vector_path"],
            ignore_errors=True
        )

    messages_collection.delete_many({
        "chat_id": chat_id
    })

    chats_collection.delete_one({
        "_id": chat_id
    })

    return jsonify({
        "message": "Chat deleted successfully"
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)


    







# from flask import Flask, request, jsonify
# from dotenv import load_dotenv
# from langchain_google_genai import ChatGoogleGenerativeAI
# from langchain_huggingface import HuggingFaceEmbeddings
# from langchain_chroma import Chroma
# from langchain_community.document_loaders import (
#     PyPDFLoader,
#     UnstructuredPowerPointLoader,
#     TextLoader,
#     Docx2txtLoader
# )
# from langchain_core.prompts import PromptTemplate
# from langchain_core.output_parsers import JsonOutputParser
# from langchain_core.runnables import RunnablePassthrough, RunnableLambda

# from sklearn.metrics.pairwise import cosine_similarity
# import numpy as np
# import uuid
# import os

# load_dotenv()

# GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# app = Flask(__name__)

# llm = ChatGoogleGenerativeAI(
#     model="gemini-2.5-flash",
#     google_api_key=GEMINI_API_KEY
# )

# embeddings = HuggingFaceEmbeddings(
#     model_name="sentence-transformers/all-MiniLM-L6-v2"
# )

# documents_store = {}

# # Structure:
# # documents_store = {
# #   chat_id: {
# #       "retriever": retriever,
# #       "history": [
# #           {
# #               "question": "...",
# #               "embedding": [...],
# #               "response": "..."
# #           }
# #       ]
# #   }
# # }

# @app.route("/newchat", methods=["POST"])
# def newchat():

#     file = request.files.get("file")

#     if not file:
#         return jsonify({"error": "No file uploaded"}), 400

#     if file.filename == "":
#         return jsonify({"error": "No file selected"}), 400

#     os.makedirs("uploads", exist_ok=True)

#     filename = file.filename + "_" + str(uuid.uuid4())

#     file_path = os.path.join("uploads", filename)
#     file.save(file_path)

#     if file.filename.endswith(".pdf"):
#         loader = PyPDFLoader(file_path)

#     elif file.filename.endswith(".pptx"):
#         loader = UnstructuredPowerPointLoader(file_path)

#     elif file.filename.endswith(".txt"):
#         loader = TextLoader(file_path)

#     elif file.filename.endswith(".docx"):
#         loader = Docx2txtLoader(file_path)

#     else:
#         return jsonify({"error": "Unsupported file type"}), 400

#     docs = loader.load()

#     text_splitter = RecursiveCharacterTextSplitter(
#         chunk_size=1000,
#         chunk_overlap=200
#     )
#     chunks = text_splitter.split_documents(docs)

#     chat_id = str(uuid.uuid4())

#     chroma = Chroma.from_documents(
#         chunks,
#         embeddings,
#         persist_directory=f"./chroma_db/{chat_id}"
#     )

#     retriever = chroma.as_retriever()

#     documents_store[chat_id] = {
#         "retriever": retriever,
#         "title": file.filename.split(".")[0],
#         "filename": filename,
#         "history": []
#     }

#     return jsonify({
#         "chat_id": chat_id
#     })

# @app.route("/chat/<chat_id>/query", methods=["POST"])
# def query_chat(chat_id):

#     if chat_id not in documents_store:
#         return jsonify({"error": "Chat not found"}), 404

#     data = request.get_json()

#     query = data.get("query")

#     if not query:
#         return jsonify({"error": "No query provided"}), 400

#     query_embedding = embeddings.embed_query(query)

#     history = documents_store[chat_id]["history"]

#     for item in history:

#         similarity = cosine_similarity(
#             [query_embedding],
#             [item["embedding"]]
#         )[0][0]

#         if similarity > 0.95:

#             return jsonify({
#                 "response": item["response"],
#                 "cached": True,
#                 "similarity": float(similarity)
#             })

#     retriever = documents_store[chat_id]["retriever"]

#     docs = retriever.invoke(query)

#     context = "\n\n".join(
#         doc.page_content
#         for doc in docs
#     )

#     prompt = PromptTemplate.from_template("""
# You are a helpful assistant.

# Use the provided context as the primary source.

# Context:
# {context}

# Question:
# {question}

# Return ONLY valid JSON in this format:

# {{
#     "answer": "your answer"
# }}
# """)

#     chain = (
#         {
#             "context": RunnableLambda(
#                 lambda q: "\n\n".join(
#                     d.page_content
#                     for d in retriever.invoke(q)
#                 )
#             ),
#             "question": RunnablePassthrough()
#         }
#         | prompt
#         | llm
#         | JsonOutputParser()
#     )

#     response = chain.invoke(query)

#     history.append({
#         "question": query,
#         "embedding": query_embedding,
#         "response": response
#     })

#     return jsonify({
#         "response": response,
#         "cached": False
#     })

# @app.route("/chat/<chat_id>/history", methods=["GET"])
# def get_chat_history(chat_id):
#     if chat_id not in documents_store:
#         return jsonify({"error": "Chat not found"}), 404

#     history = documents_store[chat_id]["history"]
#     return jsonify(history)

# @app.route("/chat/<chat_id>", methods=["DELETE"])
# def delete_chat(chat_id):
#     if chat_id not in documents_store:
#         return jsonify({"error": "Chat not found"}), 404

#     del documents_store[chat_id]
#     os.remove(f"./chroma_db/{chat_id}")
#     os.remove(f"./uploads/{documents_store[chat_id]['filename']}")
#     return jsonify({"message": "Chat deleted successfully"})

# @app.route("/list-chats", methods=["GET"])
# def list_chats():
#     chats = []
#     for chat_id, chat_data in documents_store.items():
#         chats.append({
#             "chat_id": chat_id,
#             "title": chat_data["title"]
#         })
#     return jsonify(chats)

# if __name__ == "__main__":
#     app.run(debug=True)
