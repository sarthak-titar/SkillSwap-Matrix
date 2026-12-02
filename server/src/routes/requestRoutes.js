const express = require('express');
const controller = require('../controllers/requestController');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

router.post('/', verifyToken, controller.sendRequest);
router.get('/', verifyToken, controller.getRequests);
router.put('/:id', verifyToken, controller.updateRequest);

module.exports = router;
