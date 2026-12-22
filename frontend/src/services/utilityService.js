import api from './api';

export const utilityService = {
  async getDailyPanchang(date = '') {
    const params = date ? { date } : {};
    const { data } = await api.get('/panchang', { params });
    return data;
  },
};
