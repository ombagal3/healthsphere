import api from './api.js';

export const searchService = {
  globalSearch: async (q) => {
    const res = await api.get('/search', { params: { q } });
    return res.data;
  },
};
