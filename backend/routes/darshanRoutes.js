const express = require('express');
const { body } = require('express-validator');
const {
  createDarshanService,
  updateDarshanService,
} = require('../controllers/darshanController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('organizer'),
  [
    body('category')
      .isIn(['Normal', 'VIP'])
      .withMessage('Category must be either Normal or VIP.'),
    body('price')
      .isFloat({ min: 0 })
      .withMessage('Price must be a valid non-negative number.'),
    body('description')
      .trim()
      .isLength({ min: 5, max: 500 })
      .withMessage('Description must be between 5 and 500 characters.'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean.'),
    validate,
  ],
  createDarshanService
);

const updateRules = [
  body('category')
    .optional()
    .isIn(['Normal', 'VIP'])
    .withMessage('Category must be either Normal or VIP.'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a valid non-negative number.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Description must be between 5 and 500 characters.'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean.'),
  validate,
];

router.put('/', protect, authorize('organizer'), updateRules, updateDarshanService);
router.put('/:id', protect, authorize('organizer'), updateRules, updateDarshanService);

module.exports = router;
