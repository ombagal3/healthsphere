import api from './api.js';

export const documentService = {
  getFolders: async () => {
    const res = await api.get('/documents/folders');
    return res.data;
  },
  createFolder: async (data) => {
    const res = await api.post('/documents/folders', data);
    return res.data;
  },
  getDocuments: async (params) => {
    const res = await api.get('/documents', { params });
    return res.data;
  },
  uploadDocuments: async (formData) => {
    const res = await api.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  getDocumentDetails: async (id) => {
    const res = await api.get(`/documents/${id}`);
    return res.data;
  },
  downloadDocument: async (id, version, fileName) => {
    const res = await api.get(`/documents/${id}/download`, {
      params: { version },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: res.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document';
    a.click();
    window.URL.revokeObjectURL(url);
  },
  uploadNewVersion: async (id, formData) => {
    const res = await api.post(`/documents/${id}/versions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  restoreVersion: async (id, versionNumber) => {
    const res = await api.post(`/documents/${id}/restore-version/${versionNumber}`);
    return res.data;
  },
  addComment: async (id, text) => {
    const res = await api.post(`/documents/${id}/comments`, { text });
    return res.data;
  },
  deleteDocument: async (id) => {
    const res = await api.delete(`/documents/${id}`);
    return res.data;
  },
};
