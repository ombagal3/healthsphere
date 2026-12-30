import api from './api.js';

export const settingsService = {
  getSettings: async () => {
    const res = await api.get('/settings');
    return res.data;
  },
  updateSettings: async (data) => {
    const res = await api.put('/settings', data);
    return res.data;
  },
  getDepartments: async () => {
    const res = await api.get('/settings/departments');
    return res.data;
  },
  createDepartment: async (data) => {
    const res = await api.post('/settings/departments', data);
    return res.data;
  },
  getUsers: async (params) => {
    const res = await api.get('/settings/users', { params });
    return res.data;
  },
  createUser: async (data) => {
    const res = await api.post('/settings/users', data);
    return res.data;
  },
  updateUserStatus: async (id, status) => {
    const res = await api.put(`/settings/users/${id}/status`, { status });
    return res.data;
  },
  updateUserRole: async (id, role) => {
    const res = await api.put(`/settings/users/${id}/role`, { role });
    return res.data;
  },
};
