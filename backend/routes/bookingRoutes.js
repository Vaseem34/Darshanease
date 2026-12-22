const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getMyBookings,
  getBookingById,
  downloadBookingPdf,
  getOrganizerBookings,
  cancelBooking,
  verifyBookingPass,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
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
    validate,
  ],
  createBooking
);

router.get('/my', protect, authorize('devotee'), getMyBookings);
router.get('/organizer', protect, authorize('organizer'), getOrganizerBookings);
router.get('/verify/:bookingId', protect, authorize('organizer', 'admin'), verifyBookingPass);
router.patch('/:id/cancel', protect, authorize('devotee'), cancelBooking);
router.put('/:id/cancel', protect, authorize('devotee'), cancelBooking);
router.get('/:id/pdf', protect, authorize('devotee'), downloadBookingPdf);
router.get('/:id', protect, authorize('devotee'), getBookingById);

module.exports = router;
