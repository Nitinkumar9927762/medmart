// ─── routes/paymentRoutes.js ──────────────────────────────────────────────────
const payExpress = require('express');
const payRouter = payExpress.Router();
const {
  createRazorpayOrder, verifyPayment, razorpayWebhook, initiateRefund,
} = require('../controllers/paymentController');
const payAuth = require('../middleware/auth');

payRouter.post('/webhook', razorpayWebhook); // Must be before auth middleware
payRouter.use(payAuth.protect);
payRouter.post('/create-order', createRazorpayOrder);
payRouter.post('/verify', verifyPayment);
payRouter.post('/refund/:orderId', payAuth.authorize('admin', 'super_admin'), initiateRefund);

module.exports = payRouter;
