'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, Eye, CheckCircle2, Truck, Package, XCircle, RefreshCw } from 'lucide-react';
import { orderService } from '@/services/api';
import { Badge, Button, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: 'confirmed', label: 'Confirm', icon: CheckCircle2, color: 'text-blue-600' },
  { value: 'packed', label: 'Mark Packed', icon: Package, color: 'text-purple-600' },
  { value: 'shipped', label: 'Ship', icon: Truck, color: 'text-indigo-600' },
  { value: 'out_for_delivery', label: 'Out for Delivery', icon: Truck, color: 'text-amber-600' },
  { value: 'delivered', label: 'Delivered', icon: CheckCircle2, color: 'text-green-600' },
  { value: 'cancelled', label: 'Cancel', icon: XCircle, color: 'text-red-600' },
];

const STATUS_BADGE = {
  placed: 'warning', confirmed: 'primary', packed: 'primary',
  shipped: 'primary', out_for_delivery: 'warning',
  delivered: 'success', cancelled: 'danger',
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [updating, setUpdating] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [location, setLocation] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 15, sort: '-createdAt' };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const { data } = await orderService.getAll(params);
      setOrders(data.data.orders || []);
      setPagination(data.data.pagination);
    } catch (e) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [page, statusFilter]);

  const handleStatusUpdate = async () => {
    if (!selectedOrder || !newStatus) return;
    try {
      setUpdating(selectedOrder._id);
      await orderService.updateStatus(selectedOrder._id, newStatus, statusMessage, location);
      toast.success('Order status updated');
      setSelectedOrder(null);
      setNewStatus('');
      setStatusMessage('');
      setLocation('');
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-syne)' }}>Order Management</h1>
        <Button variant="secondary" size="sm" onClick={fetchOrders}>
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] flex-1 max-w-xs">
          <Search size={15} className="text-[rgb(var(--muted))]" />
          <input
            type="text"
            placeholder="Search by order ID or customer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchOrders()}
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm outline-none"
        >
          <option value="">All Statuses</option>
          {['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'].map(s => (
            <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {/* Status update modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[rgb(var(--bg))] rounded-2xl border border-[rgb(var(--border))] p-6 w-full max-w-md shadow-xl"
          >
            <h3 className="font-bold mb-4">Update Order #{selectedOrder.orderId}</h3>

            <div className="mb-4">
              <label className="text-sm font-medium block mb-2">New Status</label>
              <div className="grid grid-cols-2 gap-2">
                {STATUS_OPTIONS.map(({ value, label, icon: Icon, color }) => (
                  <button
                    key={value}
                    onClick={() => setNewStatus(value)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-sm font-medium transition-all ${
                      newStatus === value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700'
                        : 'border-[rgb(var(--border))] hover:border-primary-300'
                    }`}
                  >
                    <Icon size={14} className={color} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <label className="text-sm font-medium block mb-1.5">Status Message</label>
              <input
                type="text"
                value={statusMessage}
                onChange={e => setStatusMessage(e.target.value)}
                placeholder="e.g. Packed and ready for dispatch"
                className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="mb-5">
              <label className="text-sm font-medium block mb-1.5">Location (optional)</label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="e.g. Mumbai Sorting Hub"
                className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex gap-3">
              <Button onClick={handleStatusUpdate} isLoading={!!updating} disabled={!newStatus}>
                Update Status
              </Button>
              <Button variant="secondary" onClick={() => setSelectedOrder(null)}>Cancel</Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Orders table */}
      <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
              <tr>
                {['Order ID', 'Customer', 'Items', 'Amount', 'Payment', 'Status', 'Date', 'Actions'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-xs font-bold text-[rgb(var(--muted))] uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgb(var(--border))]">
              {loading
                ? [...Array(8)].map((_, i) => (
                    <tr key={i}>
                      {[...Array(8)].map((_, j) => (
                        <td key={j} className="py-3 px-4"><Skeleton className="h-4 w-20" /></td>
                      ))}
                    </tr>
                  ))
                : orders.map(order => (
                    <tr key={order._id} className="hover:bg-[rgb(var(--bg))]/50 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-primary-600">#{order.orderId}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-xs font-bold text-primary-600 flex-shrink-0">
                            {(order.user?.name || 'U')[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate max-w-[100px]">{order.user?.name || '—'}</p>
                            <p className="text-[10px] text-[rgb(var(--muted))] truncate max-w-[100px]">{order.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-xs bg-[rgb(var(--bg))] border border-[rgb(var(--border))] px-2 py-0.5 rounded-full">
                          {order.items?.length || 0}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold">₹{order.totalAmount?.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'warning'} className="text-[10px]">
                          {order.paymentStatus || 'pending'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={STATUS_BADGE[order.status] || 'default'} className="capitalize text-[10px]">
                          {order.status?.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[rgb(var(--muted))] whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-800 font-medium whitespace-nowrap"
                        >
                          <Eye size={12} /> Update
                        </button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[rgb(var(--border))]">
            <p className="text-xs text-[rgb(var(--muted))]">
              Showing {((page - 1) * 15) + 1}–{Math.min(page * 15, pagination.total)} of {pagination.total}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</Button>
              <Button variant="secondary" size="xs" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>Next →</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
