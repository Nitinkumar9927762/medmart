const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { Transaction, Review, Coupon } = require('../models/models');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Get admin dashboard analytics
 * @route   GET /api/v1/admin/analytics
 * @access  Private/Admin
 */
exports.getDashboardAnalytics = async (req, res) => {
  const { period = '30' } = req.query;
  const days = parseInt(period);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  // ── Overview counts (parallel queries) ───────────────────────────────────
  const [
    totalRevenue,
    totalOrders,
    totalUsers,
    totalProducts,
    recentRevenue,
    recentOrders,
    recentUsers,
    pendingOrders,
    lowStockProducts,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments(),
    User.countDocuments({ role: { $in: ['customer', 'b2b'] } }),
    Product.countDocuments({ isActive: true }),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: since } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments({ createdAt: { $gte: since } }),
    User.countDocuments({ createdAt: { $gte: since } }),
    Order.countDocuments({ status: 'placed' }),
    Product.countDocuments({ $expr: { $lte: ['$stock', '$lowStockThreshold'] }, isActive: true }),
  ]);

  // ── Revenue chart (last N days) ───────────────────────────────────────────
  const revenueChart = await Order.aggregate([
    { $match: { paymentStatus: 'paid', createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$totalAmount' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // ── Orders by status ──────────────────────────────────────────────────────
  const ordersByStatus = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // ── Top selling products ──────────────────────────────────────────────────
  const topProducts = await Product.find({ isActive: true })
    .select('name images salesCount price averageRating')
    .sort('-salesCount')
    .limit(5)
    .lean();

  // ── Recent orders ─────────────────────────────────────────────────────────
  const recentOrdersList = await Order.find()
    .populate('user', 'name email')
    .select('orderId totalAmount status paymentStatus createdAt')
    .sort('-createdAt')
    .limit(10)
    .lean();

  // ── New user registrations chart ──────────────────────────────────────────
  const userGrowthChart = await User.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // ── Category revenue breakdown ────────────────────────────────────────────
  const categoryRevenue = await Order.aggregate([
    { $match: { paymentStatus: 'paid' } },
    { $unwind: '$items' },
    {
      $lookup: {
        from: 'products',
        localField: 'items.product',
        foreignField: '_id',
        as: 'productInfo',
      },
    },
    { $unwind: '$productInfo' },
    {
      $lookup: {
        from: 'categories',
        localField: 'productInfo.category',
        foreignField: '_id',
        as: 'categoryInfo',
      },
    },
    { $unwind: '$categoryInfo' },
    {
      $group: {
        _id: '$categoryInfo.name',
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: 8 },
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalRevenue: totalRevenue[0]?.total || 0,
        totalOrders,
        totalUsers,
        totalProducts,
        recentRevenue: recentRevenue[0]?.total || 0,
        recentOrders,
        recentUsers,
        pendingOrders,
        lowStockProducts,
      },
      charts: {
        revenue: revenueChart,
        ordersByStatus,
        userGrowth: userGrowthChart,
        categoryRevenue,
      },
      topProducts,
      recentOrders: recentOrdersList,
    },
  });
};

/**
 * @desc    Get all users (Admin)
 * @route   GET /api/v1/admin/users
 * @access  Private/Admin
 */
exports.getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, role, search, isBlocked } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (isBlocked !== undefined) filter.isBlocked = isBlocked === 'true';
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(Number(limit)).lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
    },
  });
};

/**
 * @desc    Block / unblock user (Admin)
 * @route   PUT /api/v1/admin/users/:id/block
 * @access  Private/Admin
 */
exports.toggleUserBlock = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (['admin', 'super_admin'].includes(user.role)) {
    throw new AppError('Cannot block an admin user.', 403);
  }

  user.isBlocked = !user.isBlocked;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`,
    data: { isBlocked: user.isBlocked },
  });
};

/**
 * @desc    Approve / reject B2B user (Admin)
 * @route   PUT /api/v1/admin/users/:id/b2b-approval
 * @access  Private/Admin
 */
exports.toggleB2BApproval = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'b2b') throw new AppError('B2B user not found.', 404);

  user.b2bApproved = req.body.approved;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: `B2B account ${user.b2bApproved ? 'approved' : 'rejected'}`,
  });
};

/**
 * @desc    Get inventory report
 * @route   GET /api/v1/admin/inventory
 * @access  Private/Admin
 */
exports.getInventory = async (req, res) => {
  const { status } = req.query; // low, out, all

  let filter = {};
  if (status === 'low') filter = { $expr: { $lte: ['$stock', '$lowStockThreshold'] }, stock: { $gt: 0 } };
  if (status === 'out') filter = { stock: 0 };

  const products = await Product.find(filter)
    .select('name sku stock lowStockThreshold price brand category')
    .populate('category', 'name')
    .sort('stock')
    .lean();

  res.status(200).json({ success: true, data: products });
};
