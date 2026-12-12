const { body, param } = require('express-validator');

const stopCreateValidator = [
  body('stopName').trim().notEmpty().withMessage('Stop name is required'),
  body('code').trim().notEmpty().withMessage('Stop code is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude (-90 to 90) is required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude (-180 to 180) is required'),
  body('address').optional().trim(),
];

const stopUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid stop ID'),
  body('stopName').optional().trim().notEmpty().withMessage('Stop name cannot be empty'),
  body('code').optional().trim().notEmpty().withMessage('Stop code cannot be empty'),
  body('latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
  body('longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
];

module.exports = { stopCreateValidator, stopUpdateValidator };
