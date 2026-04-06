'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Trash2, Plus, Minus, Tag, ArrowRight, Package } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCart, updateCartItem, removeFromCart, clearCart } from '@/store/slices/cartSlice';
import { cartService } from '@/services/api';
import { Button, Badge, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';

function CartItemRow({ item, onUpdate, onRemove }) {
  const [qty, setQty] = useState(item.quantity);
  const [updating, setUpdating] = useState(false);

  const handleQtyChange = async (newQty) => {
    if (newQty < 1) return;
    setQty(newQty);
    setUpdating(true);
    try {
      await onUpdate(item.product._id || item.product, newQty);
    } finally {
      setUpdating(false);
    }
  };

  const product = item.product;
  const discount = item.mrp > item.price
    ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
    : 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10, height: 0 }}
      className="flex gap-4 p-4 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl"
    >
      {/* Image */}
      <Link href={`/products/${typeof product === 'object' ? product.slug : '#'}`} className="flex-shrink-0">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white dark:bg-gray-900 border border-[rgb(var(--border))] overflow-hidden">
          <Image
            src={item.image || product?.images?.[0]?.url || '/placeholder-product.png'}
            alt={item.name || product?.name}
            width={96} height={96}
            className="object-contain p-2 w-full h-full"
          />
        </div>
      </Link>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <Link href={`/products/${typeof product === 'object' ? product.slug : '#'}`}>
          <h3 className="text-sm font-semibold text-[rgb(var(--fg))] line-clamp-2 hover:text-primary-600 transition-colors">
            {item.name || product?.name}
          </h3>
        </Link>

        <div className="flex items-center gap-2 mt-1">
          <span className="text-base font-bold text-[rgb(var(--fg))]">₹{item.price}</span>
          {item.mrp > item.price && (
            <>
              <span className="text-sm text-[rgb(var(--muted))] line-through">₹{item.mrp}</span>
              <Badge variant="success" className="text-[10px]">{discount}% off</Badge>
            </>
          )}
        </div>

        <div className="flex items-center justify-between mt-3">
          {/* Qty control */}
          <div className="flex items-center border border-[rgb(var(--border))] rounded-xl overflow-hidden">
            <button
              onClick={() => handleQtyChange(qty - 1)}
              disabled={qty <= 1 || updating}
              className="w-8 h-8 flex items-center justify-center hover:bg-[rgb(var(--bg))] disabled:opacity-40 transition-colors"
            >
              <Minus size={13} />
            </button>
            <span className="w-9 text-center text-sm font-semibold">
              {updating ? '...' : qty}
            </span>
            <button
              onClick={() => handleQtyChange(qty + 1)}
              disabled={updating}
              className="w-8 h-8 flex items-center justify-center hover:bg-[rgb(var(--bg))] disabled:opacity-40 transition-colors"
            >
              <Plus size={13} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-primary-600">₹{(item.price * qty).toFixed(2)}</span>
            <button
              onClick={() => onRemove(item.product._id || item.product)}
              className="text-[rgb(var(--muted))] hover:text-red-500 transition-colors"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function OrderSummary({ cart, couponCode, couponDiscount, onProceed }) {
  const [code, setCode] = useState(couponCode || '');
  const [applying, setApplying] = useState(false);

  const subtotal = cart?.items?.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0;
  const totalMRP = cart?.items?.reduce((sum, item) => sum + item.mrp * item.quantity, 0) || 0;
  const savings = totalMRP - subtotal;
  const shipping = subtotal >= 499 ? 0 : 49;
  const finalTotal = subtotal - (couponDiscount || 0) + shipping;

  const handleApplyCoupon = async () => {
    if (!code.trim()) return;
    try {
      setApplying(true);
      await cartService.applyCoupon(code);
      toast.success('Coupon applied!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon');
    } finally {
      setApplying(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await cartService.removeCoupon();
      setCode('');
      toast.success('Coupon removed');
    } catch {}
  };

  return (
    <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5 sticky top-24">
      <h3 className="font-bold mb-5">Order Summary</h3>

      {/* Coupon */}
      <div className="mb-5">
        <p className="text-sm font-medium mb-2 flex items-center gap-2">
          <Tag size={14} className="text-primary-600" /> Apply Coupon
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Enter code"
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            disabled={!!couponCode}
            className="flex-1 px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500 uppercase disabled:opacity-60"
          />
          {couponCode ? (
            <button onClick={handleRemoveCoupon} className="px-3 py-2 text-xs font-semibold text-red-600 border border-red-200 rounded-xl hover:bg-red-50 transition-colors">
              Remove
            </button>
          ) : (
            <button
              onClick={handleApplyCoupon}
              disabled={applying || !code}
              className="px-3 py-2 text-xs font-semibold text-primary-600 border border-primary-200 rounded-xl hover:bg-primary-50 disabled:opacity-50 transition-colors"
            >
              {applying ? '...' : 'Apply'}
            </button>
          )}
        </div>
        {couponCode && couponDiscount > 0 && (
          <p className="text-xs text-green-600 mt-1.5 font-medium">✓ Coupon "{couponCode}" applied — saving ₹{couponDiscount}</p>
        )}
      </div>

      {/* Price breakdown */}
      <div className="space-y-3 text-sm border-t border-[rgb(var(--border))] pt-4">
        <div className="flex justify-between">
          <span className="text-[rgb(var(--muted))]">MRP Total</span>
          <span>₹{totalMRP.toFixed(2)}</span>
        </div>
        {savings > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Product Discount</span>
            <span>-₹{savings.toFixed(2)}</span>
          </div>
        )}
        {couponDiscount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Coupon ({couponCode})</span>
            <span>-₹{couponDiscount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-[rgb(var(--muted))]">Shipping</span>
          <span>{shipping === 0 ? <span className="text-green-600 font-medium">FREE</span> : `₹${shipping}`}</span>
        </div>
        <div className="flex justify-between font-bold text-base pt-3 border-t border-[rgb(var(--border))]">
          <span>Total</span>
          <span>₹{finalTotal.toFixed(2)}</span>
        </div>
      </div>

      {savings + (couponDiscount || 0) > 0 && (
        <p className="text-xs text-green-600 bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded-lg mt-4 font-medium text-center">
          🎉 You save ₹{(savings + (couponDiscount || 0)).toFixed(2)} on this order!
        </p>
      )}

      {shipping > 0 && (
        <p className="text-xs text-[rgb(var(--muted))] text-center mt-2">
          Add ₹{(499 - subtotal).toFixed(2)} more for free delivery
        </p>
      )}

      <Button className="w-full mt-5" size="lg" onClick={onProceed}>
        Proceed to Checkout <ArrowRight size={16} />
      </Button>
    </div>
  );
}

export default function CartPage() {
  const dispatch = useDispatch();
  const { items, isLoading, couponCode, couponDiscount } = useSelector(s => s.cart);
  const { user } = useSelector(s => s.auth);

  const handleUpdate = async (productId, quantity) => {
    await dispatch(updateCartItem({ productId, quantity })).unwrap();
  };

  const handleRemove = async (productId) => {
    await dispatch(removeFromCart(productId));
    toast.success('Item removed');
  };

  const handleClear = async () => {
    await dispatch(clearCart());
    toast.success('Cart cleared');
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h2 className="text-2xl font-bold mb-3">Your Cart is Waiting</h2>
        <p className="text-[rgb(var(--muted))] mb-6">Please login to view your cart</p>
        <Link href="/login"><Button size="lg">Login to Continue</Button></Link>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="text-7xl mb-6">🛒</div>
        <h2 className="text-2xl font-bold mb-3">Your Cart is Empty</h2>
        <p className="text-[rgb(var(--muted))] mb-8">Looks like you haven't added anything yet.</p>
        <Link href="/products"><Button size="lg">Start Shopping</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-syne)' }}>
          Shopping Cart <span className="text-[rgb(var(--muted))] font-normal text-base">({items.length} items)</span>
        </h1>
        <button onClick={handleClear} className="text-sm text-red-500 hover:text-red-700 font-medium flex items-center gap-1">
          <Trash2 size={14} /> Clear All
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="lg:col-span-2 space-y-3">
          <AnimatePresence mode="popLayout">
            {items.map(item => (
              <CartItemRow
                key={item.product._id || item.product}
                item={item}
                onUpdate={handleUpdate}
                onRemove={handleRemove}
              />
            ))}
          </AnimatePresence>

          <div className="pt-3 flex items-center gap-3">
            <Package size={15} className="text-primary-600" />
            <p className="text-xs text-[rgb(var(--muted))]">All products are quality-checked before dispatch</p>
          </div>
        </div>

        {/* Summary */}
        <div>
          <OrderSummary
            cart={{ items }}
            couponCode={couponCode}
            couponDiscount={couponDiscount}
            onProceed={() => window.location.href = '/checkout'}
          />
        </div>
      </div>
    </div>
  );
}
