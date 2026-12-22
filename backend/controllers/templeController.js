const mongoose = require('mongoose');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const Booking = require('../models/Booking');
const Feedback = require('../models/Feedback');
const AppError = require('../utils/AppError');
const { fetchTempleLocationInsights } = require('../utils/mapsClient');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    List all temples with optional search by name or location
 * @route   GET /api/temples
 * @access  Public
 */
const getTemples = async (req, res, next) => {
  try {
    const { search, location, category, sort } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ name: regex }, { location: regex }];
    }

    if (location && location.trim()) {
      query.location = new RegExp(escapeRegex(location.trim()), 'i');
    }

    const temples = await Temple.find(query)
      .populate('organizer', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const templeIds = temples.map((t) => t._id);
    const [activeServices, feedbackAgg] = await Promise.all([
      DarshanService.find({
        temple: { $in: templeIds },
        isActive: true,
      })
        .select('temple category price description isActive')
        .sort({ price: 1 })
        .lean(),
      Feedback.aggregate([
        { $match: { temple: { $in: templeIds } } },
        {
          $group: {
            _id: '$temple',
            averageRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const serviceMap = new Map();
    for (const svc of activeServices) {
      const key = svc.temple.toString();
      if (!serviceMap.has(key)) serviceMap.set(key, []);
      serviceMap.get(key).push(svc);
    }

    const ratingMap = new Map(
      feedbackAgg.map((r) => [
        r._id.toString(),
        {
          averageRating: Number(r.averageRating.toFixed(1)),
          reviewCount: r.reviewCount,
        },
      ])
    );

    let enrichedTemples = temples.map((temple) => {
      const idStr = temple._id.toString();
      const services = serviceMap.get(idStr) || [];
      const minPrice =
        services.length > 0 ? Math.min(...services.map((s) => s.price)) : null;
      const ratingInfo = ratingMap.get(idStr) || { averageRating: 0, reviewCount: 0 };
      return {
        ...temple,
        darshanServices: services,
        startingPrice: minPrice,
        averageRating: ratingInfo.averageRating,
        reviewCount: ratingInfo.reviewCount,
      };
    });

    if (category && ['Normal', 'VIP'].includes(category)) {
      enrichedTemples = enrichedTemples.filter((t) =>
        t.darshanServices.some((s) => s.category === category)
      );
    }

    if (sort === 'name_asc') {
      enrichedTemples.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'price_asc') {
      enrichedTemples.sort(
        (a, b) => (a.startingPrice ?? Number.MAX_SAFE_INTEGER) - (b.startingPrice ?? Number.MAX_SAFE_INTEGER)
      );
    } else if (sort === 'price_desc') {
      enrichedTemples.sort((a, b) => (b.startingPrice ?? -1) - (a.startingPrice ?? -1));
    }

    return res.status(200).json({
      success: true,
      count: enrichedTemples.length,
      convenienceChargePercent: Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5),
      temples: enrichedTemples,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get temples owned by the authenticated organizer along with darshan & booking stats
 * @route   GET /api/temples/mine
 * @access  Private (Organizer)
 */
const getMyTemples = async (req, res, next) => {
  try {
    const temples = await Temple.find({ organizer: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const templeIds = temples.map((t) => t._id);

    const [services, bookingAgg] = await Promise.all([
      DarshanService.find({ temple: { $in: templeIds } })
        .sort({ category: 1 })
        .lean(),
      Booking.aggregate([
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
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    const serviceMap = new Map();
    for (const svc of services) {
      const key = svc.temple.toString();
      if (!serviceMap.has(key)) serviceMap.set(key, []);
      serviceMap.get(key).push(svc);
    }

    const statsMap = new Map();
    for (const row of bookingAgg) {
      statsMap.set(row._id.toString(), {
        totalBookings: row.totalBookings,
        totalTickets: row.totalTickets,
        totalRevenue: Number(row.totalRevenue.toFixed(2)),
      });
    }

    const enrichedTemples = temples.map((temple) => {
      const idStr = temple._id.toString();
      return {
        ...temple,
        darshanServices: serviceMap.get(idStr) || [],
        stats: statsMap.get(idStr) || {
          totalBookings: 0,
          totalTickets: 0,
          totalRevenue: 0,
        },
      };
    });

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
 * @desc    Get single temple details by ID including active darshan services
 * @route   GET /api/temples/:id
 * @access  Public
 */
const getTempleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const temple = await Temple.findById(id)
      .populate('organizer', 'name email')
      .lean();

    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const [darshanServices, feedbackAgg] = await Promise.all([
      DarshanService.find({
        temple: temple._id,
        isActive: true,
      })
        .sort({ category: 1 })
        .lean(),
      Feedback.aggregate([
        { $match: { temple: temple._id } },
        {
          $group: {
            _id: '$temple',
            averageRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const ratingInfo = feedbackAgg[0]
      ? {
          averageRating: Number(feedbackAgg[0].averageRating.toFixed(1)),
          reviewCount: feedbackAgg[0].reviewCount,
        }
      : { averageRating: 0, reviewCount: 0 };

    return res.status(200).json({
      success: true,
      convenienceChargePercent: Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5),
      temple: {
        ...temple,
        darshanServices,
        averageRating: ratingInfo.averageRating,
        reviewCount: ratingInfo.reviewCount,
      },
      darshanServices,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Create a new temple profile with optional uploaded images
 * @route   POST /api/temples
 * @access  Private (Organizer)
 */
const createTemple = async (req, res, next) => {
  try {
    const { name, description, location, timings } = req.body;
    const uploadedImages = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/temples/${file.filename}`)
      : [];

    const temple = await Temple.create({
      name: name.trim(),
      description: description.trim(),
      location: location.trim(),
      timings: timings.trim(),
      images: uploadedImages,
      organizer: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Temple created successfully.',
      temple,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update an existing temple profile (organizer must own the temple)
 * @route   PUT /api/temples/:id  (and PUT /api/temples with body.id)
 * @access  Private (Organizer)
 */
const updateTemple = async (req, res, next) => {
  try {
    const templeId = req.params.id || req.body.id || req.body._id;
    if (!templeId || !mongoose.Types.ObjectId.isValid(templeId)) {
      return next(new AppError('Valid temple ID is required.', 400));
    }

    const temple = await Temple.findById(templeId);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    if (temple.organizer.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to update this temple.', 403));
    }

    const { name, description, location, timings, existingImages } = req.body;

    if (name !== undefined) temple.name = name.trim();
    if (description !== undefined) temple.description = description.trim();
    if (location !== undefined) temple.location = location.trim();
    if (timings !== undefined) temple.timings = timings.trim();

    const newlyUploaded = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/temples/${file.filename}`)
      : [];

    if (existingImages !== undefined) {
      let retained = [];
      if (Array.isArray(existingImages)) {
        retained = existingImages.filter((img) => typeof img === 'string' && img.trim());
      } else if (typeof existingImages === 'string' && existingImages.trim()) {
        try {
          const parsed = JSON.parse(existingImages);
          retained = Array.isArray(parsed)
            ? parsed.filter((img) => typeof img === 'string' && img.trim())
            : [existingImages.trim()];
        } catch {
          retained = [existingImages.trim()];
        }
      }
      temple.images = [...retained, ...newlyUploaded];
    } else if (newlyUploaded.length > 0) {
      temple.images = [...temple.images, ...newlyUploaded];
    }

    await temple.save();

    return res.status(200).json({
      success: true,
      message: 'Temple updated successfully.',
      temple,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Estimate live daily darshan slot availability and crowd level for a temple & date
 * @route   GET /api/temples/:id/availability?date=YYYY-MM-DD
 * @access  Public
 */
const getTempleAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const temple = await Temple.findById(id).select('_id name').lean();
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const dateStr = req.query.date || new Date().toISOString().split('T')[0];
    const target = new Date(dateStr);
    if (Number.isNaN(target.getTime())) {
      return next(new AppError('Invalid date format.', 400));
    }

    const dayStart = new Date(target);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const [services, bookedAgg] = await Promise.all([
      DarshanService.find({ temple: id, isActive: true }).lean(),
      Booking.aggregate([
        {
          $match: {
            temple: new mongoose.Types.ObjectId(id),
            visitDate: { $gte: dayStart, $lt: dayEnd },
            status: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: '$darshanService',
            ticketsBooked: { $sum: '$quantity' },
          },
        },
      ]),
    ]);

    const bookedMap = new Map(
      bookedAgg.map((row) => [row._id.toString(), row.ticketsBooked])
    );

    const availability = services.map((svc) => {
      const dailyCapacity = svc.category === 'VIP' ? 150 : 500;
      const booked = bookedMap.get(svc._id.toString()) || 0;
      const remaining = Math.max(0, dailyCapacity - booked);
      const ratio = booked / dailyCapacity;
      const crowdLevel = ratio >= 0.75 ? 'High' : ratio >= 0.35 ? 'Moderate' : 'Low';
      return {
        serviceId: svc._id,
        category: svc.category,
        dailyCapacity,
        booked,
        remaining,
        crowdLevel,
      };
    });

    return res.status(200).json({
      success: true,
      date: dayStart.toISOString().split('T')[0],
      availability,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Fetch live Google Places coordinates, map embed URL, directions, and nearby pilgrim stays/transit
 * @route   GET /api/temples/:id/location-info
 * @access  Public
 */
const getTempleLocationInfo = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const temple = await Temple.findById(id).select('name location').lean();
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const locationInfo = await fetchTempleLocationInsights(temple.name, temple.location);

    return res.status(200).json({
      success: true,
      ...locationInfo,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTemples,
  getMyTemples,
  getTempleById,
  getTempleAvailability,
  getTempleLocationInfo,
  createTemple,
  updateTemple,
};
