'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Edit2, Trash2, Eye, EyeOff, Package,
  Upload, X, ChevronLeft, ChevronRight, AlertTriangle, Filter
} from 'lucide-react';
import { productService, categoryService } from '@/services/api';
import { Button, Badge, Input, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';

function ProductFormModal({ product, categories, onClose, onSave }) {
  const isEdit = !!product?._id;
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    description: product?.description || '',
    shortDescription: product?.shortDescription || '',
    brand: product?.brand || '',
    category: product?.category?._id || product?.category || '',
    mrp: product?.mrp || '',
    price: product?.price || '',
    stock: product?.stock || '',
    lowStockThreshold: product?.lowStockThreshold || 10,
    packSize: product?.packSize || '',
    packForm: product?.packForm || '',
    prescriptionRequired: product?.prescriptionRequired || false,
    isFeatured: product?.isFeatured || false,
    isActive: product?.isActive ?? true,
    isBestSeller: product?.isBestSeller || false,
    isNewArrival: product?.isNewArrival || false,
    metaTitle: product?.metaTitle || '',
    metaDescription: product?.metaDescription || '',
    tags: product?.tags?.join(', ') || '',
  });
  const [images, setImages] = useState([]);
  const [dragOver, setDragOver] = useState(false);

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleImageDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files || e.target.files).filter(f => f.type.startsWith('image/'));
    setImages(prev => [...prev, ...files].slice(0, 10));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.price || !form.mrp || !form.category) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'tags') {
          formData.append(k, JSON.stringify(v.split(',').map(t => t.trim()).filter(Boolean)));
        } else {
          formData.append(k, v);
        }
      });
      images.forEach(img => formData.append('images', img));

      if (isEdit) {
        await productService.update(product._id, formData);
        toast.success('Product updated!');
      } else {
        await productService.create(formData);
        toast.success('Product created!');
      }
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[rgb(var(--bg))] rounded-2xl border border-[rgb(var(--border))] w-full max-w-2xl my-8 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[rgb(var(--border))]">
          <h2 className="font-bold text-lg">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--card))] flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Input label="Product Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g., Dolo 650mg Tablet" />
            </div>
            <Input label="SKU *" value={form.sku} onChange={e => set('sku', e.target.value)} placeholder="e.g., MED-001" />
            <Input label="Brand *" value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="e.g., Cipla" />
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1.5">Category *</label>
              <select
                value={form.category}
                onChange={e => set('category', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select category</option>
                {categories.map(cat => (
                  <option key={cat._id} value={cat._id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1.5">Description *</label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Product description..."
            />
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-3 gap-4">
            <Input label="MRP (₹) *" type="number" value={form.mrp} onChange={e => set('mrp', e.target.value)} />
            <Input label="Selling Price (₹) *" type="number" value={form.price} onChange={e => set('price', e.target.value)} />
            <Input label="Stock *" type="number" value={form.stock} onChange={e => set('stock', e.target.value)} />
          </div>

          {/* Pack details */}
          <div className="grid grid-cols-2 gap-4">
            <Input label="Pack Size" value={form.packSize} onChange={e => set('packSize', e.target.value)} placeholder="e.g., 10 Tablets" />
            <Input label="Pack Form" value={form.packForm} onChange={e => set('packForm', e.target.value)} placeholder="e.g., Strip" />
          </div>

          {/* Image upload */}
          <div>
            <label className="block text-sm font-medium mb-1.5">Product Images (max 10)</label>
            <div
              onDrop={handleImageDrop}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => document.getElementById('img-input').click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                dragOver ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-[rgb(var(--border))] hover:border-primary-400'
              }`}
            >
              <Upload size={24} className="mx-auto mb-2 text-[rgb(var(--muted))]" />
              <p className="text-sm text-[rgb(var(--muted))]">Drag & drop or click to upload images</p>
              <input id="img-input" type="file" multiple accept="image/*" className="hidden" onChange={handleImageDrop} />
            </div>
            {images.length > 0 && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {images.map((img, i) => (
                  <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[rgb(var(--border))]">
                    <img src={URL.createObjectURL(img)} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setImages(p => p.filter((_, j) => j !== i))}
                      className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-white"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Flags */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { key: 'isActive', label: 'Active' },
              { key: 'isFeatured', label: 'Featured' },
              { key: 'isBestSeller', label: 'Best Seller' },
              { key: 'prescriptionRequired', label: 'Rx Required' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={e => set(key, e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 accent-primary-600"
                />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>

          {/* Tags */}
          <Input
            label="Tags (comma separated)"
            value={form.tags}
            onChange={e => set('tags', e.target.value)}
            placeholder="e.g., fever, pain, headache"
          />
        </div>

        <div className="flex gap-3 p-5 border-t border-[rgb(var(--border))]">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" isLoading={loading} onClick={handleSubmit}>
            {isEdit ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function AdminProductsPage() {
  const router = useRouter();
  const { user } = useSelector(s => s.auth);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [modalProduct, setModalProduct] = useState(undefined); // undefined = closed, null = new
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      router.push('/'); return;
    }
    categoryService.getAllFlat().then(({ data }) => setCategories(data.data));
  }, [user]);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15, search: search || undefined };
    if (filterStatus !== 'all') params.isActive = filterStatus === 'active';

    productService.getAdminList(params)
      .then(({ data }) => {
        setProducts(data.data.products);
        setPagination(data.data.pagination);
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  }, [page, search, filterStatus]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await productService.delete(id);
      toast.success('Product deleted');
      fetchProducts();
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeleting(null);
    }
  };

  const STATUS_BADGE = {
    true: { variant: 'success', label: 'Active' },
    false: { variant: 'danger', label: 'Inactive' },
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-sm text-[rgb(var(--muted))]">{pagination?.total || 0} products total</p>
        </div>
        <Button onClick={() => setModalProduct(null)}>
          <Plus size={16} /> Add Product
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex-1 min-w-48 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]" />
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => { setFilterStatus(e.target.value); setPage(1); }}
          className="px-4 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button onClick={fetchProducts} className="px-3 py-2 rounded-xl border border-[rgb(var(--border))] hover:bg-[rgb(var(--card))] transition-colors">
          <Filter size={15} />
        </button>
      </div>

      {/* Table */}
      <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]">
                {['Product', 'SKU', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-[rgb(var(--muted))] uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="border-b border-[rgb(var(--border))]">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[rgb(var(--muted))]">
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    No products found
                  </td>
                </tr>
              ) : (
                products.map(product => (
                  <tr key={product._id} className="border-b border-[rgb(var(--border))] hover:bg-[rgb(var(--bg))] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] overflow-hidden flex-shrink-0">
                          {product.images?.[0] && (
                            <img src={product.images[0].url} alt="" className="w-full h-full object-contain p-0.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate max-w-[160px]">{product.name}</p>
                          <p className="text-xs text-[rgb(var(--muted))]">{product.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[rgb(var(--muted))]">{product.sku}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{product.category?.name}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-semibold">₹{product.price}</p>
                        <p className="text-xs text-[rgb(var(--muted))] line-through">₹{product.mrp}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${product.stock <= 10 ? 'text-amber-500' : product.stock === 0 ? 'text-red-500' : 'text-[rgb(var(--fg))]'}`}>
                        {product.stock}
                      </span>
                      {product.stock <= 10 && product.stock > 0 && (
                        <span className="ml-1"><AlertTriangle size={12} className="text-amber-500 inline" /></span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_BADGE[product.isActive]?.variant}>
                        {STATUS_BADGE[product.isActive]?.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setModalProduct(product)}
                          className="w-8 h-8 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-500 flex items-center justify-center transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(product._id)}
                          disabled={deleting === product._id}
                          className="w-8 h-8 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 flex items-center justify-center transition-colors"
                        >
                          {deleting === product._id
                            ? <span className="animate-spin w-3 h-3 border border-red-500 border-t-transparent rounded-full" />
                            : <Trash2 size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[rgb(var(--border))]">
            <p className="text-xs text-[rgb(var(--muted))]">
              Showing {(page - 1) * 15 + 1}–{Math.min(page * 15, pagination.total)} of {pagination.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="w-8 h-8 rounded-lg border border-[rgb(var(--border))] flex items-center justify-center disabled:opacity-40 hover:bg-[rgb(var(--bg))] transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-sm font-medium">{page} / {pagination.pages}</span>
              <button
                disabled={page === pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="w-8 h-8 rounded-lg border border-[rgb(var(--border))] flex items-center justify-center disabled:opacity-40 hover:bg-[rgb(var(--bg))] transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalProduct !== undefined && (
        <ProductFormModal
          product={modalProduct}
          categories={categories}
          onClose={() => setModalProduct(undefined)}
          onSave={fetchProducts}
        />
      )}
    </div>
  );
}
