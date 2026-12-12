const express = require('express');
const routeController = require('../controllers/routeController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { routeCreateValidator, routeUpdateValidator } = require('../validators/routeValidators');

const router = express.Router();

router.get('/', routeController.listRoutes);
router.get('/:id', routeController.getRouteById);
router.post('/', protect, authorize('admin'), routeCreateValidator, validate, routeController.createRoute);
router.put('/:id', protect, authorize('admin'), routeUpdateValidator, validate, routeController.updateRoute);
router.delete('/:id', protect, authorize('admin'), routeController.deleteRoute);

module.exports = router;
