const express = require('express');
const { body } = require('express-validator');
const {
  chatWithAssistant,
  generateTempleContent,
  generateVisitGuide,
} = require('../controllers/aiController');
const { protect, authorize, optionalProtect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/chat',
  optionalProtect,
  [
    body('message')
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Message must be between 1 and 1000 characters.'),
    body('history').optional().isArray().withMessage('History must be an array.'),
    validate,
  ],
  chatWithAssistant
);

router.post(
  '/generate-temple-content',
  protect,
  authorize('organizer'),
  [
    body('type')
      .optional()
      .isIn(['temple_description', 'darshan_description'])
      .withMessage('Invalid content generation type.'),
    validate,
  ],
  generateTempleContent
);

router.post(
  '/visit-guide',
  [
    body('templeId').notEmpty().withMessage('templeId is required.'),
    validate,
  ],
  generateVisitGuide
);

module.exports = router;
