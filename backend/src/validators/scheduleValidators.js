const { body, param } = require('express-validator');

const scheduleCreateValidator = [
  body('busId').isMongoId().withMessage('Valid bus ID is required'),
  body('routeId').isMongoId().withMessage('Valid route ID is required'),
  body('driverId').isMongoId().withMessage('Valid driver ID is required'),
  body('departureTime')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Departure time must be HH:MM (24-hour)'),
  body('arrivalTime')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Arrival time must be HH:MM (24-hour)'),
  body('fare').isFloat({ min: 1 }).withMessage('Ticket fare must be at least ₹1'),
  body('isActive').optional().isBoolean(),
];

const scheduleUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid schedule ID'),
  body('busId').optional().isMongoId().withMessage('Invalid bus ID'),
  body('routeId').optional().isMongoId().withMessage('Invalid route ID'),
  body('driverId').optional().isMongoId().withMessage('Invalid driver ID'),
  body('departureTime')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Departure time must be HH:MM'),
  body('arrivalTime')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Arrival time must be HH:MM'),
  body('fare').optional().isFloat({ min: 1 }).withMessage('Fare must be at least ₹1'),
  body('isActive').optional().isBoolean(),
];

module.exports = { scheduleCreateValidator, scheduleUpdateValidator };
