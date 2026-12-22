const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const AppError = require('../utils/AppError');
const generateBookingId = require('../utils/generateBookingId');
const generateBookingPdf = require('../utils/pdfGenerator');

/**
 * @desc    Create a new darshan ticket booking
 * @route   POST /api/bookings
 * @access  Private (Devotee)
 */
const createBooking = async (req, res, next) => {
  try {
    const targetTempleId = req.body.temple || req.body.templeId;
    const targetServiceId = req.body.darshanService || req.body.darshanServiceId;
    const { devoteeName, phone, email, visitDate, quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(targetTempleId)) {
      return next(new AppError('Invalid temple ID.', 400));
    }
    if (!mongoose.Types.ObjectId.isValid(targetServiceId)) {
      return next(new AppError('Invalid darshan service ID.', 400));
    }

    const parsedDate = new Date(visitDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return next(new AppError('Please provide a valid visit date.', 400));
    }

    // Compare calendar day against today's UTC date start so today's date is permitted
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const visitDateNormalized = new Date(parsedDate);
    visitDateNormalized.setUTCHours(0, 0, 0, 0);
    if (visitDateNormalized < todayStart) {
      return next(new AppError('Visit date cannot be in the past.', 400));
    }

    const [temple, darshanService] = await Promise.all([
      Temple.findById(targetTempleId),
      DarshanService.findById(targetServiceId),
    ]);

    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }
    if (!darshanService) {
      return next(new AppError('Selected darshan service not found.', 404));
    }
    if (darshanService.temple.toString() !== temple._id.toString()) {
      return next(
        new AppError('Selected darshan service does not belong to the chosen temple.', 400)
      );
    }
    if (!darshanService.isActive) {
      return next(new AppError('Selected darshan service is currently unavailable.', 400));
    }

    const qty = Number(quantity);
    const pricePerTicket = Number(darshanService.price);
    const subtotal = pricePerTicket * qty;
    const chargePercent = Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5);
    const convenienceCharge = Number(((subtotal * chargePercent) / 100).toFixed(2));
    const totalAmount = Number((subtotal + convenienceCharge).toFixed(2));

    let bookingId = generateBookingId();
    let retries = 0;
    while (retries < 3 && (await Booking.exists({ bookingId }))) {
      bookingId = generateBookingId();
      retries += 1;
    }

    const booking = await Booking.create({
      devotee: req.user._id,
      temple: temple._id,
      darshanService: darshanService._id,
      devoteeName: devoteeName.trim(),
      phone: phone.trim(),
      email: email.toLowerCase().trim(),
      visitDate: parsedDate,
      quantity: qty,
      pricePerTicket,
      convenienceCharge,
      totalAmount,
      bookingId,
      status: 'Confirmed',
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('temple', 'name location timings images')
      .populate('darshanService', 'category price description');

    return res.status(201).json({
      success: true,
      message: 'Darshan booking confirmed!',
      booking: populatedBooking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get booking history for the authenticated devotee
 * @route   GET /api/bookings/my
 * @access  Private (Devotee)
 */
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ devotee: req.user._id })
      .populate('temple', 'name location timings images')
      .populate('darshanService', 'category price description')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single booking belonging to the authenticated devotee
 * @route   GET /api/bookings/:id
 * @access  Private (Devotee)
 */
const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { bookingId: id };

    const booking = await Booking.findOne(query)
      .populate('temple', 'name location timings images')
      .populate('darshanService', 'category price description');

    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (booking.devotee.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to view this booking.', 403));
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Download PDF booking confirmation with QR code for devotee's own booking
 * @route   GET /api/bookings/:id/pdf
 * @access  Private (Devotee)
 */
const downloadBookingPdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { bookingId: id };

    const booking = await Booking.findOne(query)
      .populate('temple', 'name location timings')
      .populate('darshanService', 'category price');

    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (booking.devotee.toString() !== req.user._id.toString()) {
      return next(
        new AppError('You are not authorized to download this booking ticket.', 403)
      );
    }

    await generateBookingPdf(booking, res);
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get bookings and aggregated per-temple revenue stats for organizer's temples only
 * @route   GET /api/bookings/organizer
 * @access  Private (Organizer)
 */
const getOrganizerBookings = async (req, res, next) => {
  try {
    const ownedTemples = await Temple.find({ organizer: req.user._id })
      .select('_id name location timings')
      .lean();

    if (ownedTemples.length === 0) {
      return res.status(200).json({
        success: true,
        summary: {
          totalTemples: 0,
          totalBookings: 0,
          totalTickets: 0,
          totalRevenue: 0,
          perTempleStats: [],
        },
        bookings: [],
      });
    }

    const templeIds = ownedTemples.map((t) => t._id);
    const bookingFilter = { temple: { $in: templeIds } };

    if (req.query.templeId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.templeId)) {
        return next(new AppError('Invalid templeId filter.', 400));
      }
      const isOwned = templeIds.some((id) => id.toString() === req.query.templeId);
      if (!isOwned) {
        return next(new AppError('You can only view bookings for your own temples.', 403));
      }
      bookingFilter.temple = new mongoose.Types.ObjectId(req.query.templeId);
    }

    if (req.query.status && ['Confirmed', 'Cancelled', 'Completed'].includes(req.query.status)) {
      bookingFilter.status = req.query.status;
    }

    // MongoDB Aggregation Pipeline: booking counts and revenue per temple
    const aggregatedStats = await Booking.aggregate([
      {
        $match: {
          temple: { $in: templeIds },
          status: { $ne: 'Cancelled' },
        },
      },
      {
        $group: {
          _id: '$temple',
          totalBookings: { $sum: 1 },
          totalTickets: { $sum: '$quantity' },
          baseRevenue: { $sum: { $multiply: ['$pricePerTicket', '$quantity'] } },
          totalConvenienceCharges: { $sum: '$convenienceCharge' },
          totalRevenue: { $sum: '$totalAmount' },
        },
      },
      {
        $lookup: {
          from: 'temples',
          localField: '_id',
          foreignField: '_id',
          as: 'templeInfo',
        },
      },
      { $unwind: '$templeInfo' },
      {
        $project: {
          _id: 0,
          templeId: '$_id',
          templeName: '$templeInfo.name',
          location: '$templeInfo.location',
          totalBookings: 1,
          totalTickets: 1,
          baseRevenue: { $round: ['$baseRevenue', 2] },
          totalConvenienceCharges: { $round: ['$totalConvenienceCharges', 2] },
          totalRevenue: { $round: ['$totalRevenue', 2] },
        },
      },
      { $sort: { totalRevenue: -1 } },
    ]);

    const statsByTempleId = new Map(
      aggregatedStats.map((item) => [item.templeId.toString(), item])
    );

    const perTempleStats = ownedTemples.map((t) => {
      const found = statsByTempleId.get(t._id.toString());
      return (
        found || {
          templeId: t._id,
          templeName: t.name,
          location: t.location,
          totalBookings: 0,
          totalTickets: 0,
          baseRevenue: 0,
          totalConvenienceCharges: 0,
          totalRevenue: 0,
        }
      );
    });

    const summary = perTempleStats.reduce(
      (acc, row) => {
        acc.totalBookings += row.totalBookings;
        acc.totalTickets += row.totalTickets;
        acc.totalRevenue = Number((acc.totalRevenue + row.totalRevenue).toFixed(2));
        return acc;
      },
      {
        totalTemples: ownedTemples.length,
        totalBookings: 0,
        totalTickets: 0,
        totalRevenue: 0,
        perTempleStats,
      }
    );

    // Only non-identifying ticket metrics are returned to organizers; devotee identity is restricted to Admin
    const bookings = await Booking.find(bookingFilter)
      .select(
        'bookingId temple darshanService visitDate quantity pricePerTicket convenienceCharge totalAmount status createdAt'
      )
      .populate('temple', 'name location')
      .populate('darshanService', 'category price')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      summary,
      bookings,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Cancel a devotee's own confirmed booking
 * @route   PATCH /api/bookings/:id/cancel
 * @access  Private (Devotee)
 */
const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { bookingId: id };

    const booking = await Booking.findOne(query);
    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (booking.devotee.toString() !== req.user._id.toString()) {
      return next(new AppError('You can only cancel your own booking.', 403));
    }

    if (booking.status === 'Cancelled') {
      return next(new AppError('This booking is already cancelled.', 400));
    }

    if (booking.status === 'Completed') {
      return next(new AppError('Completed bookings cannot be cancelled.', 400));
    }

    booking.status = 'Cancelled';
    await booking.save();

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully.',
      booking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Verify a booking pass by bookingId at temple entry (Organizer sees non-PII; Admin sees full)
 * @route   GET /api/bookings/verify/:bookingId
 * @access  Private (Organizer | Admin)
 */
const verifyBookingPass = async (req, res, next) => {
  try {
    const ref = (req.params.bookingId || '').trim().toUpperCase();
    if (!ref) {
      return next(new AppError('Booking reference ID is required.', 400));
    }

    const booking = await Booking.findOne({ bookingId: ref })
      .populate('temple', 'name location organizer')
      .populate('darshanService', 'category price')
      .lean();

    if (!booking) {
      return next(new AppError(`No booking found for reference ${ref}.`, 404));
    }

    if (
      req.user.role === 'organizer' &&
      booking.temple?.organizer?.toString() !== req.user._id.toString()
    ) {
      return next(
        new AppError('You can only verify booking passes for your own temples.', 403)
      );
    }

    const isAdmin = req.user.role === 'admin';
    const pass = {
      bookingId: booking.bookingId,
      valid: booking.status === 'Confirmed',
      status: booking.status,
      templeName: booking.temple?.name,
      templeLocation: booking.temple?.location,
      category: booking.darshanService?.category,
      visitDate: booking.visitDate,
      quantity: booking.quantity,
      totalAmount: booking.totalAmount,
      ...(isAdmin
        ? {
            devoteeName: booking.devoteeName,
            phone: booking.phone,
            email: booking.email,
          }
        : {}),
    };

    return res.status(200).json({
      success: true,
      pass,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  downloadBookingPdf,
  getOrganizerBookings,
  cancelBooking,
  verifyBookingPass,
};
