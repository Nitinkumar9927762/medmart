'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Building2, TrendingDown, Package, FileText, Phone,
  CheckCircle2, ShoppingCart, Zap, ArrowRight, Star,
  CreditCard, Shield, Truck, Clock
} from 'lucide-react';
import { productService } from '@/services/api';
import { Button, Badge, Card, Skeleton } from '@/components/ui';
import Image from 'next/image';
import toast from 'react-hot-toast';

const B2B_BENEFITS = [
  { icon: TrendingDown, title: 'Bulk Pricing', desc: 'Up to 40% off on large orders with tiered pricing' },
  { icon: CreditCard, title: 'Credit Facility', desc: 'Pay later with 30-day credit for approved accounts' },
  { icon: Truck, title: 'Priority Delivery', desc: 'Dedicated delivery with same-day dispatch for B2B orders' },
  { icon: Shield, title: 'Dedicated Support', desc: '24/7 account manager and priority customer support' },
];

function RegisterB2BForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    businessName: '', gstNumber: '', drugLicenseNumber: '',
    businessCategory: '', role: 'b2b',
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { authService } = await import('@/services/api');
      await authService.register(form);
      toast.success('B2B application submitted! We\'ll review and approve your account within 24 hours.');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex gap-2 mb-6">
        {[1, 2].map(s => (
          <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? 'bg-primary-600' : 'bg-[rgb(var(--border))]'}`} />
        ))}
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <h3 className="font-bold text-lg">Personal Details</h3>
          {[
            { label: 'Full Name', key: 'name', placeholder: 'Your full name' },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'business@example.com' },
            { label: 'Phone', key: 'phone', placeholder: '10-digit mobile number' },
            { label: 'Password', key: 'password', type: 'password', placeholder: 'Min. 8 characters' },
          ].map(({ label, key, type = 'text', placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium mb-1.5">{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={e => set(key, e.target.value)}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          ))}
          <Button className="w-full" onClick={() => setStep(2)}
            disabled={!form.name || !form.email || !form.password}>
            Next: Business Details <ArrowRight size={15} />
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="font-bold text-lg">Business Details</h3>
          {[
            { label: 'Business Name', key: 'businessName', placeholder: 'XYZ Pharma Pvt. Ltd.' },
            { label: 'GST Number', key: 'gstNumber', placeholder: '27XXXXX1234X1ZX' },
            { label: 'Drug License Number', key: 'drugLicenseNumber', placeholder: 'DL-MH-XXX-2024' },
          ].map(({ label, key, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium mb-1.5">{label}</label>
              <input
                value={form[key]}
                onChange={e => set(key, e.target.value)}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1.5">Business Type</label>
            <select
              value={form.businessCategory}
              onChange={e => set('businessCategory', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select type</option>
              {['pharmacy', 'hospital', 'clinic', 'distributor', 'wholesaler', 'other'].map(t => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(1)}>Back</Button>
            <Button className="flex-1" isLoading={loading} onClick={handleSubmit}
              disabled={!form.businessName || !form.businessCategory}>
              Submit Application
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function B2BDashboard({ user }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productService.getAll({ limit: 8, isB2BAvailable: true })
      .then(({ data }) => setProducts(data.data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-primary-200 text-sm font-medium mb-1">B2B Partner Dashboard</p>
            <h2 className="text-2xl font-bold">{user.businessName}</h2>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="success" className="bg-white/20 text-white border-white/30">✅ Verified Partner</Badge>
              <span className="text-primary-200 text-sm">GST: {user.gstNumber}</span>
            </div>
          </div>
          <Building2 size={48} className="text-primary-300 hidden sm:block" />
        </div>
        <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-primary-500">
          {[
            { label: 'Total Orders', value: user.totalOrders || 0 },
            { label: 'Total Spent', value: `₹${((user.totalSpent || 0) / 1000).toFixed(1)}k` },
            { label: 'Credit Limit', value: `₹${(user.creditLimit || 0).toLocaleString()}` },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-primary-200 text-xs">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Place Bulk Order', href: '/products', icon: ShoppingCart, color: 'text-primary-600 bg-primary-50 dark:bg-primary-900/20' },
          { label: 'View Orders', href: '/orders', icon: Package, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Download Invoice', href: '/orders', icon: FileText, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
          { label: 'Contact Manager', href: '/contact', icon: Phone, color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
        ].map(({ label, href, icon: Icon, color }) => (
          <Link key={href} href={href}>
            <Card hover className="p-4 text-center">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
                <Icon size={18} />
              </div>
              <p className="text-xs font-semibold">{label}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* B2B products */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">Available Products (B2B Pricing)</h3>
          <Link href="/products" className="text-sm text-primary-600 hover:underline">View all →</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {loading ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)
          ) : (
            products.slice(0, 4).map(product => (
              <Link key={product._id} href={`/products/${product.slug}`}>
                <Card hover className="p-3">
                  <div className="aspect-square rounded-xl bg-[rgb(var(--bg))] border border-[rgb(var(--border))] overflow-hidden mb-2">
                    {product.images?.[0] && (
                      <Image src={product.images[0].url} alt={product.name} width={150} height={150}
                        className="w-full h-full object-contain p-2" />
                    )}
                  </div>
                  <p className="text-xs font-medium line-clamp-2 mb-1">{product.name}</p>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-primary-600">₹{product.price}</span>
                    <Badge variant="primary" className="text-[10px]">B2B</Badge>
                  </div>
                  <p className="text-[10px] text-[rgb(var(--muted))] mt-0.5">
                    Min. order: {product.minOrderQuantityB2B || 1} units
                  </p>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function B2BPage() {
  const { user } = useSelector(s => s.auth);
  const [showRegister, setShowRegister] = useState(false);

  const isB2BApproved = user?.role === 'b2b' && user?.b2bApproved;
  const isB2BPending = user?.role === 'b2b' && !user?.b2bApproved;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {isB2BApproved ? (
        <B2BDashboard user={user} />
      ) : (
        <>
          {/* Hero */}
          <div className="text-center mb-12">
            <Badge variant="primary" className="mb-4">🏢 For Businesses</Badge>
            <h1 className="text-3xl sm:text-4xl font-bold mb-4">
              MedMart <span className="text-primary-600">B2B</span> Partner Program
            </h1>
            <p className="text-[rgb(var(--muted))] text-lg max-w-2xl mx-auto">
              Exclusive bulk pricing, credit facilities, and dedicated support for pharmacies, hospitals, clinics, and distributors across India.
            </p>
            {isB2BPending ? (
              <div className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-xl border border-amber-200 dark:border-amber-800 text-sm font-medium">
                <Clock size={16} /> Your B2B application is under review. We'll notify you within 24 hours.
              </div>
            ) : !showRegister && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                <Button size="lg" onClick={() => user ? setShowRegister(true) : window.location.href = '/register?type=b2b'}>
                  <Building2 size={18} /> Apply as B2B Partner
                </Button>
                <Button variant="secondary" size="lg" asChild>
                  <Link href="/contact">Talk to Sales</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Benefits */}
          {!showRegister && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
              {B2B_BENEFITS.map(({ icon: Icon, title, desc }) => (
                <Card key={title} className="p-5 text-center" hover>
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center mx-auto mb-3">
                    <Icon size={22} className="text-primary-600" />
                  </div>
                  <h3 className="font-bold mb-1.5">{title}</h3>
                  <p className="text-sm text-[rgb(var(--muted))]">{desc}</p>
                </Card>
              ))}
            </div>
          )}

          {/* Register form */}
          {showRegister && !user && (
            <Card className="p-8">
              <RegisterB2BForm />
            </Card>
          )}

          {/* Pricing tiers */}
          {!showRegister && (
            <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-6">
              <h2 className="text-xl font-bold mb-2 text-center">B2B Pricing Tiers</h2>
              <p className="text-[rgb(var(--muted))] text-sm text-center mb-6">The more you order, the more you save</p>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { tier: 'Silver', minOrder: '₹10,000', discount: '15%', color: 'border-gray-300' },
                  { tier: 'Gold', minOrder: '₹50,000', discount: '25%', color: 'border-yellow-400', popular: true },
                  { tier: 'Platinum', minOrder: '₹1,00,000', discount: '40%', color: 'border-primary-500' },
                ].map(({ tier, minOrder, discount, color, popular }) => (
                  <div key={tier} className={`relative rounded-2xl border-2 ${color} p-5 text-center`}>
                    {popular && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-0.5 rounded-full">
                        Most Popular
                      </span>
                    )}
                    <p className="font-bold text-lg">{tier}</p>
                    <p className="text-3xl font-black text-primary-600 my-2">{discount}</p>
                    <p className="text-sm text-[rgb(var(--muted))]">on orders above</p>
                    <p className="font-bold mt-1">{minOrder}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
