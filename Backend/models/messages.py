from datetime import datetime
import uuid

def create_message(chat_id, role, content):
    return {
        "_id": str(uuid.uuid4()),
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": datetime.utcnow()
    }
