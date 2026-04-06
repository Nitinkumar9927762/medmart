const { Cart, Coupon } = require('../models/models');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.product', 'name images price mrp stock isActive');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

/**
 * @desc    Get cart
 * @route   GET /api/v1/cart
 * @access  Private
 */
exports.getCart = async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.status(200).json({ success: true, data: cart });
};

/**
 * @desc    Add item to cart
 * @route   POST /api/v1/cart/add
 * @access  Private
 */
exports.addToCart = async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) throw new AppError('Product not found.', 404);
  if (product.stock < quantity) throw new AppError(`Only ${product.stock} units available.`, 400);

  const cart = await getOrCreateCart(req.user._id);

  const existingIndex = cart.items.findIndex(
    item => item.product._id.toString() === productId
  );

  if (existingIndex >= 0) {
    const newQty = cart.items[existingIndex].quantity + Number(quantity);
    if (newQty > product.stock) throw new AppError(`Only ${product.stock} units in stock.`, 400);
    cart.items[existingIndex].quantity = newQty;
  } else {
    cart.items.push({
      product: productId,
      quantity: Number(quantity),
      price: product.price,
      mrp: product.mrp,
      name: product.name,
      image: product.images?.[0]?.url || '',
    });
  }

  await cart.save();
  await cart.populate('items.product', 'name images price mrp stock');

  res.status(200).json({ success: true, message: 'Item added to cart', data: cart });
};

/**
 * @desc    Update item quantity
 * @route   PUT /api/v1/cart/update
 * @access  Private
 */
exports.updateCartItem = async (req, res) => {
  const { productId, quantity } = req.body;
  if (quantity < 1) throw new AppError('Quantity must be at least 1.', 400);

  const product = await Product.findById(productId).select('stock');
  if (!product) throw new AppError('Product not found.', 404);
  if (product.stock < quantity) throw new AppError(`Only ${product.stock} units available.`, 400);

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  const item = cart.items.find(i => i.product.toString() === productId);
  if (!item) throw new AppError('Item not in cart.', 404);

  item.quantity = Number(quantity);
  await cart.save();

  res.status(200).json({ success: true, message: 'Cart updated', data: cart });
};

/**
 * @desc    Remove item from cart
 * @route   DELETE /api/v1/cart/remove/:productId
 * @access  Private
 */
exports.removeFromCart = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
  await cart.save();

  res.status(200).json({ success: true, message: 'Item removed', data: cart });
};

/**
 * @desc    Clear entire cart
 * @route   DELETE /api/v1/cart/clear
 * @access  Private
 */
exports.clearCart = async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [], couponCode: null, couponDiscount: 0 }
  );
  res.status(200).json({ success: true, message: 'Cart cleared' });
};

/**
 * @desc    Apply coupon to cart
 * @route   POST /api/v1/cart/coupon
 * @access  Private
 */
exports.applyCoupon = async (req, res) => {
  const { code } = req.body;
  const cart = await getOrCreateCart(req.user._id);

  if (cart.items.length === 0) throw new AppError('Cart is empty.', 400);

  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) throw new AppError('Invalid coupon code.', 404);

  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const validity = coupon.isValid(subtotal, req.user.role, req.user._id);
  if (!validity.valid) throw new AppError(validity.message, 400);

  const discount = coupon.calculateDiscount(subtotal);
  cart.couponCode = coupon.code;
  cart.couponDiscount = discount;
  await cart.save();

  res.status(200).json({
    success: true,
    message: `Coupon applied! You save ₹${discount.toFixed(2)}`,
    data: { couponCode: coupon.code, discount, description: coupon.description },
  });
};

/**
 * @desc    Remove coupon from cart
 * @route   DELETE /api/v1/cart/coupon
 * @access  Private
 */
exports.removeCoupon = async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { couponCode: null, couponDiscount: 0 }
  );
  res.status(200).json({ success: true, message: 'Coupon removed' });
};
