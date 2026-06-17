# DocuChat AI 📄💬

DocuChat AI is a modern, production-ready full-stack web application that allows users to upload documents (PDF, DOCX, PPTX, TXT) and hold interactive, context-aware chat conversations about their content. The AI answers are grounded in document context fetched via a retrieval-augmented generation (RAG) pipeline.

Inspired by premium interfaces like Claude and ChatGPT, the application features an elegant responsive design, light/dark mode transitions, a custom Markdown parser, and is built using a custom vanilla CSS system.

---

## Key Features

- **JWT Authentication**: Secure user registration, login, and token-based API request authorization.
- **Multi-Format Document Upload**: Support for PDF, Word (`.docx`), PowerPoint (`.pptx`), and plain text (`.txt`) files.
- **RAG Architecture**:
  - Text splitting and chunking via LangChain.
  - Sentence-transformer vector embeddings.
  - Chroma vector store local instance per chat workspace.
  - Generative responses powered by the Google Gemini API (`gemini-2.5-flash`).
  - MongoDB storage for users, chat metadata, and conversation histories.
- **Premium User Interface**:
  - Auto-growing textareas, drag-and-drop file uploaders, and animated typing indicators.
  - Native Light / Dark theme toggles.
  - Custom Markdown text engine to safely render code snippets, list blocks, and bold formats without external markdown packages.
  - Pure SVG visual icons without external font/icon library dependencies.
  - Fully responsive drawer mechanics for smartphones and tablets.

---

## Tech Stack

### Frontend
- **Framework**: React (Vite)
- **Styling**: Vanilla CSS (CSS3 variables, flexbox, grid, transitions)
- **Icons & Styling**: Hand-coded SVG Icons (no Lucide/FontAwesome)
- **Text Rendering**: Custom React text parser (no `react-markdown`)

### Backend
- **Framework**: Flask (Python)
- **Database**: MongoDB (user profiles, message logs, and chat records)
- **Vector Search**: ChromaDB (document chunk embeddings)
- **AI/LLM**: LangChain, HuggingFace embeddings (`all-MiniLM-L6-v2`), and Google Gemini LLM API wrapper

---

## Project Structure

```
├── Backend/
│   ├── app.py             # Main Flask server (API routes, JWT, DB, RAG pipeline)
│   ├── db.py              # Auxiliary database connection script
│   ├── requirements.txt   # Python package dependencies
│   ├── models/            # Subfolder for models configuration
│   └── uploads/           # Ignored directory for uploaded documents
├── Frontend/
│   ├── src/
│   │   ├── main.jsx       # React application mounting point
│   │   ├── App.jsx        # Main application state and router layout
│   │   ├── api.js         # Fetch client & authorization helper methods
│   │   ├── index.css      # Core styles, layouts, themes, and animations
│   │   └── components/
│   │       ├── Auth.jsx             # Login & Registration views
│   │       ├── Sidebar.jsx          # Conversation history & setting controls
│   │       ├── WelcomeView.jsx      # Home dashboard & file uploader
│   │       ├── ChatArea.jsx         # Message logs & query input field
│   │       ├── FormattedMessage.jsx # Custom markdown parser engine
│   │       └── Icons.jsx            # Custom inline SVG assets
│   ├── vite.config.js     # Dev server settings & backend request proxying
│   └── package.json       # Frontend dependencies and scripts
└── .gitignore             # Root gitignore rules
```

---

## Getting Started

### Prerequisites
- **Python 3.8+**
- **Node.js 16+**
- **MongoDB** (running locally or a MongoDB Atlas connection string)
- **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))

---

### Backend Setup

1. Navigate to the `Backend` directory:
   ```bash
   cd Backend
   ```

2. Create a python virtual environment and activate it:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file in the `Backend` directory with the following variables:
   ```env
   MONGO_URI=your_mongodb_connection_uri
   GEMINI_API_KEY=your_google_gemini_api_key
   JWT_SECRET_KEY=your_jwt_signature_secret_key
   ```

5. Run the Flask application:
   ```bash
   python app.py
   ```
   The backend will start and listen on `http://localhost:5000`.

---

### Frontend Setup

1. Navigate to the `Frontend` directory:
   ```bash
   cd Frontend
   ```

2. Install npm dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   The frontend will start and run on `http://localhost:5173`. 

---

## API Documentation Reference

The backend exposes the following endpoints:

| Method | Route | Description | Auth Required |
|--------|-------|-------------|---------------|
| `POST` | `/register` | Register a new user account | No |
| `POST` | `/login` | Log in and return a JWT access token | No |
| `GET` | `/me` | Get logged-in user profile details | Yes (Bearer) |
| `POST` | `/chat` | Upload document file and initialize chat session | Yes (Bearer) |
| `GET` | `/chats` | List metadata of all chats created by user | Yes (Bearer) |
| `POST` | `/chat/<chat_id>/query` | Query the document and return AI answer | Yes (Bearer) |
| `GET` | `/chat/<chat_id>/history` | Fetch conversation history for a chat | Yes (Bearer) |
| `DELETE`| `/chat/<chat_id>` | Delete chat workspace, logs, and database | Yes (Bearer) |
