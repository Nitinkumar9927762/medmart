// ─── routes/productRoutes.js ──────────────────────────────────────────────────
const express = require('express');
const router = express.Router();
const {
  getProducts, getProduct, createProduct, updateProduct,
  deleteProduct, deleteProductImage, getFeaturedProducts, getB2BPricing,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { uploadProductImages } = require('../config/cloudinary');

router.get('/featured', getFeaturedProducts);
router.get('/', getProducts);
router.get('/:identifier', getProduct);
router.get('/:id/b2b-pricing', protect, authorize('b2b', 'admin'), getB2BPricing);
router.post('/', protect, authorize('admin', 'super_admin'), uploadProductImages.array('images', 10), createProduct);
router.put('/:id', protect, authorize('admin', 'super_admin'), uploadProductImages.array('images', 10), updateProduct);
router.delete('/:id/images/:imageId', protect, authorize('admin', 'super_admin'), deleteProductImage);
router.delete('/:id', protect, authorize('admin', 'super_admin'), deleteProduct);

module.exports = router;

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

// ─── routes/cartRoutes.js ─────────────────────────────────────────────────────
const cartExpress = require('express');
const cartRouter = cartExpress.Router();
const {
  getCart, addToCart, updateCartItem, removeFromCart, clearCart, applyCoupon, removeCoupon,
} = require('../controllers/cartController');
const cartAuth = require('../middleware/auth');

cartRouter.use(cartAuth.protect);
cartRouter.get('/', getCart);
cartRouter.post('/add', addToCart);
cartRouter.put('/update', updateCartItem);
cartRouter.delete('/remove/:productId', removeFromCart);
cartRouter.delete('/clear', clearCart);
cartRouter.post('/coupon', applyCoupon);
cartRouter.delete('/coupon', removeCoupon);

module.exports = cartRouter;

// ─── routes/adminRoutes.js ────────────────────────────────────────────────────
const adminExpress = require('express');
const adminRouter = adminExpress.Router();
const {
  getDashboardAnalytics, getAllUsers, toggleUserBlock, toggleB2BApproval, getInventory,
} = require('../controllers/adminController');
const adminAuth = require('../middleware/auth');

adminRouter.use(adminAuth.protect, adminAuth.authorize('admin', 'super_admin'));
adminRouter.get('/analytics', getDashboardAnalytics);
adminRouter.get('/users', getAllUsers);
adminRouter.put('/users/:id/block', toggleUserBlock);
adminRouter.put('/users/:id/b2b-approval', toggleB2BApproval);
adminRouter.get('/inventory', getInventory);

module.exports = adminRouter;
