const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const { isOriginAllowed } = require('../utils/corsHelper');

let ioInstance = null;

const sanitizeRoom = (room) => {
  if (typeof room !== 'string' || !room.trim()) return 'general';
  return room.trim().slice(0, 80);
};

/**
 * Attaches Socket.IO to the HTTP server with optional JWT user verification,
 * real-time room messaging backed by MongoDB, typing indicators, and live presence counts.
 */
const initSocket = (httpServer, allowedOrigins) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, allowedOrigins)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket.IO CORS blocked origin: ${origin}`));
      },
      credentials: true,
    },
  });

  // Authenticate socket optionally via handshake auth.token
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('_id name role').lean();
        if (user) {
          socket.user = user;
        }
      }
    } catch {
      // Guest sockets are permitted in public pilgrim rooms
    }
    return next();
  });

  const emitOnlineCount = () => {
    io.emit('online_count', { count: io.engine.clientsCount });
  };

  io.on('connection', (socket) => {
    emitOnlineCount();

    socket.on('join_room', (roomName) => {
      const targetRoom = sanitizeRoom(roomName);
      for (const existing of socket.rooms) {
        if (existing !== socket.id) {
          socket.leave(existing);
        }
      }
      socket.join(targetRoom);
      const roomSize = io.sockets.adapter.rooms.get(targetRoom)?.size || 1;
      io.to(targetRoom).emit('room_presence', { room: targetRoom, count: roomSize });
    });

    socket.on('leave_room', (roomName) => {
      const targetRoom = sanitizeRoom(roomName);
      socket.leave(targetRoom);
      const roomSize = io.sockets.adapter.rooms.get(targetRoom)?.size || 0;
      io.to(targetRoom).emit('room_presence', { room: targetRoom, count: roomSize });
    });

    socket.on('send_message', async (payload = {}, ack) => {
      try {
        const targetRoom = sanitizeRoom(payload.room);
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        if (!text || text.length > 1000) {
          if (typeof ack === 'function') {
            ack({ ok: false, message: 'Message must be 1 to 1000 characters.' });
          }
          return;
        }

        const senderName = socket.user?.name
          ? socket.user.name
          : typeof payload.senderName === 'string' && payload.senderName.trim()
          ? payload.senderName.trim().slice(0, 60)
          : 'Pilgrim Guest';

        const senderRole = socket.user?.role || 'guest';

        const saved = await Message.create({
          room: targetRoom,
          sender: socket.user?._id || null,
          senderName,
          senderRole,
          text,
        });

        const messageObj = saved.toJSON();
        io.to(targetRoom).emit('receive_message', messageObj);

        if (typeof ack === 'function') {
          ack({ ok: true, data: messageObj });
        }
      } catch (error) {
        if (typeof ack === 'function') {
          ack({ ok: false, message: error.message || 'Failed to send message.' });
        }
      }
    });

    socket.on('typing', (payload = {}) => {
      const targetRoom = sanitizeRoom(payload.room);
      const senderName =
        socket.user?.name ||
        (typeof payload.senderName === 'string' && payload.senderName.trim()) ||
        'Someone';
      socket.to(targetRoom).emit('user_typing', { room: targetRoom, senderName });
    });

    socket.on('stop_typing', (payload = {}) => {
      const targetRoom = sanitizeRoom(payload.room);
      socket.to(targetRoom).emit('user_stop_typing', { room: targetRoom });
    });

    socket.on('disconnect', () => {
      emitOnlineCount();
    });
  });

  ioInstance = io;
  return io;
};

const getIo = () => ioInstance;

module.exports = { initSocket, getIo };
