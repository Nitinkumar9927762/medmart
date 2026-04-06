'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Package, MapPin, CreditCard, CheckCircle2, Truck,
  Clock, XCircle, ArrowLeft, Copy, RefreshCw, ChevronRight
} from 'lucide-react';
import { orderService } from '@/services/api';
import { Badge, Button, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';
import Image from 'next/image';

const STATUS_STEPS = [
  { key: 'placed', label: 'Order Placed', icon: Package },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'packed', label: 'Packed', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle2 },
];

const STATUS_IDX = Object.fromEntries(STATUS_STEPS.map((s, i) => [s.key, i]));

function TrackingTimeline({ events, status }) {
  const currentIdx = STATUS_IDX[status] ?? 0;
  const isCancelled = status === 'cancelled';

  return (
    <div className="relative">
      {/* Progress line */}
      {!isCancelled && (
        <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-[rgb(var(--border))]">
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${(currentIdx / (STATUS_STEPS.length - 1)) * 100}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="bg-primary-500 w-full"
          />
        </div>
      )}

      <div className="space-y-4">
        {isCancelled ? (
          <div className="flex items-center gap-4 py-2">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center z-10 flex-shrink-0">
              <XCircle size={20} className="text-red-500" />
            </div>
            <div>
              <p className="font-semibold text-red-500">Order Cancelled</p>
              {events?.[events.length - 1]?.message && (
                <p className="text-sm text-[rgb(var(--muted))]">{events[events.length - 1].message}</p>
              )}
            </div>
          </div>
        ) : (
          STATUS_STEPS.map((step, idx) => {
            const isDone = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const Icon = step.icon;
            const event = events?.find(e => e.status === step.key);

            return (
              <div key={step.key} className="flex items-start gap-4 py-1">
                <motion.div
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center z-10 flex-shrink-0 transition-colors ${
                    isDone
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-200 dark:shadow-primary-900/40'
                      : 'bg-[rgb(var(--card))] border-2 border-[rgb(var(--border))] text-[rgb(var(--muted))]'
                  } ${isCurrent ? 'ring-4 ring-primary-100 dark:ring-primary-900/40' : ''}`}
                >
                  <Icon size={18} />
                </motion.div>
                <div className="pt-1.5 min-w-0">
                  <p className={`font-semibold text-sm ${isDone ? 'text-[rgb(var(--fg))]' : 'text-[rgb(var(--muted))]'}`}>
                    {step.label}
                  </p>
                  {event && (
                    <p className="text-xs text-[rgb(var(--muted))] mt-0.5">{event.message}</p>
                  )}
                  {event?.timestamp && (
                    <p className="text-xs text-[rgb(var(--muted))]">
                      {new Date(event.timestamp).toLocaleString('en-IN')}
                    </p>
                  )}
                  {isCurrent && !event && (
                    <span className="inline-flex items-center gap-1 text-xs text-primary-600 font-medium mt-0.5">
                      <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5 }}>●</motion.span>
                      In progress
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    orderService.getById(id)
      .then(({ data }) => setOrder(data.data))
      .catch(() => router.push('/orders'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await orderService.cancel(id, 'Customer requested cancellation');
      toast.success('Order cancelled');
      setOrder(prev => ({ ...prev, status: 'cancelled' }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel this order');
    } finally {
      setCancelling(false);
    }
  };

  const copyTrackingId = () => {
    navigator.clipboard.writeText(order?.trackingId || '');
    toast.success('Tracking ID copied!');
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!order) return null;

  const canCancel = ['placed', 'confirmed'].includes(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="w-9 h-9 rounded-xl border border-[rgb(var(--border))] flex items-center justify-center hover:bg-[rgb(var(--card))] transition-colors">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="text-xl font-bold">{order.orderId}</h1>
          <p className="text-sm text-[rgb(var(--muted))]">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant={
            order.status === 'delivered' ? 'success' :
            order.status === 'cancelled' ? 'danger' :
            order.paymentStatus === 'paid' ? 'primary' : 'warning'
          }>
            {order.status.replace(/_/g, ' ')}
          </Badge>
        </div>
      </div>

      <div className="space-y-5">
        {/* Tracking */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold">Order Tracking</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[rgb(var(--muted))]">ID: {order.trackingId}</span>
              <button onClick={copyTrackingId} className="text-primary-600 hover:opacity-70">
                <Copy size={14} />
              </button>
            </div>
          </div>
          <TrackingTimeline events={order.trackingEvents} status={order.status} />
          {order.estimatedDelivery && order.status !== 'delivered' && order.status !== 'cancelled' && (
            <div className="mt-4 pt-4 border-t border-[rgb(var(--border))] flex items-center gap-2 text-sm text-[rgb(var(--muted))]">
              <Clock size={14} />
              <span>Estimated delivery: <strong className="text-[rgb(var(--fg))]">
                {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
              </strong></span>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <h2 className="font-bold mb-4">Items Ordered</h2>
          <div className="space-y-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] flex-shrink-0 overflow-hidden">
                  {item.image && <img src={item.image} alt="" className="w-full h-full object-contain p-1" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm line-clamp-1">{item.name}</p>
                  <p className="text-xs text-[rgb(var(--muted))]">Qty: {item.quantity} × ₹{item.price}</p>
                </div>
                <span className="font-semibold text-sm">₹{(item.price * item.quantity).toFixed(0)}</span>
              </div>
            ))}
          </div>

          {/* Price breakdown */}
          <div className="mt-4 pt-4 border-t border-[rgb(var(--border))] space-y-2 text-sm">
            <div className="flex justify-between text-[rgb(var(--muted))]">
              <span>Subtotal</span><span>₹{order.subtotal?.toFixed(2)}</span>
            </div>
            {order.couponDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Coupon ({order.couponCode})</span><span>−₹{order.couponDiscount?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[rgb(var(--muted))]">
              <span>Shipping</span>
              <span>{order.shippingCharges === 0 ? <span className="text-green-600">FREE</span> : `₹${order.shippingCharges}`}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-[rgb(var(--border))]">
              <span>Total</span><span>₹{order.totalAmount?.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Payment + Delivery */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard size={16} className="text-primary-600" />
              <h3 className="font-semibold text-sm">Payment</h3>
            </div>
            <p className="text-sm capitalize text-[rgb(var(--muted))]">{order.paymentMethod?.replace('_', ' ')}</p>
            <Badge className="mt-1.5" variant={order.paymentStatus === 'paid' ? 'success' : 'warning'}>
              {order.paymentStatus}
            </Badge>
            {order.razorpayPaymentId && (
              <p className="text-xs text-[rgb(var(--muted))] mt-1">Txn: {order.razorpayPaymentId}</p>
            )}
          </div>

          <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <MapPin size={16} className="text-primary-600" />
              <h3 className="font-semibold text-sm">Delivery Address</h3>
            </div>
            <div className="text-sm text-[rgb(var(--muted))] space-y-0.5">
              <p className="font-medium text-[rgb(var(--fg))]">{order.shippingAddress?.name}</p>
              <p>{order.shippingAddress?.street}</p>
              <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}</p>
              <p>{order.shippingAddress?.phone}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        {canCancel && (
          <Button
            variant="danger"
            onClick={handleCancel}
            isLoading={cancelling}
            className="w-full"
          >
            <XCircle size={16} /> Cancel Order
          </Button>
        )}
      </div>
    </div>
  );
}
