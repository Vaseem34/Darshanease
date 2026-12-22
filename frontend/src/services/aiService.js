import api from './api';

export const aiService = {
  async chat(message, history = []) {
    const { data } = await api.post(
      '/ai/chat',
      { message, history },
      { timeout: 25000 }
    );
    return data;
  },

  async generateTempleContent(payload) {
    const { data } = await api.post('/ai/generate-temple-content', payload, {
      timeout: 25000,
    });
    return data;
  },

  async generateVisitGuide(templeId) {
    const { data } = await api.post(
      '/ai/visit-guide',
      { templeId },
      { timeout: 25000 }
    );
    return data;
  },
};
