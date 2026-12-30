import api from './api.js';

export const medicineService = {
  getMedicines: async (params) => {
    const res = await api.get('/medicines', { params });
    return res.data;
  },
  getMedicineById: async (id) => {
    const res = await api.get(`/medicines/${id}`);
    return res.data;
  },
  createMedicine: async (data) => {
    const res = await api.post('/medicines', data);
    return res.data;
  },
  updateMedicine: async (id, data) => {
    const res = await api.put(`/medicines/${id}`, data);
    return res.data;
  },
  addBatch: async (data) => {
    const res = await api.post('/medicines/batches', data);
    return res.data;
  },
  transactStock: async (data) => {
    const res = await api.post('/medicines/transact', data);
    return res.data;
  },
  getTransactions: async (params) => {
    const res = await api.get('/medicines/transactions', { params });
    return res.data;
  },
  getAlerts: async () => {
    const res = await api.get('/medicines/alerts');
    return res.data;
  },
};
