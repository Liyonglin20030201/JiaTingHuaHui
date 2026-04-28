const express = require('express');
const statsController = require('../controllers/statsController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/monthly-completion', statsController.getMonthlyCompletionRate);

router.get('/task-distribution', statsController.getTaskTypeDistribution);

router.get('/overview', statsController.getFlowerStats);

module.exports = router;
