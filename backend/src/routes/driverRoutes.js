const express = require('express');
const driverController = require('../controllers/driverController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { driverCreateValidator, driverUpdateValidator } = require('../validators/driverValidators');

const router = express.Router();

router.get('/me', protect, authorize('driver'), driverController.getMyDriverProfile);
router.get('/', protect, authorize('admin'), driverController.listDrivers);
router.post('/', protect, authorize('admin'), driverCreateValidator, validate, driverController.createDriver);
router.put('/:id', protect, authorize('admin'), driverUpdateValidator, validate, driverController.updateDriver);

module.exports = router;
