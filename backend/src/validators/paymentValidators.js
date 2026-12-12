const { body } = require('express-validator');

const simulatePaymentValidator = [
  body('bookingId').isMongoId().withMessage('Valid booking ID is required'),
  body('paymentMethod')
    .isIn(['UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'NET_BANKING'])
    .withMessage('Invalid payment method'),
  body('outcome')
    .isIn(['SUCCESS', 'FAILED'])
    .withMessage('Outcome must be SUCCESS or FAILED'),
  body('details').optional().isObject().withMessage('Payment details must be an object'),
];

module.exports = { simulatePaymentValidator };
