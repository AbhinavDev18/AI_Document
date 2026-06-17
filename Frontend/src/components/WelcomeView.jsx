import React, { useState, useRef } from 'react';
import { createChat } from '../api';
import { PaperclipIcon, SpinnerIcon, DocumentIcon } from './Icons';

export default function WelcomeView({ onChatCreated }) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const allowedExtensions = ['pdf', 'docx', 'pptx', 'txt'];

  const validateFile = (file) => {
    if (!file) return false;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      setError(`Unsupported file format. Please upload: ${allowedExtensions.join(', ').toUpperCase()}`);
      return false;
    }
    setError('');
    return true;
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setError('');

    try {
      const chat = await createChat(selectedFile);
      if (chat && chat.chat_id) {
        onChatCreated(chat.chat_id);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to upload and index document.');
    } finally {
      setUploading(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="welcome-view-container">
      <div className="welcome-content">
        <h1>What would you like to analyze today?</h1>
        <p className="welcome-subtitle">
          Upload a document to start a conversation. Our AI will analyze your file and help you extract insights, summarize text, or answer queries instantly.
        </p>

        {error && (
          <div className="upload-error-banner">
            <span>{error}</span>
          </div>
        )}

        <div 
          className={`upload-zone ${dragActive ? 'drag-active' : ''} ${selectedFile ? 'has-file' : ''} ${uploading ? 'is-uploading' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={!selectedFile && !uploading ? triggerFileInput : undefined}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="file-input-hidden"
            accept=".pdf,.docx,.pptx,.txt"
            onChange={handleFileChange}
            disabled={uploading}
          />

          {uploading ? (
            <div className="upload-progress-wrapper">
              <SpinnerIcon size={40} className="upload-spinner" />
              <h3>Indexing Your Document</h3>
              <p>Extracting text structure and building vector embeddings database. This might take a moment depending on the document length...</p>
            </div>
          ) : selectedFile ? (
            <div className="selected-file-details">
              <DocumentIcon size={48} className="file-detail-icon" />
              <div className="file-detail-info">
                <span className="file-detail-name">{selectedFile.name}</span>
                <span className="file-detail-size">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
              <div className="file-detail-actions" onClick={(e) => e.stopPropagation()}>
                <button 
                  className="upload-now-btn"
                  onClick={handleUpload}
                >
                  Start Chat
                </button>
                <button 
                  className="clear-file-btn"
                  onClick={clearSelectedFile}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="upload-prompt">
              <div className="upload-icon-circle">
                <PaperclipIcon size={28} />
              </div>
              <h3>Drag and drop your file here</h3>
              <p>Or click to browse from your computer</p>
              <div className="supported-formats-pills">
                <span>PDF</span>
                <span>DOCX</span>
                <span>PPTX</span>
                <span>TXT</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
