const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const { getIo } = require('../config/socket');

/**
 * @desc    Fetch persisted chat messages for a given room
 * @route   GET /api/messages?room=general&limit=60
 * @access  Public
 */
const getMessages = async (req, res, next) => {
  try {
    const room = (req.query.room || 'general').toString().trim().slice(0, 80);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 60));

    const recent = await Message.find({ room })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // Reverse to chronological order for chat UI
    const messages = recent.reverse();

    return res.status(200).json({
      success: true,
      room,
      count: messages.length,
      messages,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Post a message via REST and broadcast in real time via Socket.IO
 * @route   POST /api/messages
 * @access  Public (uses authenticated user identity if logged in)
 */
const postMessage = async (req, res, next) => {
  try {
    const room = (req.body.room || 'general').toString().trim().slice(0, 80);
    const text = (req.body.text || '').toString().trim();
    if (!text) {
      return next(new AppError('Message text is required.', 400));
    }

    const senderName = req.user?.name
      ? req.user.name
      : (req.body.senderName || 'Pilgrim Guest').toString().trim().slice(0, 60) || 'Pilgrim Guest';

    const senderRole = req.user?.role || 'guest';

    const saved = await Message.create({
      room,
      sender: req.user?._id || null,
      senderName,
      senderRole,
      text,
    });

    const io = getIo();
    if (io) {
      io.to(room).emit('receive_message', saved.toJSON());
    }

    return res.status(201).json({
      success: true,
      message: saved,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getMessages, postMessage };
