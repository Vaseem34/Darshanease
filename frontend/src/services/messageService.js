import api from './api';

export const messageService = {
  async getMessages(room = 'general', limit = 60) {
    const { data } = await api.get('/messages', { params: { room, limit } });
    return data;
  },
  async postMessage(payload) {
    const { data } = await api.post('/messages', payload);
    return data;
  },
};
