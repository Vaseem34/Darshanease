import api from './api';

export const templeService = {
  async getTemples(search = '') {
    const params = search.trim() ? { search: search.trim() } : {};
    const { data } = await api.get('/temples', { params });
    return data;
  },
  async getTempleById(id) {
    const { data } = await api.get(`/temples/${id}`);
    return data;
  },
  async getAvailability(id, date) {
    const { data } = await api.get(`/temples/${id}/availability`, {
      params: date ? { date } : {},
    });
    return data;
  },
  async getLocationInfo(id) {
    const { data } = await api.get(`/temples/${id}/location-info`);
    return data;
  },
  async getMyTemples() {
    const { data } = await api.get('/temples/mine');
    return data;
  },
  async createTemple(formData) {
    const { data } = await api.post('/temples', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async updateTemple(id, formData) {
    const { data } = await api.put(`/temples/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};
