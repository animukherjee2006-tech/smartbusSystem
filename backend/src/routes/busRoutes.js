const express = require('express');
const busController = require('../controllers/busController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { busCreateValidator, busUpdateValidator } = require('../validators/busValidators');

const router = express.Router();

router.get('/', protect, busController.listBuses);
router.get('/:id', protect, busController.getBusById);

router.post('/', protect, authorize('admin'), busCreateValidator, validate, busController.createBus);
router.put('/:id', protect, authorize('admin'), busUpdateValidator, validate, busController.updateBus);
router.delete('/:id', protect, authorize('admin'), busController.deleteBus);

module.exports = router;
