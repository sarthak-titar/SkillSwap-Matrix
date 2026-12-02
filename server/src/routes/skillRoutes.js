const express = require('express');
const controller = require('../controllers/skillController');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

router.get('/skills', verifyToken, controller.getSkills);
router.get('/my-skills', verifyToken, controller.getMySkills);
router.post('/my-skills', verifyToken, controller.addMySkill);
router.delete('/my-skills/:id', verifyToken, controller.deleteMySkill);
router.get('/matches', verifyToken, controller.getMatches);

module.exports = router;
