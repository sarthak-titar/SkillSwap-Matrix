const express = require('express');
const controller = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/me', verifyToken, controller.me);

module.exports = router;
