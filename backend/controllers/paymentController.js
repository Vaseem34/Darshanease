const crypto = require('crypto');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const AppError = require('../utils/AppError');
const generateBookingId = require('../utils/generateBookingId');

const hasLiveRazorpayKeys = () => {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return (
    Boolean(keyId) &&
    Boolean(keySecret) &&
    !keyId.startsWith('replace_') &&
    !keySecret.startsWith('replace_')
  );
};

const computeBookingPricing = async ({ templeId, darshanServiceId, quantity }) => {
  if (!mongoose.Types.ObjectId.isValid(templeId)) {
    throw new AppError('Invalid temple ID.', 400);
  }
  if (!mongoose.Types.ObjectId.isValid(darshanServiceId)) {
    throw new AppError('Invalid darshan service ID.', 400);
  }

  const [temple, darshanService] = await Promise.all([
    Temple.findById(templeId),
    DarshanService.findById(darshanServiceId),
  ]);

  if (!temple) throw new AppError('Temple not found.', 404);
  if (!darshanService) throw new AppError('Selected darshan service not found.', 404);
  if (darshanService.temple.toString() !== temple._id.toString()) {
    throw new AppError('Selected darshan service does not belong to the chosen temple.', 400);
  }
  if (!darshanService.isActive) {
    throw new AppError('Selected darshan service is currently unavailable.', 400);
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
    throw new AppError('Ticket quantity must be between 1 and 20.', 400);
  }

  const pricePerTicket = Number(darshanService.price);
  const subtotal = Number((pricePerTicket * qty).toFixed(2));
  const chargePercent = Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5);
  const convenienceCharge = Number(((subtotal * chargePercent) / 100).toFixed(2));
  const totalAmount = Number((subtotal + convenienceCharge).toFixed(2));
  const amountPaise = Math.round(totalAmount * 100);

  return {
    temple,
    darshanService,
    qty,
    pricePerTicket,
    subtotal,
    chargePercent,
    convenienceCharge,
    totalAmount,
    amountPaise,
  };
};

/**
 * @desc    Create a Razorpay order (live Razorpay API when keys configured, else sandbox test order)
 * @route   POST /api/payments/create-order
 * @access  Private (Devotee)
 */
const createRazorpayOrder = async (req, res, next) => {
  try {
    const templeId = req.body.temple || req.body.templeId;
    const darshanServiceId = req.body.darshanService || req.body.darshanServiceId;
    const { quantity } = req.body;

    const quote = await computeBookingPricing({ templeId, darshanServiceId, quantity });
    const receipt = `de_rcpt_${Date.now()}`;

    if (hasLiveRazorpayKeys()) {
      const auth = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID.trim()}:${process.env.RAZORPAY_KEY_SECRET.trim()}`
      ).toString('base64');

      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: quote.amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            templeName: quote.temple.name,
            category: quote.darshanService.category,
          },
        }),
      });

      const rzpData = await rzpRes.json().catch(() => ({}));
      if (!rzpRes.ok || !rzpData.id) {
        return next(
          new AppError(
            rzpData?.error?.description || 'Failed to create Razorpay payment order.',
            502
          )
        );
      }

      return res.status(200).json({
        success: true,
        mode: 'razorpay_live',
        keyId: process.env.RAZORPAY_KEY_ID.trim(),
        orderId: rzpData.id,
        amountPaise: rzpData.amount,
        currency: rzpData.currency || 'INR',
        templeName: quote.temple.name,
        category: quote.darshanService.category,
        breakdown: {
          pricePerTicket: quote.pricePerTicket,
          quantity: quote.qty,
          subtotal: quote.subtotal,
          convenienceCharge: quote.convenienceCharge,
          totalAmount: quote.totalAmount,
        },
      });
    }

    // Razorpay Test/Sandbox Order when merchant keys are not yet supplied in .env
    const sandboxOrderId = `order_rzp_${crypto.randomBytes(6).toString('hex')}`;
    return res.status(200).json({
      success: true,
      mode: 'razorpay_sandbox',
      keyId: 'rzp_test_darshanease_demo',
      orderId: sandboxOrderId,
      amountPaise: quote.amountPaise,
      currency: 'INR',
      templeName: quote.temple.name,
      category: quote.darshanService.category,
      breakdown: {
        pricePerTicket: quote.pricePerTicket,
        quantity: quote.qty,
        subtotal: quote.subtotal,
        convenienceCharge: quote.convenienceCharge,
        totalAmount: quote.totalAmount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Verify Razorpay payment signature/receipt and issue confirmed Darshan booking
 * @route   POST /api/payments/verify-and-book
 * @access  Private (Devotee)
 */
const verifyAndCreateBooking = async (req, res, next) => {
  try {
    const templeId = req.body.temple || req.body.templeId;
    const darshanServiceId = req.body.darshanService || req.body.darshanServiceId;
    const {
      devoteeName,
      phone,
      email,
      visitDate,
      quantity,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentMethod,
    } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId) {
      return next(new AppError('Razorpay order ID and payment ID are required.', 400));
    }

    const parsedDate = new Date(visitDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return next(new AppError('Please provide a valid visit date.', 400));
    }

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const visitDateNormalized = new Date(parsedDate);
    visitDateNormalized.setUTCHours(0, 0, 0, 0);
    if (visitDateNormalized < todayStart) {
      return next(new AppError('Visit date cannot be in the past.', 400));
    }

    if (hasLiveRazorpayKeys()) {
      if (!razorpaySignature) {
        return next(new AppError('Razorpay payment signature is required.', 400));
      }
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      if (expectedSig !== razorpaySignature) {
        return next(new AppError('Razorpay payment signature verification failed.', 400));
      }
    } else if (
      !String(razorpayOrderId).startsWith('order_') ||
      !String(razorpayPaymentId).startsWith('pay_')
    ) {
      return next(new AppError('Invalid Razorpay test payment identifiers.', 400));
    }

    const quote = await computeBookingPricing({ templeId, darshanServiceId, quantity });

    let bookingId = generateBookingId();
    let retries = 0;
    while (retries < 3 && (await Booking.exists({ bookingId }))) {
      bookingId = generateBookingId();
      retries += 1;
    }

    const booking = await Booking.create({
      devotee: req.user._id,
      temple: quote.temple._id,
      darshanService: quote.darshanService._id,
      devoteeName: devoteeName.trim(),
      phone: phone.trim(),
      email: email.toLowerCase().trim(),
      visitDate: parsedDate,
      quantity: quote.qty,
      pricePerTicket: quote.pricePerTicket,
      convenienceCharge: quote.convenienceCharge,
      totalAmount: quote.totalAmount,
      bookingId,
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: paymentMethod || 'Razorpay (UPI / Card)',
      razorpayOrderId,
      razorpayPaymentId,
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('temple', 'name location timings images')
      .populate('darshanService', 'category price description');

    return res.status(201).json({
      success: true,
      message: 'Payment verified and darshan booking confirmed!',
      booking: populatedBooking,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRazorpayOrder,
  verifyAndCreateBooking,
};
