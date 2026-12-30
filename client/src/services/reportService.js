import api from './api.js';

export const reportService = {
  getCheckupCompliance: async (params) => {
    const res = await api.get('/reports/checkup-compliance', { params });
    return res.data;
  },
  getMedicalVisitsReport: async (params) => {
    const res = await api.get('/reports/medical-visits', { params });
    return res.data;
  },
  getInventoryReport: async (params) => {
    const res = await api.get('/reports/inventory', { params });
    return res.data;
  },
  getWasteReport: async (params) => {
    const res = await api.get('/reports/waste', { params });
    return res.data;
  },
  exportCSV: async (reportType) => {
    const res = await api.get(`/reports/export/${reportType}`, { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthsphere-${reportType}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  },
};
