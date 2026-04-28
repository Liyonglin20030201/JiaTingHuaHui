const express = require('express');
const exportController = require('../controllers/exportController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/flowers', exportController.exportFlowers);

router.get('/tasks', exportController.exportTaskLogs);

module.exports = router;
