import api from './api.js';

export const healthRecordService = {
  getRecords: async (params) => {
    const res = await api.get('/health-records', { params });
    return res.data;
  },
  getRecordById: async (id) => {
    const res = await api.get(`/health-records/${id}`);
    return res.data;
  },
  createRecord: async (data) => {
    const res = await api.post('/health-records', data);
    return res.data;
  },
  updateRecord: async (id, data) => {
    const res = await api.put(`/health-records/${id}`, data);
    return res.data;
  },
  archiveRecord: async (id) => {
    const res = await api.delete(`/health-records/${id}`);
    return res.data;
  },
};
