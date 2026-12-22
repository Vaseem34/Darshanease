import React from 'react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

import HomePage from '../pages/HomePage';
import TempleListPage from '../pages/TempleListPage';
import TempleDetailsPage from '../pages/TempleDetailsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import LiveChatPage from '../pages/LiveChatPage';
import NotFoundPage from '../pages/NotFoundPage';

import BookDarshanPage from '../pages/devotee/BookDarshanPage';
import BookingSuccessPage from '../pages/devotee/BookingSuccessPage';
import MyBookingsPage from '../pages/devotee/MyBookingsPage';

import OrganizerDashboardPage from '../pages/organizer/OrganizerDashboardPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/temples" element={<TempleListPage />} />
      <Route path="/temples/:id" element={<TempleDetailsPage />} />
      <Route path="/live-chat" element={<LiveChatPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Devotee Protected Routes */}
      <Route
        path="/temples/:id/book"
        element={
          <ProtectedRoute allowedRoles={['devotee']}>
            <BookDarshanPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookings/success/:id"
        element={
          <ProtectedRoute allowedRoles={['devotee']}>
            <BookingSuccessPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-bookings"
        element={
          <ProtectedRoute allowedRoles={['devotee']}>
            <MyBookingsPage />
          </ProtectedRoute>
        }
      />

      {/* Organizer Protected Routes */}
      <Route
        path="/organizer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['organizer']}>
            <OrganizerDashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Admin Protected Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
