import { createSlice } from '@reduxjs/toolkit';

const getInitialUser = () => {
  try {
    const stored = localStorage.getItem('healthsphere_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: getInitialUser(),
    token: localStorage.getItem('healthsphere_token') || null,
    isAuthenticated: !!localStorage.getItem('healthsphere_token'),
    loading: false,
    error: null,
  },
  reducers: {
    setCredentials: (state, action) => {
      const { user, token } = action.payload;
      state.user = user;
      state.token = token;
      state.isAuthenticated = true;
      state.error = null;
      if (user) localStorage.setItem('healthsphere_user', JSON.stringify(user));
      if (token) localStorage.setItem('healthsphere_token', token);
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('healthsphere_user', JSON.stringify(state.user));
    },
    clearCredentials: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('healthsphere_user');
      localStorage.removeItem('healthsphere_token');
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const { setCredentials, updateUser, clearCredentials, setError } = authSlice.actions;
export default authSlice.reducer;
