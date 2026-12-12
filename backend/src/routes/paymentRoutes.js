const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { simulatePaymentValidator } = require('../validators/paymentValidators');

const router = express.Router();

router.post(
  '/simulate',
  protect,
  authorize('passenger'),
  simulatePaymentValidator,
  validate,
  paymentController.simulateDummyPayment
);
router.get('/booking/:bookingId', protect, paymentController.getBookingPayments);

module.exports = router;
