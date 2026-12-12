const express = require('express');
const bookingController = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createBookingValidator, bookingIdValidator } = require('../validators/bookingValidators');

const router = express.Router();

router.post('/', protect, authorize('passenger'), createBookingValidator, validate, bookingController.createBooking);
router.get('/my', protect, authorize('passenger'), bookingController.getMyBookings);
router.get('/verify/:token', protect, authorize('admin', 'driver'), bookingController.verifyTicketToken);
router.get('/', protect, authorize('admin'), bookingController.listAllBookings);
router.get('/:id', protect, bookingIdValidator, validate, bookingController.getBookingById);
router.patch('/:id/cancel', protect, bookingIdValidator, validate, bookingController.cancelBooking);

module.exports = router;
