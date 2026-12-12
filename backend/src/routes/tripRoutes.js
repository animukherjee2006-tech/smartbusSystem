const express = require('express');
const tripController = require('../controllers/tripController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/search', tripController.searchTrips);
router.get('/driver/my-trips', protect, authorize('driver'), tripController.getDriverTrips);
router.get('/:id', tripController.getTripById);
router.patch('/:id/start', protect, authorize('driver'), tripController.startTrip);
router.patch('/:id/end', protect, authorize('driver'), tripController.endTrip);

module.exports = router;
