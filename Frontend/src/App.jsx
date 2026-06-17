import React, { useState, useEffect } from 'react';
import { getMe, listChats, deleteChat, clearToken, isAuthenticated } from './api';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import WelcomeView from './components/WelcomeView';
import { SpinnerIcon, MenuIcon, DocumentIcon } from './components/Icons';

export default function App() {
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [appLoading, setAppLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Initialize theme and auth status
  useEffect(() => {
    // 1. Theme initialization
    const savedTheme = localStorage.getItem('docuchat_theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.className = savedTheme;

    // 2. Auth initialization
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const userData = await getMe();
          setUser(userData);
          const chatList = await listChats();
          setChats(chatList);
        } catch (err) {
          console.error('Session validation failed:', err);
          clearToken();
          setUser(null);
        }
      }
      setAppLoading(false);
    };

    checkAuth();
  }, []);

  // Sync theme to DOM
  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('docuchat_theme', nextTheme);
    document.documentElement.className = nextTheme;
  };

  const handleAuthSuccess = async (userData) => {
    setUser(userData);
    try {
      const chatList = await listChats();
      setChats(chatList);
    } catch (err) {
      console.error('Failed to load chats on auth success:', err);
    }
  };

  const handleLogout = () => {
    clearToken();
    setUser(null);
    setChats([]);
    setActiveChatId(null);
  };

  const handleChatCreated = async (newChatId) => {
    try {
      const chatList = await listChats();
      setChats(chatList);
      setActiveChatId(newChatId);
    } catch (err) {
      console.error('Failed to reload chats after upload:', err);
    }
  };

  const handleDeleteChat = async (chatId) => {
    try {
      await deleteChat(chatId);
      setChats((prev) => prev.filter((c) => c.chat_id !== chatId));
      if (activeChatId === chatId) {
        setActiveChatId(null);
      }
    } catch (err) {
      alert(err.message || 'Failed to delete chat');
    }
  };

  if (appLoading) {
    return (
      <div className="global-loader-screen">
        <div className="global-loader-content">
          <SpinnerIcon size={40} className="global-spinner" />
          <h2>Initializing DocuChat AI</h2>
          <p>Please wait while we set up your workspace...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated: Show Auth Card
  if (!user) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  // Authenticated: Render Main App Dashboard
  const activeChat = chats.find((c) => c.chat_id === activeChatId);

  return (
    <div className="app-layout">
      {/* Sidebar Panel */}
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onNewChat={() => setActiveChatId(null)}
        onDeleteChat={handleDeleteChat}
        user={user}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Workspace Content Area */}
      <main className="main-content-pane">
        {activeChatId ? (
          <ChatArea
            chatId={activeChatId}
            chatTitle={activeChat?.title || 'Document Chat'}
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            sidebarOpen={sidebarOpen}
          />
        ) : (
          <div className="welcome-view-wrapper">
            {/* Header for mobile when welcome view is active to allow toggling sidebar */}
            <header className="mobile-only-header">
              <button
                className="sidebar-mobile-toggle-btn"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle sidebar"
              >
                <MenuIcon size={20} />
              </button>
              <div className="mobile-header-title">
                <DocumentIcon size={18} />
                <span>DocuChat AI</span>
              </div>
            </header>
            <WelcomeView onChatCreated={handleChatCreated} />
          </div>
        )}
      </main>
    </div>
  );
}
