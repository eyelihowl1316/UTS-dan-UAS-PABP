const express = require('express');
const controller = require('../controllers/scheduleController');
const router = express.Router();
const authorize = require('../middlewares_helpers/authorize');

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', authorize('owner', 'admin'), controller.create);
router.put('/:id', authorize('owner', 'admin'), controller.update);
router.delete('/:id', authorize('owner', 'admin'), controller.remove);

module.exports = router;

