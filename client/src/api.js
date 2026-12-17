const API_BASE = '/api';

export const getStoredToken = () => localStorage.getItem('nilespace_token');
export const setStoredToken = (token) => {
  if (token) localStorage.setItem('nilespace_token', token);
  else localStorage.removeItem('nilespace_token');
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('nilespace_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const setStoredUser = (user) => {
  if (user) localStorage.setItem('nilespace_user', JSON.stringify(user));
  else localStorage.removeItem('nilespace_user');
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || data.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
};
