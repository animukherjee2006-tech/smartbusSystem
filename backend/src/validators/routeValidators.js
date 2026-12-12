const { body, param } = require('express-validator');

const routeCreateValidator = [
  body('routeName').trim().notEmpty().withMessage('Route name is required'),
  body('routeCode').trim().notEmpty().withMessage('Route code is required'),
  body('source').trim().notEmpty().withMessage('Source is required'),
  body('destination').trim().notEmpty().withMessage('Destination is required'),
  body('distance').isFloat({ min: 0.5 }).withMessage('Route distance must be greater than 0'),
  body('stops').optional().isArray().withMessage('Stops must be an array'),
  body('stops.*.stopId').optional().isMongoId().withMessage('Invalid stop ID in stops list'),
  body('stops.*.sequence').optional().isInt({ min: 1 }).withMessage('Stop sequence must be >= 1'),
];

const routeUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid route ID'),
  body('routeName').optional().trim().notEmpty().withMessage('Route name cannot be empty'),
  body('routeCode').optional().trim().notEmpty().withMessage('Route code cannot be empty'),
  body('source').optional().trim().notEmpty().withMessage('Source cannot be empty'),
  body('destination').optional().trim().notEmpty().withMessage('Destination cannot be empty'),
  body('distance').optional().isFloat({ min: 0.5 }).withMessage('Route distance must be > 0'),
  body('stops').optional().isArray().withMessage('Stops must be an array'),
];

module.exports = { routeCreateValidator, routeUpdateValidator };
