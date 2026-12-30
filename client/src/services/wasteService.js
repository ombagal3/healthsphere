import api from './api.js';

export const wasteService = {
  getWasteRecords: async (params) => {
    const res = await api.get('/waste-records', { params });
    return res.data;
  },
  getWasteRecordById: async (id) => {
    const res = await api.get(`/waste-records/${id}`);
    return res.data;
  },
  createWasteRecord: async (data) => {
    const res = await api.post('/waste-records', data);
    return res.data;
  },
  transitionWasteStatus: async (id, data) => {
    const res = await api.post(`/waste-records/${id}/transition`, data);
    return res.data;
  },
  getWasteStats: async () => {
    const res = await api.get('/waste-records/stats');
    return res.data;
  },
};
