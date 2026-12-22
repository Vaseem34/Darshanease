import api from './api';

export const adminService = {
  async getStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },
  async getDevotees() {
    const { data } = await api.get('/admin/devotees');
    return data;
  },
  async getOrganizers() {
    const { data } = await api.get('/admin/organizers');
    return data;
  },
  async getAdmins() {
    const { data } = await api.get('/admin/admins');
    return data;
  },
  async updateUser(id, payload) {
    const { data } = await api.put(`/admin/users/${id}`, payload);
    return data;
  },
  async getAllTemples() {
    const { data } = await api.get('/admin/temples');
    return data;
  },
  async getAllBookings() {
    const { data } = await api.get('/admin/bookings');
    return data;
  },
  async updateBookingStatus(id, status) {
    const { data } = await api.put(`/admin/bookings/${id}/status`, { status });
    return data;
  },
  async deleteTemple(id) {
    const { data } = await api.delete(`/admin/temples/${id}`);
    return data;
  },
};
