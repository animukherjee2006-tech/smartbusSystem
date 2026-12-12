const express = require('express');
const scheduleController = require('../controllers/scheduleController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { scheduleCreateValidator, scheduleUpdateValidator } = require('../validators/scheduleValidators');

const router = express.Router();

router.get('/', scheduleController.listSchedules);
router.post('/', protect, authorize('admin'), scheduleCreateValidator, validate, scheduleController.createSchedule);
router.put('/:id', protect, authorize('admin'), scheduleUpdateValidator, validate, scheduleController.updateSchedule);
router.patch('/:id/toggle', protect, authorize('admin'), scheduleController.toggleSchedule);
router.delete('/:id', protect, authorize('admin'), scheduleController.deleteSchedule);

module.exports = router;
