const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const locationController = require('../controllers/locationController');

router.use(authMiddleware);

router.get('/', locationController.getAllLocations);
router.get('/analysis', locationController.getLocationAnalysis);
router.get('/move-history', locationController.getMoveHistory);
router.get('/:id', locationController.getLocationById);
router.post('/', locationController.createLocation);
router.post('/move', locationController.moveFlower);
router.put('/:id', locationController.updateLocation);
router.delete('/:id', locationController.deleteLocation);

module.exports = router;
