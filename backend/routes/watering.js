const express = require('express');
const { body, param } = require('express-validator');
const wateringController = require('../controllers/wateringController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', wateringController.getSuggestions);

router.get('/pending', wateringController.getPendingSuggestions);

router.get('/stats', wateringController.getStatistics);

router.get('/history', wateringController.getHistory);

router.get('/:id', [
  param('id').isInt().withMessage('有效的建议ID')
], wateringController.getSuggestionById);

router.post('/soil-data', [
  body('moisture_level').isNumeric().withMessage('土壤湿度必须是数字')
], wateringController.addSoilSensorData);

router.post('/:id/execute', [
  param('id').isInt().withMessage('有效的建议ID'),
  body('feedback').optional().isIn(['just_right', 'too_less', 'too_much']).withMessage('无效的反馈类型')
], wateringController.executeSuggestion);

router.post('/:id/ignore', [
  param('id').isInt().withMessage('有效的建议ID')
], wateringController.ignoreSuggestion);

module.exports = router;
