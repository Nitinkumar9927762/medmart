'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  MapPin, CreditCard, CheckCircle2, ChevronRight, Plus,
  Wallet, Smartphone, Building2, ArrowLeft
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { orderService, paymentService } from '@/services/api';
import { clearCart } from '@/store/slices/cartSlice';
import { useRazorpay } from '@/hooks';
import { Button, Badge } from '@/components/ui';
import toast from 'react-hot-toast';

const STEPS = ['Address', 'Payment', 'Review'];

function StepIndicator({ currentStep }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center flex-1">
          <div className={`flex items-center gap-2 ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-colors ${
              i < currentStep ? 'bg-primary-600 text-white' :
              i === currentStep ? 'bg-primary-600 text-white ring-4 ring-primary-100 dark:ring-primary-900/40' :
              'bg-[rgb(var(--card))] border-2 border-[rgb(var(--border))] text-[rgb(var(--muted))]'
            }`}>
              {i < currentStep ? <CheckCircle2 size={16} /> : i + 1}
            </div>
            <span className={`text-sm font-medium ml-1 hidden sm:block ${i <= currentStep ? 'text-primary-600' : 'text-[rgb(var(--muted))]'}`}>
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`h-0.5 flex-1 mx-2 ${i < currentStep ? 'bg-primary-600' : 'bg-[rgb(var(--border))]'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function AddressStep({ user, selectedAddress, onSelect }) {
  const [showForm, setShowForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: '', city: '', state: '', pincode: '', addressType: 'home', isDefault: false,
  });

  const addresses = user?.addresses || [];

  const indianStates = ['Andhra Pradesh', 'Delhi', 'Gujarat', 'Karnataka', 'Kerala',
    'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu',
    'Telangana', 'Uttar Pradesh', 'West Bengal'];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold mb-5">Delivery Address</h2>

      {addresses.map((addr) => (
        <div
          key={addr._id}
          onClick={() => onSelect(addr)}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            selectedAddress?._id === addr._id
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
              : 'border-[rgb(var(--border))] hover:border-primary-300'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0 ${
                selectedAddress?._id === addr._id ? 'border-primary-500 bg-primary-500' : 'border-[rgb(var(--border))]'
              }`}>
                {selectedAddress?._id === addr._id && <div className="w-2 h-2 bg-white rounded-full" />}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm">{addr.name}</p>
                  <Badge variant={addr.addressType === 'home' ? 'primary' : 'default'} className="text-[10px]">
                    {addr.addressType}
                  </Badge>
                  {addr.isDefault && <Badge variant="success" className="text-[10px]">Default</Badge>}
                </div>
                <p className="text-sm text-[rgb(var(--muted))]">{addr.street}</p>
                <p className="text-sm text-[rgb(var(--muted))]">{addr.city}, {addr.state} — {addr.pincode}</p>
                <p className="text-sm text-[rgb(var(--muted))] mt-0.5">📞 {addr.phone}</p>
              </div>
            </div>
          </div>
        </div>
      ))}

      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-[rgb(var(--border))] hover:border-primary-400 hover:text-primary-600 transition-colors text-sm font-medium text-[rgb(var(--muted))]"
        >
          <Plus size={16} /> Add New Address
        </button>
      ) : (
        <div className="bg-[rgb(var(--card))] rounded-2xl border border-[rgb(var(--border))] p-5">
          <h3 className="font-semibold mb-4">New Address</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'name', label: 'Full Name', col: 1 },
              { key: 'phone', label: 'Phone Number', col: 1 },
              { key: 'street', label: 'Street Address', col: 2 },
              { key: 'city', label: 'City', col: 1 },
              { key: 'pincode', label: 'Pincode', col: 1 },
            ].map(({ key, label, col }) => (
              <div key={key} className={col === 2 ? 'col-span-2' : ''}>
                <label className="text-xs font-medium text-[rgb(var(--muted))] mb-1 block">{label}</label>
                <input
                  value={newAddress[key]}
                  onChange={e => setNewAddress(p => ({ ...p, [key]: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            ))}
            <div>
              <label className="text-xs font-medium text-[rgb(var(--muted))] mb-1 block">State</label>
              <select
                value={newAddress.state}
                onChange={e => setNewAddress(p => ({ ...p, state: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select State</option>
                {indianStates.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <Button size="sm" onClick={() => { onSelect(newAddress); setShowForm(false); }}>Use This Address</Button>
            <button onClick={() => setShowForm(false)} className="text-sm text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PaymentStep({ selected, onSelect }) {
  const methods = [
    { id: 'razorpay', icon: CreditCard, label: 'Pay Online', desc: 'Cards, UPI, Netbanking, Wallets', badge: 'Recommended' },
    { id: 'cod', icon: Wallet, label: 'Cash on Delivery', desc: 'Pay when your order arrives', badge: null },
  ];

  return (
    <div>
      <h2 className="text-lg font-bold mb-5">Payment Method</h2>
      <div className="space-y-3">
        {methods.map(({ id, icon: Icon, label, desc, badge }) => (
          <div
            key={id}
            onClick={() => onSelect(id)}
            className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
              selected === id
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-[rgb(var(--border))] hover:border-primary-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
              selected === id ? 'border-primary-500 bg-primary-500' : 'border-[rgb(var(--border))]'
            }`}>
              {selected === id && <div className="w-2 h-2 bg-white rounded-full" />}
            </div>
            <div className="w-10 h-10 rounded-xl bg-[rgb(var(--bg))] border border-[rgb(var(--border))] flex items-center justify-center">
              <Icon size={18} className="text-primary-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">{label}</span>
                {badge && <Badge variant="primary" className="text-[10px]">{badge}</Badge>}
              </div>
              <p className="text-xs text-[rgb(var(--muted))]">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      {selected === 'razorpay' && (
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
          <p className="text-sm text-blue-800 dark:text-blue-300 font-medium">🔒 Secured by Razorpay</p>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">256-bit SSL encryption. Your card details are never stored.</p>
          <div className="flex items-center gap-3 mt-3">
            {['Visa', 'Mastercard', 'UPI', 'Paytm', 'PhonePe'].map(m => (
              <span key={m} className="text-xs bg-white dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 px-2 py-1 rounded-lg font-medium text-blue-700 dark:text-blue-300">{m}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const { items, couponCode, couponDiscount } = useSelector(s => s.cart);

  const [step, setStep] = useState(0);
  const [selectedAddress, setSelectedAddress] = useState(user?.addresses?.find(a => a.isDefault) || user?.addresses?.[0] || null);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);

  const { openPayment } = useRazorpay();

  const subtotal = items?.reduce((s, i) => s + i.price * i.quantity, 0) || 0;
  const shipping = subtotal >= 499 ? 0 : 49;
  const total = subtotal - (couponDiscount || 0) + shipping;

  const handlePlaceOrder = async () => {
    if (!selectedAddress?.street) { toast.error('Please select a delivery address'); setStep(0); return; }
    try {
      setPlacing(true);
      const orderData = {
        shippingAddress: selectedAddress,
        paymentMethod,
        couponCode: couponCode || undefined,
        customerNotes: notes || undefined,
      };

      const { data } = await orderService.create(orderData);
      const order = data.data;

      if (paymentMethod === 'razorpay') {
        // Create Razorpay order
        const { data: rzpData } = await paymentService.createRazorpayOrder(order._id);
        const rzpOrder = rzpData.data;

        openPayment({
          order_id: rzpOrder.razorpayOrderId,
          amount: Math.round(total * 100),
          currency: 'INR',
          name: 'MedMart',
          description: `Order #${order.orderId}`,
          prefill: { name: user.name, email: user.email, contact: user.phone },
          theme: { color: '#16a34a' },
          handler: async (response) => {
            try {
              await paymentService.verify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: order._id,
              });
              dispatch(clearCart());
              toast.success('Payment successful! Order placed.');
              router.push(`/orders/${order._id}?success=true`);
            } catch {
              toast.error('Payment verification failed. Contact support.');
            }
          },
          modal: {
            ondismiss: () => toast('Payment cancelled'),
          },
        });
      } else {
        // COD
        dispatch(clearCart());
        toast.success('Order placed successfully!');
        router.push(`/orders/${order._id}?success=true`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  if (!user) return <div className="p-20 text-center"><p>Please <a href="/login" className="text-primary-600">login</a> to checkout</p></div>;
  if (!items?.length) return <div className="p-20 text-center"><p>Your cart is empty. <a href="/products" className="text-primary-600">Shop now</a></p></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="w-9 h-9 rounded-xl border border-[rgb(var(--border))] flex items-center justify-center hover:bg-[rgb(var(--card))]">
          <ArrowLeft size={16} />
        </button>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-syne)' }}>Checkout</h1>
      </div>

      <StepIndicator currentStep={step} />

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left form */}
        <div className="lg:col-span-2">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-6"
          >
            {step === 0 && <AddressStep user={user} selectedAddress={selectedAddress} onSelect={setSelectedAddress} />}
            {step === 1 && <PaymentStep selected={paymentMethod} onSelect={setPaymentMethod} />}
            {step === 2 && (
              <div>
                <h2 className="text-lg font-bold mb-5">Review Order</h2>
                <div className="space-y-3">
                  {items.map(item => (
                    <div key={item.product._id || item.product} className="flex items-center gap-3 p-3 rounded-xl bg-[rgb(var(--bg))] border border-[rgb(var(--border))]">
                      <div className="w-12 h-12 rounded-lg bg-white dark:bg-gray-900 border border-[rgb(var(--border))] overflow-hidden flex-shrink-0">
                        {item.image && <img src={item.image} alt="" className="w-full h-full object-contain p-1" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.name}</p>
                        <p className="text-xs text-[rgb(var(--muted))]">Qty: {item.quantity}</p>
                      </div>
                      <span className="text-sm font-bold">₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 p-4 bg-[rgb(var(--bg))] rounded-xl border border-[rgb(var(--border))] text-sm space-y-1">
                  <div className="flex justify-between"><span className="text-[rgb(var(--muted))]">Delivering to:</span><span className="font-medium text-right max-w-xs truncate">{selectedAddress?.city}, {selectedAddress?.state}</span></div>
                  <div className="flex justify-between"><span className="text-[rgb(var(--muted))]">Payment:</span><span className="font-medium capitalize">{paymentMethod === 'razorpay' ? 'Online Payment' : 'Cash on Delivery'}</span></div>
                </div>
                <div className="mt-4">
                  <label className="text-sm font-medium block mb-1.5">Order Notes (optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Any special instructions..."
                    className="w-full px-3 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  />
                </div>
              </div>
            )}
          </motion.div>

          {/* Navigation */}
          <div className="flex justify-between mt-4">
            <Button variant="secondary" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
              <ArrowLeft size={15} /> Back
            </Button>
            {step < 2 ? (
              <Button
                onClick={() => {
                  if (step === 0 && !selectedAddress?.street) { toast.error('Please select an address'); return; }
                  setStep(s => s + 1);
                }}
              >
                Continue <ChevronRight size={15} />
              </Button>
            ) : (
              <Button onClick={handlePlaceOrder} isLoading={placing} size="lg">
                {paymentMethod === 'razorpay' ? `Pay ₹${total.toFixed(2)}` : 'Place Order'}
              </Button>
            )}
          </div>
        </div>

        {/* Order summary sidebar */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5 h-fit sticky top-24">
          <h3 className="font-bold mb-4 text-sm">Order Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-[rgb(var(--muted))]">Items ({items.length})</span><span>₹{subtotal.toFixed(2)}</span></div>
            {couponDiscount > 0 && <div className="flex justify-between text-green-600"><span>Coupon</span><span>-₹{couponDiscount.toFixed(2)}</span></div>}
            <div className="flex justify-between"><span className="text-[rgb(var(--muted))]">Shipping</span><span>{shipping === 0 ? <span className="text-green-600">FREE</span> : `₹${shipping}`}</span></div>
            <div className="flex justify-between font-bold pt-2 border-t border-[rgb(var(--border))]"><span>Total</span><span className="text-primary-600">₹{total.toFixed(2)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
