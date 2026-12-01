const express = require('express');
const controller = require('../controllers/bookingController');
const router = express.Router();
const authorize = require('../middlewares_helpers/authorize');

router.get('/', authorize('owner', 'admin'), controller.getAll);
router.get('/:id', authorize('owner', 'admin'), controller.getById);
router.post('/', authorize('owner', 'admin'), controller.create);
router.put('/:id', authorize('owner', 'admin'), controller.update);
router.patch('/:id/status', authorize('owner', 'admin'), controller.updateStatus);
router.delete('/:id', authorize('owner'), controller.remove);

module.exports = router;

