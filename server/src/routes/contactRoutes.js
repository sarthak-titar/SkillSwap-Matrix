const express = require('express');
const controller = require('../controllers/contactController');

const router = express.Router();

router.post('/', controller.saveMessage);

module.exports = router;
