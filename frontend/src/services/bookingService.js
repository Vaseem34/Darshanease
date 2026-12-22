import api from './api';

export const bookingService = {
  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    return data;
  },
  async getMyBookings() {
    const { data } = await api.get('/bookings/my');
    return data;
  },
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
  async getOrganizerBookings(filters = {}) {
    const { data } = await api.get('/bookings/organizer', { params: filters });
    return data;
  },
  async cancelBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/cancel`);
    return data;
  },
  async verifyPass(bookingId) {
    const { data } = await api.get(`/bookings/verify/${encodeURIComponent(bookingId)}`);
    return data;
  },
  async downloadBookingPdf(id, bookingRef = 'ticket') {
    const response = await api.get(`/bookings/${id}/pdf`, {
      responseType: 'blob',
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DarshanEase-${bookingRef}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
