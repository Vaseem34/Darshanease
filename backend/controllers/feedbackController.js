const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Booking = require('../models/Booking');
const Temple = require('../models/Temple');
const AppError = require('../utils/AppError');
const { getIo } = require('../config/socket');

const buildReviewerLabel = (fullName) => {
  const parts = String(fullName || 'Pilgrim').trim().split(/\s+/);
  const first = parts[0] || 'Pilgrim';
  const lastInitial = parts.length > 1 ? ` ${parts[1][0].toUpperCase()}.` : '';
  return `${first}${lastInitial} (Verified Pilgrim)`;
};

/**
 * @desc    Submit feedback & star rating after completing a booking
 * @route   POST /api/feedback
 * @access  Private (Devotee)
 */
const submitFeedback = async (req, res, next) => {
  try {
    const targetBookingId = req.body.booking || req.body.bookingId;
    const { rating, queueExperience, comment } = req.body;

    if (!targetBookingId) {
      return next(new AppError('Booking reference is required.', 400));
    }

    const query = mongoose.Types.ObjectId.isValid(targetBookingId)
      ? { _id: targetBookingId }
      : { bookingId: targetBookingId };

    const booking = await Booking.findOne(query);
    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (booking.devotee.toString() !== req.user._id.toString()) {
      return next(new AppError('You can only submit feedback for your own booking.', 403));
    }

    if (booking.status === 'Cancelled') {
      return next(new AppError('Cannot submit feedback for a cancelled booking.', 400));
    }

    const existing = await Feedback.findOne({ booking: booking._id });
    if (existing) {
      return next(new AppError('Feedback has already been submitted for this booking.', 409));
    }

    const feedback = await Feedback.create({
      booking: booking._id,
      temple: booking.temple,
      devotee: req.user._id,
      reviewerLabel: buildReviewerLabel(req.user.name),
      rating: Number(rating),
      queueExperience: queueExperience !== undefined ? Number(queueExperience) : 5,
      comment: comment.trim(),
    });

    const publicPayload = {
      _id: feedback._id,
      temple: feedback.temple,
      reviewerLabel: feedback.reviewerLabel,
      rating: feedback.rating,
      queueExperience: feedback.queueExperience,
      comment: feedback.comment,
      createdAt: feedback.createdAt,
    };

    const io = getIo();
    if (io) {
      io.emit('new_feedback', publicPayload);
    }

    return res.status(201).json({
      success: true,
      message: 'Thank you for sharing your darshan feedback!',
      feedback,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get public feedback and aggregated rating stats for a temple (no booker PII exposed)
 * @route   GET /api/temples/:id/feedback
 * @access  Public
 */
const getTempleFeedback = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const templeExists = await Temple.exists({ _id: id });
    if (!templeExists) {
      return next(new AppError('Temple not found.', 404));
    }

    const templeObjId = new mongoose.Types.ObjectId(id);

    const [statsAgg, feedbacks] = await Promise.all([
      Feedback.aggregate([
        { $match: { temple: templeObjId } },
        {
          $group: {
            _id: '$temple',
            totalReviews: { $sum: 1 },
            averageRating: { $avg: '$rating' },
            averageQueueRating: { $avg: '$queueExperience' },
          },
        },
      ]),
      Feedback.find({ temple: id })
        .select('reviewerLabel rating queueExperience comment createdAt')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

    const raw = statsAgg[0];
    const stats = {
      totalReviews: raw ? raw.totalReviews : 0,
      averageRating: raw ? Number(raw.averageRating.toFixed(1)) : 0,
      averageQueueRating: raw ? Number(raw.averageQueueRating.toFixed(1)) : 0,
    };

    return res.status(200).json({
      success: true,
      stats,
      feedbacks,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get feedback submitted by the authenticated devotee
 * @route   GET /api/feedback/my
 * @access  Private (Devotee)
 */
const getMyFeedback = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find({ devotee: req.user._id })
      .populate('temple', 'name location')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: feedbacks.length,
      feedbacks,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  submitFeedback,
  getTempleFeedback,
  getMyFeedback,
};
