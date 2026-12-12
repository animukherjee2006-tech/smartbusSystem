const express = require('express');
const stopController = require('../controllers/stopController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { stopCreateValidator, stopUpdateValidator } = require('../validators/stopValidators');

const router = express.Router();

router.get('/', stopController.listStops);
router.post('/', protect, authorize('admin'), stopCreateValidator, validate, stopController.createStop);
router.put('/:id', protect, authorize('admin'), stopUpdateValidator, validate, stopController.updateStop);
router.delete('/:id', protect, authorize('admin'), stopController.deleteStop);

module.exports = router;
