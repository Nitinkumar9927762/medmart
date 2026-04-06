'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Tag, Edit2, Trash2, X, Copy } from 'lucide-react';
import { couponService } from '@/services/api';
import { Button, Badge, Input, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';

function CouponModal({ coupon, onClose, onSave }) {
  const isEdit = !!coupon?._id;
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    code: coupon?.code || '',
    description: coupon?.description || '',
    discountType: coupon?.discountType || 'percentage',
    discountValue: coupon?.discountValue || '',
    minOrderAmount: coupon?.minOrderAmount || 0,
    maxDiscountAmount: coupon?.maxDiscountAmount || '',
    usageLimit: coupon?.usageLimit || '',
    userUsageLimit: coupon?.userUsageLimit || 1,
    startDate: coupon?.startDate ? coupon.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
    endDate: coupon?.endDate ? coupon.endDate.slice(0, 10) : '',
    applicableFor: coupon?.applicableFor || 'all',
    isActive: coupon?.isActive ?? true,
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.code || !form.discountValue || !form.endDate) {
      toast.error('Please fill all required fields'); return;
    }
    setLoading(true);
    try {
      const payload = { ...form, usageLimit: form.usageLimit || null, maxDiscountAmount: form.maxDiscountAmount || null };
      if (isEdit) { await couponService.update(coupon._id, payload); toast.success('Coupon updated!'); }
      else { await couponService.create(payload); toast.success('Coupon created!'); }
      onSave(); onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="bg-[rgb(var(--bg))] rounded-2xl border border-[rgb(var(--border))] w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg">{isEdit ? 'Edit Coupon' : 'Create Coupon'}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Input label="Coupon Code *" value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="SAVE20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Discount Type</label>
              <select value={form.discountType} onChange={e => set('discountType', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
            </div>
            <Input label={`Discount Value (${form.discountType === 'percentage' ? '%' : '₹'}) *`}
              type="number" value={form.discountValue} onChange={e => set('discountValue', e.target.value)} />
            <Input label="Min. Order (₹)" type="number" value={form.minOrderAmount} onChange={e => set('minOrderAmount', e.target.value)} />
            {form.discountType === 'percentage' && (
              <Input label="Max Discount (₹)" type="number" value={form.maxDiscountAmount} onChange={e => set('maxDiscountAmount', e.target.value)} placeholder="No limit" />
            )}
            <Input label="Usage Limit" type="number" value={form.usageLimit} onChange={e => set('usageLimit', e.target.value)} placeholder="Unlimited" />
            <Input label="Per User Limit" type="number" value={form.userUsageLimit} onChange={e => set('userUsageLimit', e.target.value)} />
            <Input label="Start Date *" type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} />
            <Input label="End Date *" type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} />
          </div>
          <Input label="Description" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Brief description" />
          <div>
            <label className="block text-sm font-medium mb-1.5">Applicable For</label>
            <select value={form.applicableFor} onChange={e => set('applicableFor', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
              {['all', 'b2c', 'b2b', 'new_user'].map(v => (
                <option key={v} value={v}>{v.replace('_', ' ').toUpperCase()}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className="accent-primary-600 w-4 h-4" />
            <span className="text-sm font-medium">Active</span>
          </label>
        </div>
        <div className="flex gap-3 mt-5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" isLoading={loading} onClick={handleSubmit}>{isEdit ? 'Update' : 'Create'}</Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function AdminCouponsPage() {
  const router = useRouter();
  const { user } = useSelector(s => s.auth);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(undefined);

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) { router.push('/'); return; }
    loadCoupons();
  }, [user]);

  const loadCoupons = () => {
    setLoading(true);
    couponService.getAll()
      .then(({ data }) => setCoupons(data.data))
      .catch(() => toast.error('Failed to load coupons'))
      .finally(() => setLoading(false));
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this coupon?')) return;
    try { await couponService.delete(id); toast.success('Deleted'); loadCoupons(); }
    catch { toast.error('Failed'); }
  };

  const copyCoupon = (code) => { navigator.clipboard.writeText(code); toast.success(`Copied: ${code}`); };

  const isExpired = (date) => new Date(date) < new Date();
  const isUpcoming = (date) => new Date(date) > new Date();

  return (
    <div className="p-6">
      {modal !== undefined && (
        <CouponModal coupon={modal} onClose={() => setModal(undefined)} onSave={loadCoupons} />
      )}
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold">Coupons</h1><p className="text-sm text-[rgb(var(--muted))]">{coupons.length} coupons</p></div>
        <Button onClick={() => setModal(null)}><Plus size={16} /> Create Coupon</Button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      ) : coupons.length === 0 ? (
        <div className="text-center py-16 text-[rgb(var(--muted))]">
          <Tag size={36} className="mx-auto mb-3 opacity-30" />
          <p>No coupons yet. Create your first coupon!</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map(coupon => {
            const expired = isExpired(coupon.endDate);
            const upcoming = isUpcoming(coupon.startDate);
            return (
              <motion.div key={coupon._id} whileHover={{ y: -2 }}
                className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5 relative overflow-hidden">
                {/* Pattern */}
                <div className="absolute right-0 top-0 bottom-0 w-16 opacity-5">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="absolute w-8 h-8 rounded-full border-2 border-primary-600"
                      style={{ top: `${i * 20 - 10}%`, right: '-10px' }} />
                  ))}
                </div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Tag size={16} className="text-primary-600" />
                    <code className="font-black text-lg text-primary-600 tracking-wider">{coupon.code}</code>
                    <button onClick={() => copyCoupon(coupon.code)} className="text-[rgb(var(--muted))] hover:text-primary-600">
                      <Copy size={13} />
                    </button>
                  </div>
                  <Badge variant={!coupon.isActive || expired ? 'danger' : upcoming ? 'warning' : 'success'}>
                    {!coupon.isActive ? 'Inactive' : expired ? 'Expired' : upcoming ? 'Upcoming' : 'Active'}
                  </Badge>
                </div>
                <p className="text-2xl font-black mb-1">
                  {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`} OFF
                </p>
                {coupon.description && <p className="text-xs text-[rgb(var(--muted))] mb-2">{coupon.description}</p>}
                <div className="text-xs text-[rgb(var(--muted))] space-y-0.5">
                  <p>Min. order: ₹{coupon.minOrderAmount}</p>
                  <p>Used: {coupon.usedCount}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''} times</p>
                  <p>Expires: {new Date(coupon.endDate).toLocaleDateString('en-IN')}</p>
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-[rgb(var(--border))]">
                  <button onClick={() => setModal(coupon)}
                    className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-[rgb(var(--bg))] hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 border border-[rgb(var(--border))] flex items-center justify-center gap-1 transition-colors">
                    <Edit2 size={12} /> Edit
                  </button>
                  <button onClick={() => handleDelete(coupon._id)}
                    className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-[rgb(var(--bg))] hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 border border-[rgb(var(--border))] flex items-center justify-center gap-1 transition-colors">
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
