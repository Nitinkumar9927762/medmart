const Order = require('../models/Order');
const Product = require('../models/Product');
const { Cart, Coupon, Transaction } = require('../models/models');
const User = require('../models/User');
const { sendEmail, emailTemplates } = require('../utils/email');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Create new order
 * @route   POST /api/v1/orders
 * @access  Private
 */
exports.createOrder = async (req, res) => {
  const { shippingAddress, paymentMethod, couponCode, customerNotes } = req.body;
  const userId = req.user._id;

  // Fetch cart
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  // Validate stock and build order items
  const orderItems = [];
  let subtotal = 0;

  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      throw new AppError(`Product "${item.name}" is no longer available.`, 400);
    }
    if (product.stock < item.quantity) {
      throw new AppError(`Insufficient stock for "${product.name}". Available: ${product.stock}`, 400);
    }

    // B2B: check minimum order quantity
    if (req.user.role === 'b2b' && item.quantity < product.minOrderQuantityB2B) {
      throw new AppError(
        `Minimum order quantity for "${product.name}" is ${product.minOrderQuantityB2B}.`,
        400
      );
    }

    // Calculate price (B2B tier pricing if applicable)
    let unitPrice = product.price;
    if (req.user.role === 'b2b' && product.b2bPricingTiers?.length > 0) {
      const tier = product.b2bPricingTiers
        .filter(t => item.quantity >= t.minQuantity)
        .sort((a, b) => b.minQuantity - a.minQuantity)[0];
      if (tier) unitPrice = tier.price;
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images?.[0]?.url || '',
      price: unitPrice,
      mrp: product.mrp,
      quantity: item.quantity,
      sku: product.sku,
    });

    subtotal += unitPrice * item.quantity;
  }

  // Apply coupon
  let couponDiscount = 0;
  let couponId = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
    if (coupon) {
      const validity = coupon.isValid(subtotal, req.user.role, userId);
      if (validity.valid) {
        couponDiscount = coupon.calculateDiscount(subtotal);
        couponId = coupon._id;
      }
    }
  }

  // Calculate shipping (free above ₹499)
  const shippingCharges = subtotal - couponDiscount >= 499 ? 0 : 49;

  // Calculate GST (18% on medicines — simplified)
  const taxAmount = Math.round((subtotal - couponDiscount) * 0.05); // 5% GST on pharma

  const totalAmount = subtotal - couponDiscount + shippingCharges + taxAmount;

  // Estimated delivery: 3-5 working days
  const estimatedDelivery = new Date();
  estimatedDelivery.setDate(estimatedDelivery.getDate() + 5);

  // Create order
  const order = await Order.create({
    user: userId,
    orderType: req.user.role === 'b2b' ? 'b2b' : 'b2c',
    items: orderItems,
    shippingAddress,
    subtotal,
    couponDiscount,
    couponCode: couponCode?.toUpperCase(),
    couponId,
    shippingCharges,
    taxAmount,
    totalAmount,
    paymentMethod,
    estimatedDelivery,
    customerNotes,
    trackingEvents: [{
      status: 'placed',
      message: 'Your order has been placed successfully.',
      timestamp: new Date(),
    }],
  });

  // Deduct stock (non-blocking)
  await Promise.all(
    orderItems.map(item =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, salesCount: item.quantity },
      })
    )
  );

  // Mark coupon as used
  if (couponId) {
    await Coupon.findByIdAndUpdate(couponId, {
      $inc: { usedCount: 1 },
      $push: { usedBy: userId },
    });
  }

  // Update user stats
  await User.findByIdAndUpdate(userId, { $inc: { totalOrders: 1 } });

  // Clear cart
  await Cart.findOneAndUpdate({ user: userId }, { items: [], couponCode: null, couponDiscount: 0 });

  // Send confirmation email
  try {
    const template = emailTemplates.orderConfirmation(order, req.user);
    await sendEmail({ to: req.user.email, ...template });
  } catch (e) {
    console.error('Order email failed:', e.message);
  }

  const populatedOrder = await Order.findById(order._id).populate('items.product', 'name images');

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: populatedOrder,
  });
};

/**
 * @desc    Get user's orders
 * @route   GET /api/v1/orders/my-orders
 * @access  Private
 */
exports.getMyOrders = async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  const filter = { user: req.user._id };
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit))
      .select('-__v')
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
    },
  });
};

/**
 * @desc    Get single order by ID or orderId
 * @route   GET /api/v1/orders/:id
 * @access  Private
 */
exports.getOrder = async (req, res) => {
  const { id } = req.params;
  const isMongoId = id.match(/^[0-9a-fA-F]{24}$/);

  const order = await Order.findOne(
    isMongoId ? { _id: id, user: req.user._id } : { orderId: id, user: req.user._id }
  ).populate('items.product', 'name images slug');

  if (!order) throw new AppError('Order not found.', 404);

  res.status(200).json({ success: true, data: order });
};

/**
 * @desc    Track order by tracking ID (public)
 * @route   GET /api/v1/orders/track/:trackingId
 * @access  Public
 */
exports.trackOrder = async (req, res) => {
  const order = await Order.findOne({ trackingId: req.params.trackingId })
    .select('orderId trackingId status trackingEvents estimatedDelivery shippingAddress items createdAt');

  if (!order) throw new AppError('Order not found with this tracking ID.', 404);

  res.status(200).json({ success: true, data: order });
};

/**
 * @desc    Cancel order
 * @route   PUT /api/v1/orders/:id/cancel
 * @access  Private
 */
exports.cancelOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

  if (!order) throw new AppError('Order not found.', 404);

  const cancellableStatuses = ['placed', 'confirmed'];
  if (!cancellableStatuses.includes(order.status)) {
    throw new AppError(`Cannot cancel order in '${order.status}' status.`, 400);
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date();
  order.cancellationReason = req.body.reason || 'Cancelled by customer';
  order.trackingEvents.push({
    status: 'cancelled',
    message: `Order cancelled: ${order.cancellationReason}`,
    timestamp: new Date(),
  });

  await order.save();

  // Restore stock
  await Promise.all(
    order.items.map(item =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
    )
  );

  res.status(200).json({ success: true, message: 'Order cancelled successfully', data: order });
};

// ─── ADMIN ORDER MANAGEMENT ───────────────────────────────────────────────────

/**
 * @desc    Get all orders (Admin)
 * @route   GET /api/v1/orders/admin/all
 * @access  Private/Admin
 */
exports.getAllOrders = async (req, res) => {
  const { page = 1, limit = 20, status, paymentStatus, search, from, to } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (search) {
    filter.$or = [
      { orderId: { $regex: search, $options: 'i' } },
      { trackingId: { $regex: search, $options: 'i' } },
    ];
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
    },
  });
};

/**
 * @desc    Update order status (Admin)
 * @route   PUT /api/v1/orders/:id/status
 * @access  Private/Admin
 */
exports.updateOrderStatus = async (req, res) => {
  const { status, message, location } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) throw new AppError('Order not found.', 404);

  const validTransitions = {
    placed: ['confirmed', 'cancelled'],
    confirmed: ['packed', 'cancelled'],
    packed: ['shipped'],
    shipped: ['out_for_delivery'],
    out_for_delivery: ['delivered'],
    delivered: ['return_requested'],
    return_requested: ['returned'],
  };

  if (!validTransitions[order.status]?.includes(status)) {
    throw new AppError(`Cannot transition from '${order.status}' to '${status}'.`, 400);
  }

  const statusMessages = {
    confirmed: 'Your order has been confirmed.',
    packed: 'Your order has been packed and is ready for dispatch.',
    shipped: 'Your order has been shipped.',
    out_for_delivery: 'Your order is out for delivery.',
    delivered: 'Your order has been delivered.',
    cancelled: 'Your order has been cancelled.',
  };

  order.addTrackingEvent(
    status,
    message || statusMessages[status] || `Order status updated to ${status}`,
    location || '',
    req.user._id
  );

  if (status === 'delivered') {
    order.deliveredAt = new Date();
    order.paymentStatus = 'paid';
    // Update user stats
    await User.findByIdAndUpdate(order.user, {
      $inc: { totalSpent: order.totalAmount },
    });
  }

  await order.save();

  res.status(200).json({
    success: true,
    message: `Order status updated to '${status}'`,
    data: order,
  });
};
