import api from './api.js';

export const employeeService = {
  getEmployees: async (params) => {
    const res = await api.get('/employees', { params });
    return res.data;
  },
  getEmployeeById: async (id) => {
    const res = await api.get(`/employees/${id}`);
    return res.data;
  },
  createEmployee: async (data) => {
    const res = await api.post('/employees', data);
    return res.data;
  },
  updateEmployee: async (id, data) => {
    const res = await api.put(`/employees/${id}`, data);
    return res.data;
  },
  archiveEmployee: async (id) => {
    const res = await api.delete(`/employees/${id}`);
    return res.data;
  },
  importCSV: async (csvData) => {
    const res = await api.post('/employees/import', { csvData });
    return res.data;
  },
  exportCSV: async () => {
    const res = await api.get('/employees/export', { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'healthsphere-employees.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  },
};
