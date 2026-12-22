const mongoose = require('mongoose');
const DarshanService = require('../models/DarshanService');
const Temple = require('../models/Temple');
const AppError = require('../utils/AppError');

/**
 * @desc    Get darshan services for a specific temple
 * @route   GET /api/temples/:id/darshan
 * @access  Public
 */
const getTempleDarshanServices = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid temple ID.', 400));
    }

    const temple = await Temple.findById(id).select('_id name');
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const includeInactive = req.query.includeInactive === 'true';
    const filter = { temple: id };
    if (!includeInactive) {
      filter.isActive = true;
    }

    const services = await DarshanService.find(filter).sort({ category: 1 }).lean();

    return res.status(200).json({
      success: true,
      convenienceChargePercent: Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5),
      services,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Create a darshan service (Normal or VIP) for an organizer's own temple
 * @route   POST /api/darshan
 * @access  Private (Organizer)
 */
const parseBoolean = (val) => val === true || val === 'true' || val === 1 || val === '1';

const createDarshanService = async (req, res, next) => {
  try {
    const targetTempleId = req.body.temple || req.body.templeId;
    const { category, price, description, isActive } = req.body;

    if (!targetTempleId || !mongoose.Types.ObjectId.isValid(targetTempleId)) {
      return next(new AppError('Valid temple ID is required.', 400));
    }

    const temple = await Temple.findById(targetTempleId);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    if (temple.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError('You can only configure darshan services for your own temples.', 403)
      );
    }

    const existingService = await DarshanService.findOne({
      temple: targetTempleId,
      category,
    });
    if (existingService) {
      return next(
        new AppError(
          `${category} darshan service already exists for this temple. Please edit the existing service.`,
          409
        )
      );
    }

    const service = await DarshanService.create({
      temple: targetTempleId,
      category,
      price: Number(price),
      description: description.trim(),
      isActive: isActive !== undefined ? parseBoolean(isActive) : true,
    });

    return res.status(201).json({
      success: true,
      message: 'Darshan service created successfully.',
      service,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a darshan service for an organizer's own temple
 * @route   PUT /api/darshan/:id  (and PUT /api/darshan with body.id)
 * @access  Private (Organizer)
 */
const updateDarshanService = async (req, res, next) => {
  try {
    const serviceId = req.params.id || req.body.id || req.body._id;
    if (!serviceId || !mongoose.Types.ObjectId.isValid(serviceId)) {
      return next(new AppError('Valid darshan service ID is required.', 400));
    }

    const service = await DarshanService.findById(serviceId);
    if (!service) {
      return next(new AppError('Darshan service not found.', 404));
    }

    const temple = await Temple.findById(service.temple);
    if (!temple) {
      return next(new AppError('Associated temple not found.', 404));
    }

    if (temple.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError('You can only update darshan services for your own temples.', 403)
      );
    }

    const { category, price, description, isActive } = req.body;

    if (category !== undefined && category !== service.category) {
      const duplicate = await DarshanService.findOne({
        temple: service.temple,
        category,
        _id: { $ne: service._id },
      });
      if (duplicate) {
        return next(
          new AppError(`${category} darshan service already exists for this temple.`, 409)
        );
      }
      service.category = category;
    }

    if (price !== undefined) service.price = Number(price);
    if (description !== undefined) service.description = description.trim();
    if (isActive !== undefined) service.isActive = parseBoolean(isActive);

    await service.save();

    return res.status(200).json({
      success: true,
      message: 'Darshan service updated successfully.',
      service,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTempleDarshanServices,
  createDarshanService,
  updateDarshanService,
};
