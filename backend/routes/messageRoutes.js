const express = require('express');
const { body } = require('express-validator');
const { getMessages, postMessage } = require('../controllers/messageController');
const { optionalProtect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getMessages);

router.post(
  '/',
  optionalProtect,
  [
    body('text')
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Message must be between 1 and 1000 characters.'),
    body('room').optional().trim().isLength({ min: 1, max: 80 }),
    body('senderName').optional().trim().isLength({ min: 1, max: 60 }),
    validate,
  ],
  postMessage
);

module.exports = router;
