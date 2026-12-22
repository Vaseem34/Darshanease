const mongoose = require('mongoose');
const User = require('../models/User');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

/**
 * @desc    Get all registered devotees with their booking counts
 * @route   GET /api/admin/devotees
 * @access  Private (Admin)
 */
const getDevotees = async (_req, res, next) => {
  try {
    const [devotees, bookingStats] = await Promise.all([
      User.find({ role: 'devotee' }).sort({ createdAt: -1 }).lean(),
      Booking.aggregate([
        {
          $group: {
            _id: '$devotee',
            bookingCount: { $sum: 1 },
            totalSpent: {
              $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0] },
            },
          },
        },
      ]),
    ]);

    const statsMap = new Map(
      bookingStats.map((item) => [
        item._id.toString(),
        {
          bookingCount: item.bookingCount,
          totalSpent: Number(item.totalSpent.toFixed(2)),
        },
      ])
    );

    const enrichedDevotees = devotees.map((user) => ({
      ...user,
      ...(statsMap.get(user._id.toString()) || { bookingCount: 0, totalSpent: 0 }),
    }));

    return res.status(200).json({
      success: true,
      count: enrichedDevotees.length,
      devotees: enrichedDevotees,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all registered temple organizers with their temple counts
 * @route   GET /api/admin/organizers
 * @access  Private (Admin)
 */
const getOrganizers = async (_req, res, next) => {
  try {
    const [organizers, templeCounts] = await Promise.all([
      User.find({ role: 'organizer' }).sort({ createdAt: -1 }).lean(),
      Temple.aggregate([
        {
          $group: {
            _id: '$organizer',
            templeCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const countMap = new Map(
      templeCounts.map((item) => [item._id.toString(), item.templeCount])
    );

    const enrichedOrganizers = organizers.map((user) => ({
      ...user,
      templeCount: countMap.get(user._id.toString()) || 0,
    }));

    return res.status(200).json({
      success: true,
      count: enrichedOrganizers.length,
      organizers: enrichedOrganizers,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all administrator accounts
 * @route   GET /api/admin/admins
 * @access  Private (Admin)
 */
const getAdmins = async (_req, res, next) => {
  try {
    const admins = await User.find({ role: 'admin' }).sort({ createdAt: 1 }).lean();
    return res.status(200).json({
      success: true,
      count: admins.length,
      admins,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a devotee or organizer user profile
 * @route   PUT /api/admin/users/:id
 * @access  Private (Admin)
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid user ID.', 400));
    }

    const user = await User.findById(id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    if (user.role === 'admin' && user._id.toString() !== req.user._id.toString()) {
      return next(new AppError('Cannot modify another administrator account.', 403));
    }

    const { name, email, phone, role } = req.body;

    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail !== user.email) {
        const emailExists = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });
        if (emailExists) {
          return next(new AppError('Email address is already in use by another user.', 409));
        }
        user.email = normalizedEmail;
      }
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();

    if (role !== undefined && role !== user.role) {
      if (user.role === 'admin') {
        return next(new AppError('Administrator role cannot be changed.', 400));
      }
      if (!['devotee', 'organizer'].includes(role)) {
        return next(new AppError('Role can only be set to devotee or organizer.', 400));
      }
      user.role = role;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Platform-wide statistics powered by MongoDB aggregation pipelines
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const getPlatformStats = async (_req, res, next) => {
  try {
    const [userRoleStats, bookingStats, totalTemples, totalDarshanServices] =
      await Promise.all([
        User.aggregate([
          {
            $group: {
              _id: '$role',
              count: { $sum: 1 },
            },
          },
        ]),
        Booking.aggregate([
          {
            $facet: {
              overview: [
                {
                  $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    confirmedBookings: {
                      $sum: { $cond: [{ $eq: ['$status', 'Confirmed'] }, 1, 0] },
                    },
                    completedBookings: {
                      $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
                    },
                    cancelledBookings: {
                      $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] },
                    },
                    totalTicketsSold: {
                      $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$quantity', 0] },
                    },
                    totalRevenue: {
                      $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0] },
                    },
                    totalConvenienceFees: {
                      $sum: {
                        $cond: [{ $ne: ['$status', 'Cancelled'] }, '$convenienceCharge', 0],
                      },
                    },
                  },
                },
              ],
              byCategory: [
                { $match: { status: { $ne: 'Cancelled' } } },
                {
                  $lookup: {
                    from: 'darshanservices',
                    localField: 'darshanService',
                    foreignField: '_id',
                    as: 'service',
                  },
                },
                { $unwind: '$service' },
                {
                  $group: {
                    _id: '$service.category',
                    bookings: { $sum: 1 },
                    tickets: { $sum: '$quantity' },
                    revenue: { $sum: '$totalAmount' },
                  },
                },
                {
                  $project: {
                    _id: 0,
                    category: '$_id',
                    bookings: 1,
                    tickets: 1,
                    revenue: { $round: ['$revenue', 2] },
                  },
                },
              ],
              topTemples: [
                { $match: { status: { $ne: 'Cancelled' } } },
                {
                  $group: {
                    _id: '$temple',
                    bookings: { $sum: 1 },
                    tickets: { $sum: '$quantity' },
                    revenue: { $sum: '$totalAmount' },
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
                    name: '$templeInfo.name',
                    location: '$templeInfo.location',
                    bookings: 1,
                    tickets: 1,
                    revenue: { $round: ['$revenue', 2] },
                  },
                },
                { $sort: { revenue: -1, bookings: -1 } },
                { $limit: 5 },
              ],
            },
          },
        ]),
        Temple.countDocuments(),
        DarshanService.countDocuments(),
      ]);

    const roles = { devotee: 0, organizer: 0, admin: 0 };
    for (const row of userRoleStats) {
      roles[row._id] = row.count;
    }

    const overviewRaw = bookingStats[0]?.overview[0] || {
      totalBookings: 0,
      confirmedBookings: 0,
      completedBookings: 0,
      cancelledBookings: 0,
      totalTicketsSold: 0,
      totalRevenue: 0,
      totalConvenienceFees: 0,
    };

    return res.status(200).json({
      success: true,
      stats: {
        users: {
          devotees: roles.devotee,
          organizers: roles.organizer,
          admins: roles.admin,
          total: roles.devotee + roles.organizer + roles.admin,
        },
        temples: {
          totalTemples,
          totalDarshanServices,
        },
        bookings: {
          totalBookings: overviewRaw.totalBookings,
          confirmedBookings: overviewRaw.confirmedBookings,
          completedBookings: overviewRaw.completedBookings,
          cancelledBookings: overviewRaw.cancelledBookings,
          totalTicketsSold: overviewRaw.totalTicketsSold,
          totalRevenue: Number((overviewRaw.totalRevenue || 0).toFixed(2)),
          totalConvenienceFees: Number((overviewRaw.totalConvenienceFees || 0).toFixed(2)),
        },
        byCategory: bookingStats[0]?.byCategory || [],
        topTemples: bookingStats[0]?.topTemples || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all temples for platform records management
 * @route   GET /api/admin/temples
 * @access  Private (Admin)
 */
const getAllTemples = async (_req, res, next) => {
  try {
    const temples = await Temple.find()
      .populate('organizer', 'name email phone')
      .sort({ createdAt: -1 })
      .lean();

    const templeIds = temples.map((t) => t._id);
    const services = await DarshanService.find({ temple: { $in: templeIds } }).lean();
    const serviceCountMap = new Map();
    for (const svc of services) {
      const k = svc.temple.toString();
      serviceCountMap.set(k, (serviceCountMap.get(k) || 0) + 1);
    }

    const enrichedTemples = temples.map((t) => ({
      ...t,
      serviceCount: serviceCountMap.get(t._id.toString()) || 0,
    }));

    return res.status(200).json({
      success: true,
      count: enrichedTemples.length,
      temples: enrichedTemples,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all platform bookings for admin records management
 * @route   GET /api/admin/bookings
 * @access  Private (Admin)
 */
const getAllBookings = async (_req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('temple', 'name location')
      .populate('darshanService', 'category price')
      .populate('devotee', 'name email phone')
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
 * @desc    Update booking status as administrator
 * @route   PUT /api/admin/bookings/:id/status
 * @access  Private (Admin)
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid booking ID.', 400));
    }

    if (!['Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      return next(new AppError('Status must be Confirmed, Completed, or Cancelled.', 400));
    }

    const booking = await Booking.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    )
      .populate('temple', 'name location')
      .populate('darshanService', 'category price')
      .populate('devotee', 'name email phone');

    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    return res.status(200).json({
      success: true,
      message: 'Booking status updated.',
      booking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove a temple and its darshan services if it has no bookings
 * @route   DELETE /api/admin/temples/:id
 * @access  Private (Admin)
 */
const deleteTemple = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const temple = await Temple.findById(id);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const existingBookings = await Booking.countDocuments({ temple: id });
    if (existingBookings > 0) {
      return next(
        new AppError(
          'Cannot delete a temple that has existing booking records. Preserve historical records instead.',
          400
        )
      );
    }

    await DarshanService.deleteMany({ temple: id });
    await temple.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Temple record deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDevotees,
  getOrganizers,
  getAdmins,
  updateUser,
  getPlatformStats,
  getAllTemples,
  getAllBookings,
  updateBookingStatus,
  deleteTemple,
};
