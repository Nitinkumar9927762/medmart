const Product = require('../models/Product');
const { Category } = require('../models/models');
const APIFeatures = require('../utils/apiFeatures');
const { deleteFromCloudinary } = require('../config/cloudinary');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Get all products with filters, search, sort, pagination
 * @route   GET /api/v1/products
 * @access  Public
 */
exports.getProducts = async (req, res) => {
  const {
    search, category, subcategory, brand, minPrice, maxPrice,
    minRating, prescriptionRequired, inStock, isFeatured,
    page = 1, limit = 12, sort = '-createdAt',
  } = req.query;

  const filter = { isActive: true };

  // Text search
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { brand: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
      { saltComposition: { $regex: search, $options: 'i' } },
    ];
  }

  if (category) filter.category = category;
  if (subcategory) filter.subcategory = subcategory;
  if (brand) filter.brand = { $in: brand.split(',') };
  if (prescriptionRequired !== undefined) filter.prescriptionRequired = prescriptionRequired === 'true';
  if (isFeatured === 'true') filter.isFeatured = true;
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (minRating) filter.averageRating = { $gte: Number(minRating) };

  // Sort options
  const sortMap = {
    'price_asc': 'price',
    'price_desc': '-price',
    'rating': '-averageRating',
    'newest': '-createdAt',
    'popular': '-salesCount',
    'discount': '-discountPercent',
  };
  const sortQuery = sortMap[sort] || sort;

  const skip = (Number(page) - 1) * Number(limit);
  const limitNum = Math.min(Number(limit), 100);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .select('-__v')
      .sort(sortQuery)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Get unique brands for filter sidebar
  const brands = await Product.distinct('brand', { isActive: true, ...(category && { category }) });

  res.status(200).json({
    success: true,
    data: {
      products,
      pagination: {
        total,
        page: Number(page),
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
        hasNextPage: skip + limitNum < total,
        hasPrevPage: Number(page) > 1,
      },
      filters: { brands: brands.sort() },
    },
  });
};

/**
 * @desc    Get single product by slug or id
 * @route   GET /api/v1/products/:identifier
 * @access  Public
 */
exports.getProduct = async (req, res) => {
  const { identifier } = req.params;
  const isId = identifier.match(/^[0-9a-fA-F]{24}$/);

  const product = await Product.findOne(
    isId ? { _id: identifier } : { slug: identifier },
  )
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate({
      path: 'reviews',
      match: { isApproved: true },
      populate: { path: 'user', select: 'name avatar' },
      options: { sort: { createdAt: -1 }, limit: 10 },
    });

  if (!product) throw new AppError('Product not found.', 404);

  // Increment view count (non-blocking)
  Product.findByIdAndUpdate(product._id, { $inc: { views: 1 } }).exec();

  // Related products: same category, different product
  const relatedProducts = await Product.find({
    category: product.category._id,
    _id: { $ne: product._id },
    isActive: true,
  })
    .select('name slug images price mrp discountPercent averageRating numReviews brand')
    .limit(8)
    .lean();

  res.status(200).json({
    success: true,
    data: { product, relatedProducts },
  });
};

/**
 * @desc    Create product (Admin)
 * @route   POST /api/v1/products
 * @access  Private/Admin
 */
exports.createProduct = async (req, res) => {
  const productData = { ...req.body, createdBy: req.user._id };

  // Handle uploaded images from Cloudinary (via multer middleware)
  if (req.files && req.files.length > 0) {
    productData.images = req.files.map(file => ({
      public_id: file.filename,
      url: file.path,
    }));
  }

  // Parse b2bPricingTiers if sent as string
  if (typeof productData.b2bPricingTiers === 'string') {
    productData.b2bPricingTiers = JSON.parse(productData.b2bPricingTiers);
  }
  if (typeof productData.quickTips === 'string') {
    productData.quickTips = JSON.parse(productData.quickTips);
  }
  if (typeof productData.faqs === 'string') {
    productData.faqs = JSON.parse(productData.faqs);
  }

  const product = await Product.create(productData);

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: product,
  });
};

/**
 * @desc    Update product (Admin)
 * @route   PUT /api/v1/products/:id
 * @access  Private/Admin
 */
exports.updateProduct = async (req, res) => {
  let product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const updates = { ...req.body };

  // Add new uploaded images
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map(file => ({
      public_id: file.filename,
      url: file.path,
    }));
    updates.images = [...(product.images || []), ...newImages];
  }

  product = await Product.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: product,
  });
};

/**
 * @desc    Delete product image (Admin)
 * @route   DELETE /api/v1/products/:id/images/:imageId
 * @access  Private/Admin
 */
exports.deleteProductImage = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const image = product.images.find(img => img._id.toString() === req.params.imageId);
  if (!image) throw new AppError('Image not found.', 404);

  await deleteFromCloudinary(image.public_id);
  product.images = product.images.filter(img => img._id.toString() !== req.params.imageId);
  await product.save();

  res.status(200).json({ success: true, message: 'Image deleted', data: product });
};

/**
 * @desc    Delete product (Admin)
 * @route   DELETE /api/v1/products/:id
 * @access  Private/Admin
 */
exports.deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  // Delete all images from Cloudinary
  await Promise.all(
    product.images.map(img => deleteFromCloudinary(img.public_id).catch(() => {}))
  );

  await product.deleteOne();

  res.status(200).json({ success: true, message: 'Product deleted successfully' });
};

/**
 * @desc    Get featured / bestseller products
 * @route   GET /api/v1/products/featured
 * @access  Public
 */
exports.getFeaturedProducts = async (req, res) => {
  const [featured, bestSellers, newArrivals] = await Promise.all([
    Product.find({ isFeatured: true, isActive: true })
      .select('name slug images price mrp discountPercent averageRating numReviews brand')
      .limit(8).lean(),
    Product.find({ isBestSeller: true, isActive: true })
      .select('name slug images price mrp discountPercent averageRating numReviews brand')
      .sort('-salesCount').limit(8).lean(),
    Product.find({ isNewArrival: true, isActive: true })
      .select('name slug images price mrp discountPercent averageRating numReviews brand')
      .sort('-createdAt').limit(8).lean(),
  ]);

  res.status(200).json({
    success: true,
    data: { featured, bestSellers, newArrivals },
  });
};

/**
 * @desc    Get B2B product pricing for authenticated B2B user
 * @route   GET /api/v1/products/:id/b2b-pricing
 * @access  Private/B2B
 */
exports.getB2BPricing = async (req, res) => {
  const product = await Product.findById(req.params.id).select('name b2bPricingTiers minOrderQuantityB2B price mrp');
  if (!product) throw new AppError('Product not found.', 404);

  if (!req.user.b2bApproved) {
    throw new AppError('Your B2B account is pending approval.', 403);
  }

  res.status(200).json({ success: true, data: product });
};
