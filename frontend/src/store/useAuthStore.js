import { create } from 'zustand';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  loading: true,

  initialize: async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        // Fetch user data using token
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          set({ user: data.user, token, loading: false });
        } else {
          localStorage.removeItem('token');
          set({ user: null, token: null, loading: false });
        }
      } else {
        set({ user: null, token: null, loading: false });
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
      set({ user: null, token: null, loading: false });
    }
  },

  signInWithEmail: async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    
    localStorage.setItem('token', data.token);
    set({ user: data.user, token: data.token });
    return data;
  },

  signUpWithEmail: async (email, password, metadata = {}) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, full_name: metadata.full_name })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Signup failed');
    
    localStorage.setItem('token', data.token);
    set({ user: data.user, token: data.token });
    return data;
  },

  setToken: (token) => {
    localStorage.setItem('token', token);
    set({ token });
  },

  fetchUser: async () => {
    await get().initialize();
  },

  signInWithProvider: async (provider) => {
    // Left unimplemented because oauth is handled via links
  },

  signOut: async () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },
}));

export default useAuthStore;
