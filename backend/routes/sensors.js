const express = require('express');
const { body } = require('express-validator');
const sensorController = require('../controllers/sensorController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/latest', sensorController.getLatestData);

router.get('/history', sensorController.getHistoryData);

router.post('/', [
  body('temperature').isNumeric().withMessage('温度必须是数字'),
  body('humidity').isNumeric().withMessage('湿度必须是数字')
], sensorController.addSensorData);

router.post('/mock', sensorController.generateMockData);

module.exports = router;
