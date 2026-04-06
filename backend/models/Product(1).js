const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  public_id: { type: String, required: true },
  url: { type: String, required: true },
  alt: String,
});

// B2B pricing tier schema
const pricingTierSchema = new mongoose.Schema({
  minQuantity: { type: Number, required: true },
  maxQuantity: { type: Number },
  price: { type: Number, required: true },
  discountPercent: { type: Number, default: 0 },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    shortDescription: {
      type: String,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },
    sku: {
      type: String,
      unique: true,
      required: [true, 'SKU is required'],
      uppercase: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    brand: {
      type: String,
      required: [true, 'Brand/Manufacturer is required'],
      trim: true,
    },
    manufacturer: String,
    
    // Pricing
    mrp: { type: Number, required: [true, 'MRP is required'], min: 0 },
    price: { type: Number, required: [true, 'Selling price is required'], min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    
    // B2B pricing tiers
    b2bPricingTiers: [pricingTierSchema],
    minOrderQuantityB2B: { type: Number, default: 1 },
    
    // Stock
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    
    // Images
    images: {
      type: [imageSchema],
      validate: [arr => arr.length <= 10, 'Maximum 10 images allowed'],
    },
    
    // Medicine specific fields
    prescriptionRequired: { type: Boolean, default: false },
    saltComposition: String,
    sideEffects: String,
    howToUse: String,
    howItWorks: String,
    quickTips: [String],
    faqs: [{ question: String, answer: String }],
    
    // Physical attributes
    packSize: String,      // e.g., "10 tablets", "100ml"
    packForm: String,      // e.g., "Tablet", "Syrup", "Capsule"
    storageInstructions: String,
    expiryInfo: String,    // e.g., "2 years from manufacture"
    
    // Flags
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isB2BAvailable: { type: Boolean, default: true },
    
    // SEO
    metaTitle: String,
    metaDescription: String,
    metaKeywords: [String],
    
    // Analytics
    views: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
    
    // Ratings
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    
    // Tags
    tags: [String],
    
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ averageRating: -1 });
productSchema.index({ salesCount: -1 });
productSchema.index({ slug: 1 });
productSchema.index({ sku: 1 });

// ─── Virtuals ─────────────────────────────────────────────────────────────────
productSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'product',
});

productSchema.virtual('isInStock').get(function () {
  return this.stock > 0;
});

productSchema.virtual('savingsAmount').get(function () {
  return this.mrp - this.price;
});

// ─── Pre-save middleware ───────────────────────────────────────────────────────
productSchema.pre('save', function (next) {
  // Auto-generate slug from name
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  // Auto-calculate discount percent
  if (this.mrp && this.price) {
    this.discountPercent = Math.round(((this.mrp - this.price) / this.mrp) * 100);
  }

  next();
});

const Product = mongoose.model('Product', productSchema);
module.exports = Product;
