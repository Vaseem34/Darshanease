import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:5001';

export const createSocketConnection = () => {
  const token = localStorage.getItem('darshanease_token');
  return io(SOCKET_URL, {
    auth: token ? { token } : {},
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 2,
    timeout: 4000,
  });
};
