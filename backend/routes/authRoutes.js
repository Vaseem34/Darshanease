const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('phone')
      .trim()
      .isLength({ min: 7, max: 20 })
      .withMessage('Phone number must be between 7 and 20 characters.'),
    body('role')
      .optional()
      .isIn(['devotee', 'organizer'])
      .withMessage('Role must be either devotee or organizer.'),
    validate,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
    validate,
  ],
  login
);

router.get('/me', protect, getMe);

module.exports = router;
