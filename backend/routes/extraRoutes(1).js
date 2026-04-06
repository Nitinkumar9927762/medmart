// ─── routes/categoryRoutes.js ─────────────────────────────────────────────────
const express = require('express');
const router = express.Router();
const { Category } = require('../models/models');
const { protect, authorize } = require('../middleware/auth');

router.get('/', async (req, res) => {
  const categories = await Category.find({ isActive: true, parent: null })
    .populate({ path: 'subcategories', match: { isActive: true } })
    .sort('sortOrder name')
    .lean();
  res.json({ success: true, data: categories });
});

router.get('/all', async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort('sortOrder name').lean();
  res.json({ success: true, data: categories });
});

router.post('/', protect, authorize('admin', 'super_admin'), async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, data: category });
});

router.put('/:id', protect, authorize('admin', 'super_admin'), async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  res.json({ success: true, data: category });
});

router.delete('/:id', protect, authorize('admin', 'super_admin'), async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
});

module.exports = router;

// ─── routes/reviewRoutes.js ───────────────────────────────────────────────────
const reviewExpress = require('express');
const reviewRouter = reviewExpress.Router();
const { Review } = require('../models/models');
const Product = require('../models/Product');
const reviewAuth = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// Get reviews for a product
reviewRouter.get('/product/:productId', async (req, res) => {
  const { page = 1, limit = 10, sort = '-createdAt' } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [reviews, total] = await Promise.all([
    Review.find({ product: req.params.productId, isApproved: true })
      .populate('user', 'name avatar')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Review.countDocuments({ product: req.params.productId, isApproved: true }),
  ]);

  // Rating distribution
  const ratingDist = await Review.aggregate([
    { $match: { product: require('mongoose').Types.ObjectId(req.params.productId), isApproved: true } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
    { $sort: { _id: -1 } },
  ]);

  res.json({
    success: true,
    data: { reviews, total, ratingDist, pages: Math.ceil(total / Number(limit)) },
  });
});

// Create review (authenticated)
reviewRouter.post('/', reviewAuth.protect, async (req, res) => {
  const { product, rating, title, comment } = req.body;

  const existingReview = await Review.findOne({ product, user: req.user._id });
  if (existingReview) throw new AppError('You have already reviewed this product.', 400);

  const review = await Review.create({
    product, user: req.user._id, rating, title, comment,
  });

  await review.populate('user', 'name avatar');
  res.status(201).json({ success: true, message: 'Review submitted', data: review });
});

// Update own review
reviewRouter.put('/:id', reviewAuth.protect, async (req, res) => {
  const review = await Review.findOne({ _id: req.params.id, user: req.user._id });
  if (!review) throw new AppError('Review not found.', 404);

  Object.assign(review, req.body);
  await review.save();
  res.json({ success: true, data: review });
});

// Delete own review (or admin)
reviewRouter.delete('/:id', reviewAuth.protect, async (req, res) => {
  const filter = req.user.role === 'admin'
    ? { _id: req.params.id }
    : { _id: req.params.id, user: req.user._id };

  const review = await Review.findOneAndDelete(filter);
  if (!review) throw new AppError('Review not found.', 404);

  res.json({ success: true, message: 'Review deleted' });
});

module.exports = reviewRouter;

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

// ─── routes/wishlistRoutes.js ─────────────────────────────────────────────────
const wishlistExpress = require('express');
const wishlistRouter = wishlistExpress.Router();
const { Wishlist } = require('../models/models');
const wishlistAuth = require('../middleware/auth');

wishlistRouter.use(wishlistAuth.protect);

wishlistRouter.get('/', async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id })
    .populate('products', 'name slug images price mrp discountPercent averageRating brand stock');
  res.json({ success: true, data: wishlist?.products || [] });
});

wishlistRouter.post('/toggle/:productId', async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user._id, products: [] });

  const exists = wishlist.products.includes(req.params.productId);
  if (exists) {
    wishlist.products.pull(req.params.productId);
  } else {
    wishlist.products.push(req.params.productId);
  }
  await wishlist.save();

  res.json({
    success: true,
    message: exists ? 'Removed from wishlist' : 'Added to wishlist',
    inWishlist: !exists,
  });
});

module.exports = wishlistRouter;

// ─── routes/userRoutes.js ─────────────────────────────────────────────────────
const userExpress = require('express');
const userRouter = userExpress.Router();
const User = require('../models/User');
const userAuth = require('../middleware/auth');
const { uploadAvatar } = require('../config/cloudinary');
const { AppError } = require('../middleware/errorHandler');

userRouter.use(userAuth.protect);

userRouter.put('/profile', async (req, res) => {
  const allowedFields = ['name', 'phone'];
  const updates = {};
  allowedFields.forEach(f => { if (req.body[f]) updates[f] = req.body[f]; });

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.json({ success: true, data: user });
});

userRouter.post('/avatar', uploadAvatar.single('avatar'), async (req, res) => {
  if (!req.file) throw new AppError('Please upload an image.', 400);
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: { public_id: req.file.filename, url: req.file.path } },
    { new: true }
  );
  res.json({ success: true, data: user });
});

userRouter.post('/address', async (req, res) => {
  const user = await User.findById(req.user._id);
  if (req.body.isDefault) {
    user.addresses.forEach(a => { a.isDefault = false; });
  }
  user.addresses.push(req.body);
  await user.save();
  res.status(201).json({ success: true, data: user.addresses });
});

userRouter.put('/address/:addressId', async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) throw new AppError('Address not found.', 404);
  if (req.body.isDefault) user.addresses.forEach(a => { a.isDefault = false; });
  Object.assign(address, req.body);
  await user.save();
  res.json({ success: true, data: user.addresses });
});

userRouter.delete('/address/:addressId', async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses.pull(req.params.addressId);
  await user.save();
  res.json({ success: true, message: 'Address deleted' });
});

module.exports = userRouter;
