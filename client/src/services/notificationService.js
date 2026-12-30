import api from './api.js';

export const notificationService = {
  getNotifications: async (params) => {
    const res = await api.get('/notifications', { params });
    return res.data;
  },
  markRead: async (id) => {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },
  markAllRead: async () => {
    const res = await api.put('/notifications/read-all');
    return res.data;
  },
};
