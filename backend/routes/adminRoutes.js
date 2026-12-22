const express = require('express');
const { body } = require('express-validator');
const {
  getDevotees,
  getOrganizers,
  getAdmins,
  updateUser,
  getPlatformStats,
  getAllTemples,
  getAllBookings,
  updateBookingStatus,
  deleteTemple,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/devotees', getDevotees);
router.get('/organizers', getOrganizers);
router.get('/admins', getAdmins);
router.get('/stats', getPlatformStats);
router.get('/temples', getAllTemples);
router.get('/bookings', getAllBookings);

router.put(
  '/users/:id',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('phone')
      .optional()
      .trim()
      .isLength({ min: 7, max: 20 })
      .withMessage('Phone number must be between 7 and 20 characters.'),
    body('role')
      .optional()
      .isIn(['devotee', 'organizer'])
      .withMessage('Role can only be devotee or organizer.'),
    validate,
  ],
  updateUser
);

router.put(
  '/bookings/:id/status',
  [
    body('status')
      .isIn(['Confirmed', 'Completed', 'Cancelled'])
      .withMessage('Status must be Confirmed, Completed, or Cancelled.'),
    validate,
  ],
  updateBookingStatus
);

router.delete('/temples/:id', deleteTemple);

module.exports = router;
