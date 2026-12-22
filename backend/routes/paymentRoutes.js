const express = require('express');
const { body } = require('express-validator');
const {
  createRazorpayOrder,
  verifyAndCreateBooking,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/create-order',
  protect,
  authorize('devotee'),
  [
    body('quantity')
      .isInt({ min: 1, max: 20 })
      .withMessage('Ticket quantity must be between 1 and 20.'),
    validate,
  ],
  createRazorpayOrder
);

router.post(
  '/verify-and-book',
  protect,
  authorize('devotee'),
  [
    body('devoteeName')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Devotee name must be between 2 and 100 characters.'),
    body('phone')
      .trim()
      .isLength({ min: 7, max: 20 })
      .withMessage('Phone number must be between 7 and 20 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('visitDate').notEmpty().withMessage('Visit date is required.'),
    body('quantity')
      .isInt({ min: 1, max: 20 })
      .withMessage('Ticket quantity must be between 1 and 20.'),
    body('razorpayOrderId').notEmpty().withMessage('Razorpay order ID is required.'),
    body('razorpayPaymentId').notEmpty().withMessage('Razorpay payment ID is required.'),
    validate,
  ],
  verifyAndCreateBooking
);

module.exports = router;
