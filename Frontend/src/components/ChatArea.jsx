import React, { useState, useEffect, useRef } from 'react';
import { queryChat, getChatHistory } from '../api';
import FormattedMessage from './FormattedMessage';
import { SendIcon, SpinnerIcon, MenuIcon, UserIcon, DocumentIcon } from './Icons';

export default function ChatArea({
  chatId,
  chatTitle,
  onToggleSidebar,
  sidebarOpen,
}) {
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sendingQuery, setSendingQuery] = useState(false);
  const [error, setError] = useState('');
  
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Load chat history when chatId changes
  useEffect(() => {
    if (!chatId) return;

    const loadHistory = async () => {
      setLoadingHistory(true);
      setError('');
      try {
        const history = await getChatHistory(chatId);
        setMessages(history);
      } catch (err) {
        console.error(err);
        setError('Failed to load conversation history.');
      } finally {
        setLoadingHistory(false);
      }
    };

    loadHistory();
  }, [chatId]);

  // Scroll to bottom when messages or sendingQuery status changes
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sendingQuery]);

  // Auto-resize the textarea
  const handleInputChange = (e) => {
    setQuery(e.target.value);
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = async () => {
    if (!query.trim() || sendingQuery) return;

    const userQuery = query.trim();
    setQuery('');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    // Optimistically add user message to list
    const tempUserId = `temp-user-${Date.now()}`;
    const userMessage = {
      id: tempUserId,
      role: 'user',
      content: userQuery,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setSendingQuery(true);
    setError('');

    try {
      const response = await queryChat(chatId, userQuery);
      
      const assistantMessage = {
        id: `temp-assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        created_at: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to get answer from assistant.');
    } finally {
      setSendingQuery(false);
    }
  };

  return (
    <div className="chat-area-container">
      {/* Top Header */}
      <header className="chat-header">
        <button 
          className="sidebar-mobile-toggle-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <MenuIcon size={20} />
        </button>
        
        <div className="chat-header-title-wrapper">
          <DocumentIcon size={18} className="chat-header-doc-icon" />
          <h2 className="chat-header-title">{chatTitle}</h2>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="messages-viewport">
        {loadingHistory ? (
          <div className="loading-history-wrapper">
            <SpinnerIcon size={32} className="history-spinner" />
            <p>Loading messages...</p>
          </div>
        ) : (
          <div className="messages-list">
            {messages.length === 0 && !sendingQuery && (
              <div className="empty-chat-welcome">
                <div className="empty-chat-logo">
                  <DocumentIcon size={40} />
                </div>
                <h3>Chat Started</h3>
                <p>Ask anything about the contents of <strong>{chatTitle}</strong>. The assistant will search the document structure and provide grounded answers.</p>
              </div>
            )}
            
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div 
                  key={msg.id} 
                  className={`message-row-container ${isUser ? 'user-row' : 'assistant-row'}`}
                >
                  <div className="message-avatar">
                    {isUser ? (
                      <div className="avatar-circle user-avatar">U</div>
                    ) : (
                      <div className="avatar-circle assistant-avatar">AI</div>
                    )}
                  </div>
                  <div className="message-content-bubble">
                    {isUser ? (
                      <p className="user-message-text">{msg.content}</p>
                    ) : (
                      <FormattedMessage text={msg.content} />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing status loading state */}
            {sendingQuery && (
              <div className="message-row-container assistant-row typing-loading-row">
                <div className="message-avatar">
                  <div className="avatar-circle assistant-avatar">AI</div>
                </div>
                <div className="message-content-bubble">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="chat-error-toast">
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Form Panel */}
      <div className="chat-input-panel">
        <div className="chat-input-wrapper">
          <textarea
            ref={textareaRef}
            rows={1}
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={`Ask a question about ${chatTitle}...`}
            disabled={sendingQuery || loadingHistory}
            className="chat-textarea"
          />
          <button
            onClick={handleSend}
            disabled={!query.trim() || sendingQuery || loadingHistory}
            className="send-query-btn"
            title="Send message"
          >
            {sendingQuery ? <SpinnerIcon size={16} /> : <SendIcon size={16} />}
          </button>
        </div>
        <div className="chat-input-disclaimer">
          AI generated answers. Please verify important details.
        </div>
      </div>
    </div>
  );
}
