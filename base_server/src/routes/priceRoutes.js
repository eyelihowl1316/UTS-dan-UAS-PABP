const express = require('express');
const controller = require('../controllers/priceController');
const router = express.Router();
const authorize = require('../middlewares_helpers/authorize');

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', authorize('owner'), controller.create);
router.put('/:id', authorize('owner'), controller.update);
router.delete('/:id', authorize('owner'), controller.remove);

module.exports = router;

