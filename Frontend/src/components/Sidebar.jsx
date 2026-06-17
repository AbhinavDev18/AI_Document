import React from 'react';
import { PlusIcon, TrashIcon, LogoutIcon, SunIcon, MoonIcon, MessageIcon, UserIcon } from './Icons';

export default function Sidebar({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  user,
  onLogout,
  theme,
  onToggleTheme,
  isOpen,
  onClose,
}) {
  const handleDeleteClick = (e, chatId, chatTitle) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete the chat "${chatTitle}"?`)) {
      onDeleteChat(chatId);
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose}></div>}

      <aside className={`sidebar-container ${isOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <button className="new-chat-btn" onClick={() => { onNewChat(); onClose(); }}>
            <PlusIcon size={18} />
            <span>New Chat</span>
          </button>
        </div>

        <div className="sidebar-scrollable">
          <div className="sidebar-section-title">Documents</div>
          <div className="chats-list">
            {chats.length === 0 ? (
              <div className="no-chats-placeholder">
                <MessageIcon size={20} className="placeholder-icon" />
                <span>No document chats yet</span>
              </div>
            ) : (
              chats.map((chat) => {
                const isActive = chat.chat_id === activeChatId;
                return (
                  <div
                    key={chat.chat_id}
                    className={`chat-item-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      onSelectChat(chat.chat_id);
                      onClose();
                    }}
                  >
                    <MessageIcon size={16} className="chat-item-icon" />
                    <span className="chat-item-title" title={chat.title}>
                      {chat.title}
                    </span>
                    <button
                      className="chat-item-delete-btn"
                      onClick={(e) => handleDeleteClick(e, chat.chat_id, chat.title)}
                      title="Delete chat"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="theme-toggle-container">
            <button className="theme-toggle-btn" onClick={onToggleTheme}>
              {theme === 'dark' ? (
                <>
                  <SunIcon size={16} />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <MoonIcon size={16} />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>

          <div className="user-profile-row">
            <div className="user-avatar-circle">
              {user && user.username ? user.username.charAt(0).toUpperCase() : <UserIcon size={16} />}
            </div>
            <div className="user-profile-details">
              <span className="profile-name">{user?.username || 'User'}</span>
              <span className="profile-email">{user?.email || ''}</span>
            </div>
            <button className="logout-btn" onClick={onLogout} title="Log Out">
              <LogoutIcon size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
