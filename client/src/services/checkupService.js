import api from './api.js';

export const checkupService = {
  getCheckups: async (params) => {
    const res = await api.get('/checkups', { params });
    return res.data;
  },
  scheduleCheckup: async (data) => {
    const res = await api.post('/checkups', data);
    return res.data;
  },
  updateCheckupStatus: async (id, data) => {
    const res = await api.put(`/checkups/${id}`, data);
    return res.data;
  },
  getFitnessAssessments: async (params) => {
    const res = await api.get('/checkups/fitness/all', { params });
    return res.data;
  },
  assessFitness: async (data) => {
    const res = await api.post('/checkups/fitness/assess', data);
    return res.data;
  },
};
