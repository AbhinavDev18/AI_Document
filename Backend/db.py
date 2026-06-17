from pymongo import MongoClient
from dotenv import load_dotenv
import os

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")

client = MongoClient(MONGO_URI)

db = client["rag_chatbot"]

users_collection = db["users"]
chats_collection = db["chats"]
messages_collection = db["messages"]

# Create indexes
users_collection.create_index(
    [("email", 1)],
    unique=True
)

chats_collection.create_index(
    [("user_id", 1)]
)

messages_collection.create_index(
    [("chat_id", 1)]
)

print("MongoDB connected successfully")
print("Indexes created successfully")
