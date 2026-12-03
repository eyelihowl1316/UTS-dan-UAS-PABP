const express = require('express');
const controller = require('../controllers/bookingController');
const authorize = require('../middlewares_helpers/authorize');
const router = express.Router();

// Customer
router.get('/me', authorize('customer'), controller.getMine);
router.get('/availability', authorize('customer', 'admin', 'owner'), controller.getAvailability);
router.patch('/:id/cancel', authorize('customer'), controller.cancelMine);

// Customer dan admin/owner
router.post('/', authorize('customer', 'admin', 'owner'), controller.create);

// Admin dan owner
router.get('/', authorize('owner', 'admin'), controller.getAll);
router.get('/:id', authorize('owner', 'admin'), controller.getById);
router.put('/:id', authorize('owner', 'admin'), controller.update);
router.patch('/:id/status', authorize('owner', 'admin'), controller.updateStatus);
router.delete('/:id', authorize('owner'), controller.remove);

module.exports = router;