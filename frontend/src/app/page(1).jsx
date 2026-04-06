'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight, Shield, Truck, Clock, Award, Search,
  Pill, Heart, Activity, Thermometer, Baby, Brain,
  ChevronRight, Zap, Star, TrendingUp, Package
} from 'lucide-react';
import { productService, categoryService } from '@/services/api';
import ProductCard from '@/components/products/ProductCard';
import { ProductCardSkeleton, Button } from '@/components/ui';

// ─── Hero Section ─────────────────────────────────────────────────────────────
function HeroSection() {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/products?search=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full border border-white"
            style={{
              width: `${Math.random() * 200 + 50}px`,
              height: `${Math.random() * 200 + 50}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          />
        ))}
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5 mb-6">
              <Zap size={14} className="text-yellow-300" />
              <span className="text-sm font-medium">Trusted by 2M+ customers across India</span>
            </div>

            <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight mb-5" style={{ fontFamily: 'var(--font-syne)' }}>
              Your Health,{' '}
              <span className="text-yellow-300">Delivered</span>{' '}
              Fast 💊
            </h1>

            <p className="text-lg text-primary-100 mb-8 leading-relaxed max-w-lg">
              Genuine medicines, healthcare products, vitamins & wellness essentials — at the best prices with doorstep delivery.
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="flex gap-2 mb-8">
              <div className="flex-1 flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-lg">
                <Search size={18} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Search medicines, brands, conditions..."
                  className="flex-1 text-gray-800 bg-transparent outline-none text-sm placeholder:text-gray-400"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-6 py-3 rounded-2xl text-sm transition-colors flex-shrink-0"
              >
                Search
              </button>
            </form>

            {/* Quick links */}
            <div className="flex flex-wrap gap-2">
              {['Paracetamol', 'Vitamin D3', 'Blood Pressure', 'Diabetes', 'Antacids'].map(term => (
                <Link
                  key={term}
                  href={`/products?search=${term}`}
                  className="text-xs bg-white/15 hover:bg-white/25 border border-white/20 px-3 py-1.5 rounded-full transition-colors"
                >
                  {term}
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Right side stats */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="hidden lg:grid grid-cols-2 gap-4"
          >
            {[
              { icon: Package, value: '10,000+', label: 'Products', color: 'bg-blue-500/20' },
              { icon: Truck, value: '500+', label: 'Cities Covered', color: 'bg-green-500/20' },
              { icon: Star, value: '4.8★', label: 'Avg Rating', color: 'bg-yellow-500/20' },
              { icon: Shield, value: '100%', label: 'Genuine Medicines', color: 'bg-purple-500/20' },
            ].map(({ icon: Icon, value, label, color }) => (
              <div key={label} className={`${color} backdrop-blur-sm border border-white/20 rounded-2xl p-6 text-center`}>
                <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Icon size={22} />
                </div>
                <div className="text-2xl font-bold">{value}</div>
                <div className="text-sm text-primary-200 mt-1">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 60V30C240 0 480 0 720 30C960 60 1200 60 1440 30V60H0Z" fill="rgb(var(--bg))" />
        </svg>
      </div>
    </section>
  );
}

// ─── Trust Bar ────────────────────────────────────────────────────────────────
function TrustBar() {
  const items = [
    { icon: Truck, title: 'Free Delivery', desc: 'On orders above ₹499' },
    { icon: Shield, title: 'Genuine Products', desc: '100% authentic medicines' },
    { icon: Clock, title: 'Fast Delivery', desc: 'Same-day in metro cities' },
    { icon: Award, title: 'Licensed Pharmacy', desc: 'CDSCO registered' },
  ];

  return (
    <section className="py-8 border-y border-[rgb(var(--border))]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="flex items-center gap-3 p-4 rounded-2xl bg-[rgb(var(--card))] border border-[rgb(var(--border))]"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                <Icon size={20} className="text-primary-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[rgb(var(--fg))]">{title}</p>
                <p className="text-xs text-[rgb(var(--muted))]">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Categories Section ───────────────────────────────────────────────────────
function CategoriesSection({ categories }) {
  const defaultCats = [
    { name: 'Medicines', icon: Pill, slug: 'medicines', color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400', border: 'border-blue-100 dark:border-blue-900/30' },
    { name: 'Vitamins', icon: Award, slug: 'vitamins', color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400', border: 'border-yellow-100 dark:border-yellow-900/30' },
    { name: 'Health Devices', icon: Activity, slug: 'devices', color: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400', border: 'border-red-100 dark:border-red-900/30' },
    { name: 'Skincare', icon: Heart, slug: 'skincare', color: 'bg-pink-50 text-pink-600 dark:bg-pink-900/20 dark:text-pink-400', border: 'border-pink-100 dark:border-pink-900/30' },
    { name: "Women's Health", icon: Heart, slug: 'womens-health', color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400', border: 'border-purple-100 dark:border-purple-900/30' },
    { name: 'Baby Care', icon: Baby, slug: 'baby-care', color: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400', border: 'border-green-100 dark:border-green-900/30' },
    { name: 'Mental Health', icon: Brain, slug: 'mental-health', color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400', border: 'border-indigo-100 dark:border-indigo-900/30' },
    { name: 'Fever & Pain', icon: Thermometer, slug: 'fever-pain', color: 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400', border: 'border-orange-100 dark:border-orange-900/30' },
  ];

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-7">
          <div>
            <h2 className="text-2xl font-bold text-[rgb(var(--fg))]" style={{ fontFamily: 'var(--font-syne)' }}>Shop by Category</h2>
            <p className="text-sm text-[rgb(var(--muted))] mt-1">Find the right products for your health needs</p>
          </div>
          <Link href="/products" className="text-sm text-primary-600 font-semibold flex items-center gap-1 hover:gap-2 transition-all">
            View All <ChevronRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {defaultCats.map(({ name, icon: Icon, slug, color, border }, i) => (
            <motion.div
              key={slug}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }}
            >
              <Link href={`/products?category=${slug}`} className="block">
                <div className={`rounded-2xl border ${border} p-3 text-center hover:shadow-card-hover transition-all duration-200`}>
                  <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
                    <Icon size={20} />
                  </div>
                  <p className="text-[11px] font-semibold text-[rgb(var(--fg))] leading-tight">{name}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Product Section ──────────────────────────────────────────────────────────
function ProductSection({ title, subtitle, products, loading, viewAllHref, icon: Icon }) {
  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                <Icon size={18} className="text-primary-600" />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-[rgb(var(--fg))]" style={{ fontFamily: 'var(--font-syne)' }}>{title}</h2>
              {subtitle && <p className="text-xs text-[rgb(var(--muted))]">{subtitle}</p>}
            </div>
          </div>
          {viewAllHref && (
            <Link href={viewAllHref} className="text-sm text-primary-600 font-semibold flex items-center gap-1 hover:gap-2 transition-all">
              View All <ChevronRight size={16} />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {loading
            ? [...Array(5)].map((_, i) => <ProductCardSkeleton key={i} />)
            : products?.map(product => <ProductCard key={product._id} product={product} />)
          }
        </div>
      </div>
    </section>
  );
}

// ─── Promo Banner ─────────────────────────────────────────────────────────────
function PromoBanner() {
  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-4">
          <motion.div
            whileHover={{ scale: 1.01 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-blue-400 text-white p-8"
          >
            <div className="relative z-10">
              <p className="text-sm font-semibold opacity-80 mb-1">For Businesses</p>
              <h3 className="text-2xl font-bold mb-2">B2B Bulk Orders</h3>
              <p className="text-sm opacity-80 mb-5">Special pricing for pharmacies, hospitals & distributors. MOQ from 100 units.</p>
              <Link href="/b2b" className="inline-flex items-center gap-2 bg-white text-blue-700 font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-blue-50 transition-colors">
                Apply Now <ArrowRight size={15} />
              </Link>
            </div>
            <div className="absolute right-0 bottom-0 text-9xl opacity-10">🏥</div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.01 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white p-8"
          >
            <div className="relative z-10">
              <p className="text-sm font-semibold opacity-80 mb-1">Upload Prescription</p>
              <h3 className="text-2xl font-bold mb-2">Get Medicines Fast</h3>
              <p className="text-sm opacity-80 mb-5">Upload your prescription and we'll process your order within minutes.</p>
              <Link href="/upload-prescription" className="inline-flex items-center gap-2 bg-white text-emerald-700 font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-emerald-50 transition-colors">
                Upload Now <ArrowRight size={15} />
              </Link>
            </div>
            <div className="absolute right-0 bottom-0 text-9xl opacity-10">📋</div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Homepage ────────────────────────────────────────────────────────────
export default function HomePage() {
  const [featured, setFeatured] = useState({ featured: [], bestSellers: [], newArrivals: [], deals: [] });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      productService.getFeatured(),
      categoryService.getAll(),
    ])
      .then(([featuredRes, catRes]) => {
        setFeatured(featuredRes.data.data);
        setCategories(catRes.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <HeroSection />
      <TrustBar />
      <CategoriesSection categories={categories} />

      <ProductSection
        title="Best Sellers"
        subtitle="Most purchased by our customers"
        products={featured.bestSellers}
        loading={loading}
        viewAllHref="/products?sort=popular"
        icon={TrendingUp}
      />

      <PromoBanner />

      <ProductSection
        title="Today's Deals"
        subtitle="Limited time offers — up to 50% off"
        products={featured.deals}
        loading={loading}
        viewAllHref="/products?sort=discount"
        icon={Zap}
      />

      <ProductSection
        title="New Arrivals"
        subtitle="Latest products just added"
        products={featured.newArrivals}
        loading={loading}
        viewAllHref="/products?sort=newest"
        icon={Star}
      />

      {/* App download banner */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-primary-900 to-primary-700 rounded-3xl p-10 text-white text-center">
            <h2 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-syne)' }}>
              Get the MedMart App
            </h2>
            <p className="text-primary-200 mb-8 text-sm">Order medicines in under 2 minutes. Track in real-time.</p>
            <div className="flex justify-center gap-4 flex-wrap">
              <a href="#" className="flex items-center gap-3 bg-black text-white px-6 py-3 rounded-2xl hover:bg-gray-900 transition-colors">
                <span className="text-2xl">🍎</span>
                <div className="text-left">
                  <div className="text-[10px] opacity-70">Download on the</div>
                  <div className="font-bold text-sm">App Store</div>
                </div>
              </a>
              <a href="#" className="flex items-center gap-3 bg-black text-white px-6 py-3 rounded-2xl hover:bg-gray-900 transition-colors">
                <span className="text-2xl">▶️</span>
                <div className="text-left">
                  <div className="text-[10px] opacity-70">Get it on</div>
                  <div className="font-bold text-sm">Google Play</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
