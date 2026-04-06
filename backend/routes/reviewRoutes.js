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
