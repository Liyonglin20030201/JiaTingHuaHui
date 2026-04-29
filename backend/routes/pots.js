const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const potController = require('../controllers/potController');

router.use(authMiddleware);

router.get('/', potController.getAllPots);
router.get('/stats', potController.getPotStats);
router.get('/:id', potController.getPotById);
router.post('/', potController.createPot);
router.put('/:id', potController.updatePot);
router.delete('/:id', potController.deletePot);

module.exports = router;
