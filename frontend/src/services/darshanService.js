import api from './api';

export const darshanService = {
  async getByTemple(templeId, includeInactive = false) {
    const { data } = await api.get(`/temples/${templeId}/darshan`, {
      params: includeInactive ? { includeInactive: 'true' } : {},
    });
    return data;
  },
  async createService(payload) {
    const { data } = await api.post('/darshan', payload);
    return data;
  },
  async updateService(id, payload) {
    const { data } = await api.put(`/darshan/${id}`, payload);
    return data;
  },
};
