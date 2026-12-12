const express = require('express');
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, authorize('admin'), userController.listUsers);
router.patch('/:id/toggle-status', protect, authorize('admin'), userController.toggleUserStatus);

module.exports = router;
