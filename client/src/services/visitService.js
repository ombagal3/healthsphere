import api from './api.js';

export const visitService = {
  getVisits: async (params) => {
    const res = await api.get('/medical-visits', { params });
    return res.data;
  },
  getVisitById: async (id) => {
    const res = await api.get(`/medical-visits/${id}`);
    return res.data;
  },
  createVisit: async (data) => {
    const res = await api.post('/medical-visits', data);
    return res.data;
  },
  updateVisit: async (id, data) => {
    const res = await api.put(`/medical-visits/${id}`, data);
    return res.data;
  },
};
