const express = require('express');
const { body } = require('express-validator');
const {
  getTemples,
  getMyTemples,
  getTempleById,
  getTempleAvailability,
  getTempleLocationInfo,
  createTemple,
  updateTemple,
} = require('../controllers/templeController');
const { getTempleDarshanServices } = require('../controllers/darshanController');
const { getTempleFeedback } = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadTempleImages } = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

const createTempleRules = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Temple name must be between 3 and 150 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Location must be between 2 and 200 characters.'),
  body('timings')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Operating timings are required (3-150 characters).'),
  validate,
];

const updateTempleRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Temple name must be between 3 and 150 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),
  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Location must be between 2 and 200 characters.'),
  body('timings')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Operating timings must be between 3 and 150 characters.'),
  validate,
];

// Protected organizer routes must precede :id param routes
router.get('/mine', protect, authorize('organizer'), getMyTemples);

router.get('/', getTemples);
router.get('/:id/darshan', getTempleDarshanServices);
router.get('/:id/feedback', getTempleFeedback);
router.get('/:id/availability', getTempleAvailability);
router.get('/:id/location-info', getTempleLocationInfo);
router.get('/:id', getTempleById);

router.post(
  '/',
  protect,
  authorize('organizer'),
  uploadTempleImages,
  createTempleRules,
  createTemple
);

router.put(
  '/',
  protect,
  authorize('organizer'),
  uploadTempleImages,
  updateTempleRules,
  updateTemple
);

router.put(
  '/:id',
  protect,
  authorize('organizer'),
  uploadTempleImages,
  updateTempleRules,
  updateTemple
);

module.exports = router;
