const express = require('express');
const locationController = require('../controllers/locationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/update',
  protect,
  authorize('driver'),
  locationController.updateLocationValidator,
  validate,
  locationController.updateLiveLocation
);
router.get('/active', locationController.getActiveLocations);
router.get('/trip/:tripId', locationController.getTripLocation);

module.exports = router;
