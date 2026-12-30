import api from './api.js';

export const equipmentService = {
  getEquipment: async (params) => {
    const res = await api.get('/equipment', { params });
    return res.data;
  },
  getEquipmentById: async (id) => {
    const res = await api.get(`/equipment/${id}`);
    return res.data;
  },
  createEquipment: async (data) => {
    const res = await api.post('/equipment', data);
    return res.data;
  },
  updateEquipment: async (id, data) => {
    const res = await api.put(`/equipment/${id}`, data);
    return res.data;
  },
  recordMaintenance: async (id, data) => {
    const res = await api.post(`/equipment/${id}/maintenance`, data);
    return res.data;
  },
  allocateEquipment: async (id, data) => {
    const res = await api.post(`/equipment/${id}/allocate`, data);
    return res.data;
  },
  returnEquipment: async (id, data) => {
    const res = await api.post(`/equipment/${id}/return`, data);
    return res.data;
  },
};
