const express = require('express');
const controller = require('../controllers/adminController');
const verifyToken = require('../middleware/verifyToken');
const isAdmin = require('../middleware/isAdmin');

const router = express.Router();

router.get('/users', verifyToken, isAdmin, controller.getUsers);
router.delete('/users/:id', verifyToken, isAdmin, controller.deleteUser);

module.exports = router;
