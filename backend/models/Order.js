const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: { type: String, required: true },
  image: String,
  price: { type: Number, required: true },
  mrp: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  sku: String,
});

const trackingEventSchema = new mongoose.Schema({
  status: { type: String, required: true },
  message: { type: String, required: true },
  location: String,
  timestamp: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      default: () => `MED${Date.now().toString(36).toUpperCase()}${uuidv4().slice(0, 4).toUpperCase()}`,
    },
    trackingId: {
      type: String,
      unique: true,
      default: () => `TRK${uuidv4().replace(/-/g, '').slice(0, 12).toUpperCase()}`,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderType: {
      type: String,
      enum: ['b2c', 'b2b'],
      default: 'b2c',
    },
    items: [orderItemSchema],
    shippingAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },

    // Pricing breakdown
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponDiscount: { type: Number, default: 0 },
    shippingCharges: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },

    // Coupon
    couponCode: String,
    couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },

    // Payment
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'cod', 'wallet', 'upi', 'netbanking'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
    },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,
    paidAt: Date,

    // Order Status
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned'],
      default: 'placed',
    },

    // Tracking timeline
    trackingEvents: [trackingEventSchema],

    // Prescription (for prescription medicines)
    prescriptionImage: String,
    prescriptionVerified: { type: Boolean, default: false },

    // Delivery
    estimatedDelivery: Date,
    deliveredAt: Date,
    cancelledAt: Date,
    cancellationReason: String,

    // Notes
    customerNotes: String,
    adminNotes: String,

    // Invoice
    invoiceUrl: String,
    invoiceNumber: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderId: 1 });
orderSchema.index({ trackingId: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ 'razorpayOrderId': 1 });

// ─── Add tracking event helper ────────────────────────────────────────────────
orderSchema.methods.addTrackingEvent = function (status, message, location = '', userId = null) {
  this.trackingEvents.push({
    status,
    message,
    location,
    updatedBy: userId,
    timestamp: new Date(),
  });
  this.status = status;
};

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
