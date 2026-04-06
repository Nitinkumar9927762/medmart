// ─── routes/orderRoutes.js ────────────────────────────────────────────────────
const orderExpress = require('express');
const orderRouter = orderExpress.Router();
const {
  createOrder, getMyOrders, getOrder, trackOrder,
  cancelOrder, getAllOrders, updateOrderStatus,
} = require('../controllers/orderController');
const orderAuth = require('../middleware/auth');

orderRouter.get('/track/:trackingId', trackOrder);
orderRouter.use(orderAuth.protect);
orderRouter.post('/', createOrder);
orderRouter.get('/my-orders', getMyOrders);
orderRouter.get('/:id', getOrder);
orderRouter.put('/:id/cancel', cancelOrder);
// Admin
orderRouter.get('/admin/all', orderAuth.authorize('admin', 'super_admin'), getAllOrders);
orderRouter.put('/:id/status', orderAuth.authorize('admin', 'super_admin'), updateOrderStatus);

module.exports = orderRouter;
