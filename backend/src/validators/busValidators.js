const { body, param } = require('express-validator');

const busCreateValidator = [
  body('busNumber').trim().notEmpty().withMessage('Bus number is required'),
  body('registrationNumber').trim().notEmpty().withMessage('Registration number is required'),
  body('busType')
    .isIn(['AC', 'Non-AC', 'Volvo', 'Mini', 'Electric'])
    .withMessage('Invalid bus type'),
  body('capacity')
    .isInt({ min: 10, max: 80 })
    .withMessage('Capacity must be between 10 and 80'),
  body('status')
    .optional()
    .isIn(['active', 'maintenance', 'inactive'])
    .withMessage('Invalid bus status'),
  body('assignedRoute').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid route ID'),
];

const busUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid bus ID'),
  body('busNumber').optional().trim().notEmpty().withMessage('Bus number cannot be empty'),
  body('registrationNumber').optional().trim().notEmpty().withMessage('Registration number cannot be empty'),
  body('busType')
    .optional()
    .isIn(['AC', 'Non-AC', 'Volvo', 'Mini', 'Electric'])
    .withMessage('Invalid bus type'),
  body('capacity')
    .optional()
    .isInt({ min: 10, max: 80 })
    .withMessage('Capacity must be between 10 and 80'),
  body('status')
    .optional()
    .isIn(['active', 'maintenance', 'inactive'])
    .withMessage('Invalid bus status'),
  body('assignedRoute').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid route ID'),
];

module.exports = { busCreateValidator, busUpdateValidator };
