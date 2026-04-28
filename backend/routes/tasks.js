const express = require('express');
const { body, param } = require('express-validator');
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', taskController.getAllTasks);

router.get('/:id', [
  param('id').isInt().withMessage('有效的任务ID')
], taskController.getTaskById);

router.post('/', [
  body('flower_id').isInt().withMessage('有效的花卉ID'),
  body('task_type').isIn(['water', 'fertilize', 'prune', 'repot']).withMessage('无效的任务类型'),
  body('scheduled_date').isDate().withMessage('有效的日期格式')
], taskController.createTask);

router.put('/:id', [
  param('id').isInt().withMessage('有效的任务ID'),
  body('flower_id').isInt().withMessage('有效的花卉ID'),
  body('task_type').isIn(['water', 'fertilize', 'prune', 'repot']).withMessage('无效的任务类型'),
  body('scheduled_date').isDate().withMessage('有效的日期格式'),
  body('status').optional().isIn(['pending', 'completed', 'cancelled']).withMessage('无效的状态')
], taskController.updateTask);

router.post('/:id/complete', [
  param('id').isInt().withMessage('有效的任务ID')
], taskController.completeTask);

router.delete('/:id', [
  param('id').isInt().withMessage('有效的任务ID')
], taskController.deleteTask);

module.exports = router;
