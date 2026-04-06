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
