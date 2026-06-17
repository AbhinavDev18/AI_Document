from datetime import datetime
import uuid

def create_chat(user_id, title, filename):

    chat_id = str(uuid.uuid4())

    return {
        "_id": chat_id,
        "user_id": user_id,
        "title": title,
        "filename": filename,
        "vector_path": f"./chroma_db/{chat_id}",
        "created_at": datetime.utcnow()
    }
