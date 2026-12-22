import api from './api';

export const feedbackService = {
  async submitFeedback(payload) {
    const { data } = await api.post('/feedback', payload);
    return data;
  },
  async getTempleFeedback(templeId) {
    const { data } = await api.get(`/temples/${templeId}/feedback`);
    return data;
  },
  async getMyFeedback() {
    const { data } = await api.get('/feedback/my');
    return data;
  },
};
