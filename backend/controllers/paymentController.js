const crypto = require('crypto');
const razorpay = require('../config/razorpay');
const Order = require('../models/Order');
const { Transaction } = require('../models/models');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Create Razorpay order
 * @route   POST /api/v1/payment/create-order
 * @access  Private
 */
exports.createRazorpayOrder = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.paymentStatus === 'paid') {
    throw new AppError('This order has already been paid.', 400);
  }

  // Create Razorpay order
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(order.totalAmount * 100), // Razorpay requires amount in paise
    currency: 'INR',
    receipt: order.orderId,
    notes: {
      orderId: order._id.toString(),
      userId: req.user._id.toString(),
      userEmail: req.user.email,
    },
  });

  // Save Razorpay order ID to our order
  order.razorpayOrderId = razorpayOrder.id;
  await order.save();

  // Create transaction record
  await Transaction.create({
    order: order._id,
    user: req.user._id,
    razorpayOrderId: razorpayOrder.id,
    amount: order.totalAmount,
    status: 'created',
  });

  res.status(200).json({
    success: true,
    data: {
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID,
      // Pre-fill customer info
      prefill: {
        name: req.user.name,
        email: req.user.email,
        contact: req.user.phone || '',
      },
      notes: razorpayOrder.notes,
    },
  });
};

/**
 * @desc    Verify payment signature and confirm order
 * @route   POST /api/v1/payment/verify
 * @access  Private
 */
exports.verifyPayment = async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    orderId,
  } = req.body;

  // ── Signature Verification ────────────────────────────────────────────────
  const body = razorpay_order_id + '|' + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    // Mark transaction as failed
    await Transaction.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { status: 'failed', errorDescription: 'Signature mismatch' }
    );
    throw new AppError('Payment verification failed. Invalid signature.', 400);
  }

  // ── Fetch payment details from Razorpay ───────────────────────────────────
  const payment = await razorpay.payments.fetch(razorpay_payment_id);

  // ── Update Order ──────────────────────────────────────────────────────────
  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
  if (!order) throw new AppError('Order not found.', 404);

  order.paymentStatus = 'paid';
  order.razorpayPaymentId = razorpay_payment_id;
  order.razorpaySignature = razorpay_signature;
  order.paidAt = new Date();
  order.status = 'confirmed';
  order.trackingEvents.push({
    status: 'confirmed',
    message: 'Payment received. Order confirmed.',
    timestamp: new Date(),
  });

  await order.save();

  // ── Update Transaction ────────────────────────────────────────────────────
  await Transaction.findOneAndUpdate(
    { razorpayOrderId: razorpay_order_id },
    {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      status: 'captured',
      method: payment.method,
      bank: payment.bank,
      wallet: payment.wallet,
      vpa: payment.vpa,
    }
  );

  // Update user total spent
  await User.findByIdAndUpdate(order.user, {
    $inc: { totalSpent: order.totalAmount },
  });

  res.status(200).json({
    success: true,
    message: 'Payment verified successfully',
    data: {
      orderId: order.orderId,
      trackingId: order.trackingId,
      paymentId: razorpay_payment_id,
      amount: order.totalAmount,
    },
  });
};

/**
 * @desc    Handle Razorpay webhooks
 * @route   POST /api/v1/payment/webhook
 * @access  Public (Razorpay servers)
 */
exports.razorpayWebhook = async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (webhookSecret) {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);
    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (signature !== expectedSig) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }
  }

  const { event, payload } = req.body;

  try {
    switch (event) {
      case 'payment.captured': {
        const paymentEntity = payload.payment.entity;
        await Transaction.findOneAndUpdate(
          { razorpayOrderId: paymentEntity.order_id },
          { status: 'captured', razorpayPaymentId: paymentEntity.id }
        );
        break;
      }

      case 'payment.failed': {
        const paymentEntity = payload.payment.entity;
        await Transaction.findOneAndUpdate(
          { razorpayOrderId: paymentEntity.order_id },
          {
            status: 'failed',
            errorCode: paymentEntity.error_code,
            errorDescription: paymentEntity.error_description,
          }
        );

        // Mark order payment as failed
        await Order.findOneAndUpdate(
          { razorpayOrderId: paymentEntity.order_id },
          { paymentStatus: 'failed' }
        );
        break;
      }

      case 'refund.processed': {
        const refundEntity = payload.refund.entity;
        await Transaction.findOneAndUpdate(
          { razorpayPaymentId: refundEntity.payment_id },
          { status: 'refunded' }
        );
        break;
      }
    }
  } catch (err) {
    console.error('Webhook processing error:', err);
  }

  // Always return 200 to Razorpay
  res.status(200).json({ success: true });
};

/**
 * @desc    Initiate refund for cancelled/returned order
 * @route   POST /api/v1/payment/refund/:orderId
 * @access  Private/Admin
 */
exports.initiateRefund = async (req, res) => {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw new AppError('Order not found.', 404);

  if (!order.razorpayPaymentId) {
    throw new AppError('No payment found for this order.', 400);
  }

  if (order.paymentStatus === 'refunded') {
    throw new AppError('Refund already processed.', 400);
  }

  const refund = await razorpay.payments.refund(order.razorpayPaymentId, {
    amount: Math.round(order.totalAmount * 100), // Full refund
    notes: { reason: req.body.reason || 'Order cancelled/returned' },
  });

  order.paymentStatus = 'refunded';
  await order.save();

  await Transaction.findOneAndUpdate(
    { razorpayPaymentId: order.razorpayPaymentId },
    { status: 'refunded' }
  );

  res.status(200).json({
    success: true,
    message: 'Refund initiated successfully',
    data: { refundId: refund.id, amount: order.totalAmount },
  });
};
