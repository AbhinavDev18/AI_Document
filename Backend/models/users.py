from datetime import datetime
import uuid

def create_user(username, email, password):
    return {
        "_id": str(uuid.uuid4()),
        "username": username,
        "email": email,
        "password": password,
        "created_at": datetime.utcnow()
    }
