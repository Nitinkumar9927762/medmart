// ─── routes/productRoutes.js ──────────────────────────────────────────────────
const express = require('express');
const router = express.Router();
const {
  getProducts, getProduct, createProduct, updateProduct,
  deleteProduct, deleteProductImage, getFeaturedProducts, getB2BPricing,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { uploadProductImages } = require('../config/cloudinary');

router.get('/featured', getFeaturedProducts);
router.get('/', getProducts);
router.get('/:identifier', getProduct);
router.get('/:id/b2b-pricing', protect, authorize('b2b', 'admin'), getB2BPricing);
router.post('/', protect, authorize('admin', 'super_admin'), uploadProductImages.array('images', 10), createProduct);
router.put('/:id', protect, authorize('admin', 'super_admin'), uploadProductImages.array('images', 10), updateProduct);
router.delete('/:id/images/:imageId', protect, authorize('admin', 'super_admin'), deleteProductImage);
router.delete('/:id', protect, authorize('admin', 'super_admin'), deleteProduct);

module.exports = router;
