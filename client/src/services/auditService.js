import api from './api.js';

export const auditService = {
  getAuditLogs: async (params) => {
    const res = await api.get('/audit-logs', { params });
    return res.data;
  },
};
