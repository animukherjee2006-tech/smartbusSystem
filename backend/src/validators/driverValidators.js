const { body, param } = require('express-validator');

const driverCreateValidator = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Driver name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').trim().matches(/^[0-9+\-\s]{7,15}$/).withMessage('Valid phone number is required'),
  body('password')
    .optional({ checkFalsy: true })
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('licenseNumber').trim().notEmpty().withMessage('License number is required'),
  body('assignedBus').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid bus ID'),
  body('availability')
    .optional()
    .isIn(['available', 'on-trip', 'off-duty'])
    .withMessage('Invalid availability status'),
];

const driverUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid driver ID'),
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Invalid name'),
  body('phone').optional().trim().matches(/^[0-9+\-\s]{7,15}$/).withMessage('Invalid phone number'),
  body('licenseNumber').optional().trim().notEmpty().withMessage('License number cannot be empty'),
  body('assignedBus').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid bus ID'),
  body('availability')
    .optional()
    .isIn(['available', 'on-trip', 'off-duty'])
    .withMessage('Invalid availability status'),
];

module.exports = { driverCreateValidator, driverUpdateValidator };
