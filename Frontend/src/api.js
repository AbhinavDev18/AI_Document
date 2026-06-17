const TOKEN_KEY = 'docuchat_jwt_token';

export const setToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

export const isAuthenticated = () => {
  return !!getToken();
};

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Do not set Content-Type if it is FormData (browser will set it automatically with boundary)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = (data && data.error) || (data && data.message) || response.statusText || 'Request failed';
    throw new Error(errorMsg);
  }

  return data;
}

export const register = async (username, email, password) => {
  return request('/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  });
};

export const login = async (email, password) => {
  const result = await request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (result.token) {
    setToken(result.token);
  }
  return result;
};

export const getMe = async () => {
  return request('/me');
};

export const listChats = async () => {
  return request('/chats');
};

export const createChat = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return request('/chat', {
    method: 'POST',
    body: formData,
  });
};

export const getChatHistory = async (chatId) => {
  return request(`/chat/${chatId}/history`);
};

export const queryChat = async (chatId, query) => {
  return request(`/chat/${chatId}/query`, {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
};

export const deleteChat = async (chatId) => {
  return request(`/chat/${chatId}`, {
    method: 'DELETE',
  });
};
