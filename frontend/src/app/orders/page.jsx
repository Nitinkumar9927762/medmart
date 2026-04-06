'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, ChevronDown, ChevronRight, CheckCircle2, Clock,
  Truck, MapPin, RefreshCw, XCircle, Search
} from 'lucide-react';
import { orderService } from '@/services/api';
import { Badge, Button, Skeleton } from '@/components/ui';

const STATUS_CONFIG = {
  placed:           { label: 'Order Placed',      color: 'warning', icon: Package },
  confirmed:        { label: 'Confirmed',          color: 'primary', icon: CheckCircle2 },
  packed:           { label: 'Packed',             color: 'primary', icon: Package },
  shipped:          { label: 'Shipped',            color: 'primary', icon: Truck },
  out_for_delivery: { label: 'Out for Delivery',   color: 'warning', icon: Truck },
  delivered:        { label: 'Delivered',          color: 'success', icon: CheckCircle2 },
  cancelled:        { label: 'Cancelled',          color: 'danger',  icon: XCircle },
  return_requested: { label: 'Return Requested',   color: 'warning', icon: RefreshCw },
  returned:         { label: 'Returned',           color: 'default', icon: RefreshCw },
};

const TIMELINE_STEPS = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

function TrackingTimeline({ status, events }) {
  const currentIdx = TIMELINE_STEPS.indexOf(status);
  const isCancelled = status === 'cancelled' || status === 'return_requested';

  return (
    <div className="mt-4 px-2">
      {isCancelled ? (
        <div className="flex items-center gap-2 text-red-600 text-sm font-medium p-3 bg-red-50 dark:bg-red-900/20 rounded-xl">
          <XCircle size={15} /> Order {status.replace('_', ' ')}
        </div>
      ) : (
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-[rgb(var(--border))]">
            <div
              className="absolute top-0 left-0 w-full bg-primary-500 transition-all duration-700"
              style={{ height: `${currentIdx >= 0 ? (currentIdx / (TIMELINE_STEPS.length - 1)) * 100 : 0}%` }}
            />
          </div>

          <div className="space-y-5">
            {TIMELINE_STEPS.map((step, i) => {
              const config = STATUS_CONFIG[step];
              const Icon = config?.icon || Package;
              const completed = i <= currentIdx;
              const current = i === currentIdx;
              const event = events?.find(e => e.status === step);

              return (
                <div key={step} className={`flex items-start gap-4 relative ${!completed ? 'opacity-40' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 border-2 transition-colors ${
                    completed
                      ? current
                        ? 'bg-primary-600 border-primary-600 text-white ring-4 ring-primary-100 dark:ring-primary-900/40'
                        : 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-[rgb(var(--bg))] border-[rgb(var(--border))]'
                  }`}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 pb-1">
                    <p className={`text-sm font-semibold ${current ? 'text-primary-600' : 'text-[rgb(var(--fg))]'}`}>
                      {config?.label || step}
                    </p>
                    {event && (
                      <div className="mt-0.5">
                        <p className="text-xs text-[rgb(var(--muted))]">{event.message}</p>
                        {event.location && (
                          <p className="text-xs text-[rgb(var(--muted))] flex items-center gap-1 mt-0.5">
                            <MapPin size={10} /> {event.location}
                          </p>
                        )}
                        <p className="text-[10px] text-[rgb(var(--muted))] mt-0.5">
                          {new Date(event.timestamp).toLocaleString('en-IN')}
                        </p>
                      </div>
                    )}
                    {!event && completed && (
                      <p className="text-xs text-[rgb(var(--muted))]">In progress...</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function OrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const statusConfig = STATUS_CONFIG[order.status] || { label: order.status, color: 'default' };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-5 cursor-pointer hover:bg-[rgb(var(--bg))]/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
            <Package size={18} className="text-primary-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-bold text-sm">#{order.orderId}</p>
              <Badge variant={statusConfig.color}>{statusConfig.label}</Badge>
            </div>
            <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
              {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              · {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-[rgb(var(--muted))] mt-0.5 font-mono">Tracking: {order.trackingId}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-bold">₹{order.totalAmount?.toFixed(2)}</p>
            <p className="text-xs text-[rgb(var(--muted))] capitalize">{order.paymentMethod === 'razorpay' ? 'Online' : order.paymentMethod}</p>
          </div>
          <ChevronDown size={16} className={`text-[rgb(var(--muted))] transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden border-t border-[rgb(var(--border))]"
          >
            <div className="grid md:grid-cols-2 gap-6 p-5">
              {/* Items */}
              <div>
                <h4 className="text-sm font-semibold mb-3">Items Ordered</h4>
                <div className="space-y-2.5">
                  {order.items?.map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white dark:bg-gray-900 border border-[rgb(var(--border))] flex-shrink-0 overflow-hidden">
                        {item.image && <img src={item.image} alt="" className="w-full h-full object-contain p-1" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{item.name}</p>
                        <p className="text-xs text-[rgb(var(--muted))]">Qty: {item.quantity} × ₹{item.price}</p>
                      </div>
                      <span className="text-xs font-semibold">₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Delivery address */}
                <div className="mt-4 p-3 bg-[rgb(var(--bg))] rounded-xl border border-[rgb(var(--border))]">
                  <p className="text-xs font-semibold mb-1 flex items-center gap-1"><MapPin size={11} /> Delivery Address</p>
                  <p className="text-xs text-[rgb(var(--muted))]">
                    {order.shippingAddress?.name}, {order.shippingAddress?.street},{' '}
                    {order.shippingAddress?.city}, {order.shippingAddress?.state} — {order.shippingAddress?.pincode}
                  </p>
                </div>
              </div>

              {/* Tracking timeline */}
              <div>
                <h4 className="text-sm font-semibold mb-3">Order Tracking</h4>
                <TrackingTimeline status={order.status} events={order.trackingEvents} />
              </div>
            </div>

            {/* Actions */}
            {['placed', 'confirmed'].includes(order.status) && (
              <div className="px-5 pb-5">
                <button className="text-xs text-red-500 hover:text-red-700 font-medium border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors">
                  Cancel Order
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [trackInput, setTrackInput] = useState('');

  useEffect(() => {
    orderService.getMyOrders({ limit: 20 })
      .then(({ data }) => setOrders(data.data.orders || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  const tabs = [
    { key: 'all', label: 'All Orders' },
    { key: 'placed', label: 'Pending' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-syne)' }}>My Orders</h1>
        {/* Track by ID */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Track by ID..."
            value={trackInput}
            onChange={e => setTrackInput(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm outline-none w-36 focus:ring-2 focus:ring-primary-500"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => { if (trackInput) window.location.href = `/orders/track/${trackInput}`; }}
          >
            <Search size={14} /> Track
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[rgb(var(--border))] mb-6 overflow-x-auto">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
              filter === key
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="p-5 rounded-2xl border border-[rgb(var(--border))]">
              <div className="flex gap-4">
                <Skeleton className="w-10 h-10 rounded-xl" />
                <div className="flex-1 space-y-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" /></div>
                <Skeleton className="h-6 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-lg font-semibold mb-2">No orders found</h3>
          <p className="text-sm text-[rgb(var(--muted))] mb-6">
            {filter === 'all' ? "You haven't placed any orders yet" : `No ${filter} orders`}
          </p>
          <Link href="/products"><Button>Start Shopping</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(order => <OrderCard key={order._id} order={order} />)}
        </div>
      )}
    </div>
  );
}
