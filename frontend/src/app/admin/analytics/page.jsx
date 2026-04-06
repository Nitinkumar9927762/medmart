'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingBag,
  Users, Package, ArrowUpRight, ArrowDownRight, RefreshCw
} from 'lucide-react';
import { adminService } from '@/services/api';
import { Skeleton } from '@/components/ui';

const COLORS = ['#16a34a', '#f97316', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];

const CustomTooltip = ({ active, payload, label, prefix = '₹' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[rgb(var(--bg))] border border-[rgb(var(--border))] rounded-xl p-3 shadow-xl text-sm">
      <p className="font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          {p.name}: {prefix}{typeof p.value === 'number' ? p.value.toLocaleString('en-IN') : p.value}
        </p>
      ))}
    </div>
  );
};

function StatCard({ title, value, change, icon: Icon, color, loading, prefix = '' }) {
  if (loading) return <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5"><Skeleton className="h-4 w-24 mb-3" /><Skeleton className="h-8 w-32" /></div>;
  const up = change >= 0;
  return (
    <motion.div whileHover={{ y: -2 }} className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-[rgb(var(--muted))] uppercase tracking-wider">{title}</p>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}><Icon size={18} /></div>
      </div>
      <p className="text-2xl font-bold">{prefix}{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</p>
      {change !== undefined && (
        <div className={`flex items-center gap-1 mt-1.5 text-xs font-semibold ${up ? 'text-green-600' : 'text-red-500'}`}>
          {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {Math.abs(change)}% vs last month
        </div>
      )}
    </motion.div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const { user } = useSelector(s => s.auth);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      router.push('/'); return;
    }
    loadAnalytics();
  }, [user]);

  const loadAnalytics = async () => {
    setRefreshing(true);
    try {
      const { data } = await adminService.getAnalytics();
      setAnalytics(data.data);
    } catch {
      // Use mock data for demo
      setAnalytics(getMockAnalytics());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getMockAnalytics = () => ({
    summary: {
      totalRevenue: 1842500, revenueChange: 18.5,
      totalOrders: 2341, ordersChange: 12.3,
      totalUsers: 8920, usersChange: 23.1,
      totalProducts: 542, productsChange: 8.7,
    },
    revenueChart: [
      { month: 'Aug', revenue: 142000, orders: 189 },
      { month: 'Sep', revenue: 168000, orders: 224 },
      { month: 'Oct', revenue: 195000, orders: 261 },
      { month: 'Nov', revenue: 221000, orders: 295 },
      { month: 'Dec', revenue: 285000, orders: 381 },
      { month: 'Jan', revenue: 248000, orders: 331 },
      { month: 'Feb', revenue: 312000, orders: 416 },
      { month: 'Mar', revenue: 271000, orders: 362 },
    ],
    categoryRevenue: [
      { name: 'Medicines', value: 42 },
      { name: 'Vitamins', value: 18 },
      { name: 'Devices', value: 15 },
      { name: 'Skincare', value: 12 },
      { name: 'Baby Care', value: 8 },
      { name: 'Others', value: 5 },
    ],
    orderStatus: [
      { name: 'Delivered', value: 68 },
      { name: 'Shipped', value: 14 },
      { name: 'Processing', value: 10 },
      { name: 'Cancelled', value: 8 },
    ],
    topProducts: [
      { name: 'Dolo 650mg', sales: 4821, revenue: 240000 },
      { name: 'Vitamin D3 60K', sales: 3102, revenue: 189000 },
      { name: 'Omeprazole 20mg', sales: 2844, revenue: 142000 },
      { name: 'Cetirizine 10mg', sales: 2631, revenue: 98000 },
      { name: 'Metformin 500mg', sales: 2109, revenue: 84000 },
    ],
    userGrowth: [
      { month: 'Aug', users: 620 }, { month: 'Sep', users: 740 },
      { month: 'Oct', users: 820 }, { month: 'Nov', users: 960 },
      { month: 'Dec', users: 1240 }, { month: 'Jan', users: 1080 },
      { month: 'Feb', users: 1380 }, { month: 'Mar', users: 1120 },
    ],
  });

  const s = analytics?.summary;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-sm text-[rgb(var(--muted))]">Business performance overview</p>
        </div>
        <button
          onClick={loadAnalytics}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[rgb(var(--border))] hover:bg-[rgb(var(--card))] text-sm font-medium transition-colors"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Revenue" value={s?.totalRevenue} change={s?.revenueChange} icon={DollarSign} color="bg-green-100 dark:bg-green-900/30 text-green-600" loading={loading} prefix="₹" />
        <StatCard title="Total Orders" value={s?.totalOrders} change={s?.ordersChange} icon={ShoppingBag} color="bg-blue-100 dark:bg-blue-900/30 text-blue-600" loading={loading} />
        <StatCard title="Total Users" value={s?.totalUsers} change={s?.usersChange} icon={Users} color="bg-purple-100 dark:bg-purple-900/30 text-purple-600" loading={loading} />
        <StatCard title="Products" value={s?.totalProducts} change={s?.productsChange} icon={Package} color="bg-orange-100 dark:bg-orange-900/30 text-orange-600" loading={loading} />
      </div>

      {/* Charts row 1 */}
      <div className="grid lg:grid-cols-3 gap-5 mb-5">
        {/* Revenue chart - 2/3 */}
        <div className="lg:col-span-2 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <h2 className="font-bold mb-4">Revenue & Orders</h2>
          {loading ? <Skeleton className="h-48 w-full" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={analytics?.revenueChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 3, fill: '#16a34a' }} name="Revenue (₹)" />
                <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#f97316" strokeWidth={2.5} dot={{ r: 3, fill: '#f97316' }} name="Orders" strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category pie - 1/3 */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <h2 className="font-bold mb-4">Revenue by Category</h2>
          {loading ? <Skeleton className="h-48 w-full" /> : (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={analytics?.categoryRevenue} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" nameKey="name">
                    {analytics?.categoryRevenue.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full mt-2">
                {analytics?.categoryRevenue.map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="text-[rgb(var(--muted))] truncate">{item.name} ({item.value}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* User growth */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <h2 className="font-bold mb-4">New User Registrations</h2>
          {loading ? <Skeleton className="h-44 w-full" /> : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={analytics?.userGrowth} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip prefix="" />} />
                <Bar dataKey="users" fill="#16a34a" radius={[6, 6, 0, 0]} name="New Users" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top products table */}
        <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
          <h2 className="font-bold mb-4">Top Selling Products</h2>
          {loading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (
            <div className="space-y-2">
              {analytics?.topProducts.map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-[rgb(var(--muted))]">{p.sales.toLocaleString()} units</p>
                  </div>
                  <span className="text-sm font-bold text-primary-600">₹{(p.revenue/1000).toFixed(0)}k</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
