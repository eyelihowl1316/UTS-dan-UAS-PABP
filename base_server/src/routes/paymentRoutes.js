const express = require('express');
const controller = require('../controllers/paymentController');
const router = express.Router();

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.patch('/:id/status', controller.updateStatus);
router.patch('/:id/reject', controller.rejectProof);

module.exports = router;

