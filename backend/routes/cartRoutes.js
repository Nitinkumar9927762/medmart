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
