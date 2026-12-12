const { body, param } = require('express-validator');

const createBookingValidator = [
  body('tripId').isMongoId().withMessage('Valid trip ID is required'),
  body('seats')
    .isArray({ min: 1, max: 10 })
    .withMessage('Please select between 1 and 10 seats'),
  body('seats.*').isInt({ min: 1, max: 80 }).withMessage('Invalid seat number'),
];

const bookingIdValidator = [param('id').isMongoId().withMessage('Invalid booking ID')];

module.exports = { createBookingValidator, bookingIdValidator };
