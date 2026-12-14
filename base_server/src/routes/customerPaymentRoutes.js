const express=require('express');
const controller=require('../controllers/customerPaymentController');
const authorize=require('../middlewares_helpers/authorize');
const router=express.Router();
router.get('/banks',authorize('customer'),controller.getBanks);
router.get('/booking/:bookingId',authorize('customer'),controller.getByBooking);
router.post('/:bookingId/proof',authorize('customer'),controller.submitProof);
module.exports=router;
