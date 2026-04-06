'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, Phone, Building2, Eye, EyeOff, Pill, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { registerUser } from '@/store/slices/authSlice';
import { fetchCart } from '@/store/slices/cartSlice';
import { Button, Input } from '@/components/ui';
import toast from 'react-hot-toast';

const ACCOUNT_TYPES = [
  { type: 'customer', icon: User, title: 'Personal', desc: 'For individual use' },
  { type: 'b2b', icon: Building2, title: 'Business', desc: 'For pharmacies & hospitals' },
];

export default function RegisterPage() {
  const [accountType, setAccountType] = useState('customer');
  const [showPwd, setShowPwd] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    businessName: '', gstNumber: '', drugLicenseNumber: '',
    businessCategory: '', referralCode: '',
  });
  const [errors, setErrors] = useState({});

  const dispatch = useDispatch();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const update = (key, val) => { setForm(p => ({ ...p, [key]: val })); setErrors(p => ({ ...p, [key]: '' })); };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.phone || !/^[6-9]\d{9}$/.test(form.phone)) e.phone = 'Enter valid 10-digit Indian phone number';
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (accountType === 'b2b') {
      if (!form.businessName) e.businessName = 'Business name is required';
      if (!form.businessCategory) e.businessCategory = 'Please select a category';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setLoading(true);
      const payload = { ...form, role: accountType };
      await dispatch(registerUser(payload)).unwrap();
      dispatch(fetchCart());
      toast.success('Account created! Please verify your email.');
      router.push(accountType === 'b2b' ? '/dashboard?b2b_pending=true' : '/');
    } catch (err) {
      toast.error(err || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };

  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-red-500', 'bg-amber-500', 'bg-yellow-400', 'bg-green-500'];
  const strength = passwordStrength();

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-2xl bg-primary-600 flex items-center justify-center">
            <Pill size={22} className="text-white" />
          </div>
          <span className="font-bold text-2xl">Med<span className="text-primary-600">Mart</span></span>
        </div>

        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-3xl p-8 shadow-card">
          <h1 className="text-2xl font-bold mb-1 text-center" style={{ fontFamily: 'var(--font-syne)' }}>Create Account</h1>
          <p className="text-center text-sm text-[rgb(var(--muted))] mb-6">Join 2M+ customers on MedMart</p>

          {/* Account type selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {ACCOUNT_TYPES.map(({ type, icon: Icon, title, desc }) => (
              <button
                key={type}
                type="button"
                onClick={() => setAccountType(type)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                  accountType === type
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-[rgb(var(--border))] hover:border-primary-300'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${accountType === type ? 'bg-primary-600 text-white' : 'bg-[rgb(var(--bg))] text-[rgb(var(--muted))]'}`}>
                  <Icon size={17} />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${accountType === type ? 'text-primary-700 dark:text-primary-400' : ''}`}>{title}</p>
                  <p className="text-[10px] text-[rgb(var(--muted))]">{desc}</p>
                </div>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Common fields */}
            <Input
              label="Full Name"
              placeholder="John Doe"
              icon={User}
              value={form.name}
              onChange={e => update('name', e.target.value)}
              error={errors.name}
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Email"
                type="email"
                placeholder="you@email.com"
                icon={Mail}
                value={form.email}
                onChange={e => update('email', e.target.value)}
                error={errors.email}
              />
              <Input
                label="Phone"
                type="tel"
                placeholder="9876543210"
                icon={Phone}
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                error={errors.phone}
              />
            </div>

            {/* B2B fields */}
            <AnimatePresence>
              {accountType === 'b2b' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden space-y-4"
                >
                  <Input
                    label="Business Name"
                    placeholder="ABC Pharmacy Pvt Ltd"
                    icon={Building2}
                    value={form.businessName}
                    onChange={e => update('businessName', e.target.value)}
                    error={errors.businessName}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="GST Number (optional)"
                      placeholder="27XXXXX1234X1ZX"
                      value={form.gstNumber}
                      onChange={e => update('gstNumber', e.target.value.toUpperCase())}
                    />
                    <Input
                      label="Drug License No."
                      placeholder="MH/DL/2024/XXXXX"
                      value={form.drugLicenseNumber}
                      onChange={e => update('drugLicenseNumber', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1.5">Business Category *</label>
                    <select
                      value={form.businessCategory}
                      onChange={e => update('businessCategory', e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Category</option>
                      {['pharmacy', 'hospital', 'clinic', 'distributor', 'wholesaler', 'other'].map(c => (
                        <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                      ))}
                    </select>
                    {errors.businessCategory && <p className="text-xs text-red-500 mt-1">{errors.businessCategory}</p>}
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                    ℹ️ B2B accounts require admin approval for access to wholesale pricing. You'll be notified within 24 hours.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Password */}
            <div className="relative">
              <Input
                label="Password"
                type={showPwd ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                icon={Lock}
                value={form.password}
                onChange={e => update('password', e.target.value)}
                error={errors.password}
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-9 text-[rgb(var(--muted))]">
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              {/* Strength meter */}
              {form.password && (
                <div className="mt-1.5">
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4].map(i => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? strengthColors[strength] : 'bg-[rgb(var(--border))]'}`} />
                    ))}
                  </div>
                  <p className={`text-[10px] font-medium ${strength <= 1 ? 'text-red-500' : strength <= 2 ? 'text-amber-500' : 'text-green-600'}`}>
                    {strengthLabels[strength]}
                  </p>
                </div>
              )}
            </div>

            <Input
              label="Confirm Password"
              type="password"
              placeholder="Re-enter password"
              icon={Lock}
              value={form.confirmPassword}
              onChange={e => update('confirmPassword', e.target.value)}
              error={errors.confirmPassword}
            />

            {/* Referral */}
            <Input
              label="Referral Code (optional)"
              placeholder="Enter friend's code"
              value={form.referralCode}
              onChange={e => update('referralCode', e.target.value.toUpperCase())}
            />

            {/* Terms */}
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" required className="mt-0.5 rounded text-primary-600 w-4 h-4 flex-shrink-0" />
              <span className="text-xs text-[rgb(var(--muted))] leading-relaxed">
                I agree to MedMart's{' '}
                <Link href="/terms" className="text-primary-600 hover:underline">Terms of Service</Link>
                {' '}and{' '}
                <Link href="/privacy" className="text-primary-600 hover:underline">Privacy Policy</Link>
              </span>
            </label>

            <Button type="submit" isLoading={loading} className="w-full" size="lg">
              Create Account <ArrowRight size={16} />
            </Button>
          </form>

          <p className="text-center text-sm text-[rgb(var(--muted))] mt-5">
            Already have an account?{' '}
            <Link href="/login" className="text-primary-600 font-semibold hover:text-primary-700">Sign In</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
