'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Pill, ArrowRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '@/store/slices/authSlice';
import { fetchCart } from '@/store/slices/cartSlice';
import { fetchWishlist } from '@/store/slices/wishlistSlice';
import { Button, Input } from '@/components/ui';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState({});

  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoading, error, user } = useSelector(s => s.auth);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const redirect = searchParams.get('redirect') || '/';
      router.replace(redirect);
    }
  }, [user]);

  // Show expired session message
  useEffect(() => {
    if (searchParams.get('expired')) toast.error('Session expired. Please login again.');
  }, []);

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email address';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      const result = await dispatch(loginUser(form)).unwrap();
      // Load user data
      dispatch(fetchCart());
      dispatch(fetchWishlist());
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}!`);
      // Route by role
      const redirect = searchParams.get('redirect');
      if (redirect) { router.push(redirect); return; }
      if (['admin', 'super_admin'].includes(result.user.role)) {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err) {
      // Error shown via Redux state
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-700 to-primary-900 items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full border-2 border-white"
              style={{ width: `${100 + i * 60}px`, height: `${100 + i * 60}px`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
            />
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 text-center text-white max-w-sm"
        >
          <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Pill size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-bold mb-3" style={{ fontFamily: 'var(--font-syne)' }}>
            MedMart
          </h2>
          <p className="text-primary-200 text-sm leading-relaxed">
            India's most trusted online pharmacy. Genuine medicines, delivered fast to your doorstep.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-8 text-sm">
            {['10,000+ Products', '2M+ Customers', '500+ Cities', '4.8★ Rated'].map(s => (
              <div key={s} className="bg-white/10 rounded-xl py-2 px-3 text-white/80 font-medium">{s}</div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center">
              <Pill size={18} className="text-white" />
            </div>
            <span className="font-bold text-xl">Med<span className="text-primary-600">Mart</span></span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[rgb(var(--fg))]" style={{ fontFamily: 'var(--font-syne)' }}>Welcome back 👋</h1>
            <p className="text-[rgb(var(--muted))] text-sm mt-1">Sign in to your account</p>
          </div>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-400"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              icon={Mail}
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              error={errors.email}
              autoComplete="email"
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPwd ? 'text' : 'password'}
                placeholder="••••••••"
                icon={Lock}
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                error={errors.password}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-9 text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-primary-600 w-4 h-4" />
                <span className="text-sm text-[rgb(var(--muted))]">Remember me</span>
              </label>
              <Link href="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" isLoading={isLoading} className="w-full" size="lg">
              Sign In <ArrowRight size={16} />
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[rgb(var(--border))]" /></div>
            <div className="relative flex justify-center text-xs text-[rgb(var(--muted))] bg-[rgb(var(--bg))] px-3">or</div>
          </div>

          {/* Demo accounts */}
          <div className="space-y-2">
            <p className="text-xs text-center text-[rgb(var(--muted))] mb-2">Quick demo login:</p>
            {[
              { role: 'Customer', email: 'customer@demo.com', pw: 'demo1234' },
              { role: 'Admin', email: 'admin@demo.com', pw: 'admin1234' },
              { role: 'B2B', email: 'b2b@demo.com', pw: 'b2b12345' },
            ].map(({ role, email, pw }) => (
              <button
                key={role}
                type="button"
                onClick={() => { setForm({ email, password: pw }); }}
                className="w-full text-sm flex items-center justify-between px-4 py-2.5 rounded-xl border border-[rgb(var(--border))] hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
              >
                <span className="font-medium">{role}</span>
                <span className="text-[rgb(var(--muted))] text-xs">{email}</span>
              </button>
            ))}
          </div>

          <p className="text-center text-sm text-[rgb(var(--muted))] mt-6">
            Don't have an account?{' '}
            <Link href="/register" className="text-primary-600 font-semibold hover:text-primary-700">Sign Up Free</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
