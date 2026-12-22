import api from './api';

export const paymentService = {
  async createOrder(payload) {
    const { data } = await api.post('/payments/create-order', payload);
    return data;
  },

  async verifyAndBook(payload) {
    const { data } = await api.post('/payments/verify-and-book', payload);
    return data;
  },

  loadRazorpayScript() {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  },
};
