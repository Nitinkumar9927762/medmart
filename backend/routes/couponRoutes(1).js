// ─── routes/couponRoutes.js ───────────────────────────────────────────────────
const couponExpress = require('express');
const couponRouter = couponExpress.Router();
const { Coupon } = require('../models/models');
const couponAuth = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

couponRouter.post('/validate', couponAuth.protect, async (req, res) => {
  const { code, cartTotal } = req.body;
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) throw new AppError('Invalid coupon code.', 404);

  const validity = coupon.isValid(cartTotal, req.user.role, req.user._id);
  if (!validity.valid) throw new AppError(validity.message, 400);

  const discount = coupon.calculateDiscount(cartTotal);
  res.json({ success: true, data: { discount, description: coupon.description, code: coupon.code } });
});

couponRouter.use(couponAuth.protect, couponAuth.authorize('admin', 'super_admin'));
couponRouter.get('/', async (req, res) => {
  const coupons = await Coupon.find().sort('-createdAt').lean();
  res.json({ success: true, data: coupons });
});
couponRouter.post('/', async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, data: coupon });
});
couponRouter.put('/:id', async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, data: coupon });
});
couponRouter.delete('/:id', async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Coupon deleted' });
});

module.exports = couponRouter;
