const express = require('express');
const { getDailyPanchang } = require('../controllers/utilityController');

const router = express.Router();

router.get('/', getDailyPanchang);

module.exports = router;
