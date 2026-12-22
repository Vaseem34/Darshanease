const express = require('express');
const { body } = require('express-validator');
const { submitFeedback, getMyFeedback } = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('devotee'),
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Overall rating must be between 1 and 5.'),
    body('queueExperience')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Queue experience rating must be between 1 and 5.'),
    body('comment')
      .trim()
      .isLength({ min: 3, max: 800 })
      .withMessage('Feedback comment must be between 3 and 800 characters.'),
    validate,
  ],
  submitFeedback
);

router.get('/my', protect, authorize('devotee'), getMyFeedback);

module.exports = router;
