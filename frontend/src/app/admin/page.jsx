'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  TrendingUp, ShoppingBag, Users, Package, DollarSign,
  AlertTriangle, CheckCircle2, Clock, RefreshCw, Eye,
  ArrowUpRight, ArrowDownRight, BarChart2, Search
} from 'lucide-react';
import { adminService, orderService } from '@/services/api';
import { Badge, Skeleton } from '@/components/ui';

const PIE_COLORS = ['#16a34a', '#f97316', '#3b82f6', '#8b5cf6', '#ec4899'];

function StatCard({ title, value, change, icon: Icon, color, loading }) {
  const isPositive = change >= 0;

  if (loading) return (
    <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
      <Skeleton className="h-4 w-24 mb-3" />
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-3 w-20" />
    </div>
  );

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-[rgb(var(--muted))] uppercase tracking-wide">{title}</span>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="text-2xl font-bold text-[rgb(var(--fg))] mb-1.5">{value}</div>
      {change !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
          {isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {Math.abs(change)}% from last month
        </div>
      )}
    </motion.div>
  );
}

function RecentOrdersTable({ orders }) {
  const statusColors = {
    placed: 'warning', confirmed: 'primary', packed: 'primary',
    shipped: 'primary', out_for_delivery: 'warning',
    delivered: 'success', cancelled: 'danger',
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[rgb(var(--border))]">
            {['Order ID', 'Customer', 'Amount', 'Status', 'Date', 'Action'].map(h => (
              <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-[rgb(var(--muted))] uppercase tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[rgb(var(--border))]">
          {orders?.map(order => (
            <tr key={order._id} className="hover:bg-[rgb(var(--bg))]/50 transition-colors">
              <td className="py-3 px-4 font-mono text-xs font-semibold text-primary-600">#{order.orderId}</td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center text-xs font-bold text-primary-600">
                    {order.user?.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <span className="font-medium truncate max-w-[120px]">{order.user?.name || 'Unknown'}</span>
                </div>
              </td>
              <td className="py-3 px-4 font-semibold">₹{order.totalAmount?.toFixed(2)}</td>
              <td className="py-3 px-4">
                <Badge variant={statusColors[order.status] || 'default'} className="capitalize text-[10px]">
                  {order.status?.replace('_', ' ')}
                </Badge>
              </td>
              <td className="py-3 px-4 text-[rgb(var(--muted))]">
                {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </td>
              <td className="py-3 px-4">
                <a href={`/admin/orders/${order._id}`} className="text-primary-600 hover:text-primary-700 flex items-center gap-1">
                  <Eye size={13} /> View
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminSidebar({ active }) {
  const items = [
    { href: '/admin', label: 'Dashboard', icon: BarChart2 },
    { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/admin/products', label: 'Products', icon: Package },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
  ];

  return (
    <aside className="w-56 flex-shrink-0">
      <div className="sticky top-24 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[rgb(var(--border))]">
          <p className="text-xs font-bold text-[rgb(var(--muted))] uppercase tracking-wider">Admin Panel</p>
        </div>
        <nav className="p-2">
          {items.map(({ href, label, icon: Icon }) => {
            const isActive = active === href;
            return (
              <a
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors mb-0.5 ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'text-[rgb(var(--muted))] hover:bg-[rgb(var(--bg))] hover:text-[rgb(var(--fg))]'
                }`}
              >
                <Icon size={16} />
                {label}
              </a>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useSelector(s => s.auth);
  const [analytics, setAnalytics] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    if (!['admin', 'super_admin'].includes(user.role)) {
      router.replace('/');
      return;
    }
    Promise.all([
      adminService.getAnalytics(),
      orderService.getAll({ limit: 8, sort: '-createdAt' }),
    ])
      .then(([analyticsRes, ordersRes]) => {
        setAnalytics(analyticsRes.data.data);
        setRecentOrders(ordersRes.data.data?.orders || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const stats = analytics?.stats || {};
  const revenueChart = analytics?.revenueChart || [];
  const orderStatusChart = analytics?.orderStatusChart || [];
  const topProducts = analytics?.topProducts || [];
  const categoryChart = analytics?.categoryChart || [];

  const statCards = [
    { title: 'Total Revenue', value: `₹${((stats.totalRevenue || 0) / 1000).toFixed(1)}K`, change: stats.revenueGrowth, icon: DollarSign, color: 'bg-green-100 dark:bg-green-900/30 text-green-600' },
    { title: 'Total Orders', value: (stats.totalOrders || 0).toLocaleString(), change: stats.orderGrowth, icon: ShoppingBag, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' },
    { title: 'Total Users', value: (stats.totalUsers || 0).toLocaleString(), change: stats.userGrowth, icon: Users, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' },
    { title: 'Active Products', value: (stats.activeProducts || 0).toLocaleString(), change: undefined, icon: Package, color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600' },
    { title: 'Pending Orders', value: stats.pendingOrders || 0, change: undefined, icon: Clock, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' },
    { title: 'Low Stock Items', value: stats.lowStockItems || 0, change: undefined, icon: AlertTriangle, color: 'bg-red-100 dark:bg-red-900/30 text-red-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex gap-8">
        <AdminSidebar active="/admin" />

        <div className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-syne)' }}>Dashboard</h1>
              <p className="text-sm text-[rgb(var(--muted))]">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 text-sm text-[rgb(var(--muted))] hover:text-primary-600 border border-[rgb(var(--border))] px-3 py-1.5 rounded-xl hover:border-primary-400 transition-colors"
            >
              <RefreshCw size={13} /> Refresh
            </button>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {statCards.map((card, i) => (
              <StatCard key={card.title} {...card} loading={loading} />
            ))}
          </div>

          {/* Charts row */}
          <div className="grid lg:grid-cols-3 gap-5">
            {/* Revenue chart */}
            <div className="lg:col-span-2 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
              <h3 className="font-bold mb-4">Revenue (Last 6 Months)</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={revenueChart.length ? revenueChart : [
                  { month: 'Oct', revenue: 48000 }, { month: 'Nov', revenue: 62000 },
                  { month: 'Dec', revenue: 85000 }, { month: 'Jan', revenue: 71000 },
                  { month: 'Feb', revenue: 93000 }, { month: 'Mar', revenue: 112000 },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}K`} />
                  <Tooltip
                    contentStyle={{ background: 'rgb(var(--card))', border: '1px solid rgb(var(--border))', borderRadius: '12px', fontSize: '12px' }}
                    formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4, fill: '#16a34a' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Order status pie */}
            <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
              <h3 className="font-bold mb-4">Orders by Status</h3>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={orderStatusChart.length ? orderStatusChart : [
                      { name: 'Delivered', value: 58 }, { name: 'Shipped', value: 22 },
                      { name: 'Pending', value: 13 }, { name: 'Cancelled', value: 7 },
                    ]}
                    cx="50%" cy="50%" outerRadius={70} paddingAngle={3}
                    dataKey="value"
                  >
                    {(orderStatusChart.length ? orderStatusChart : [{},{},{},{}]).map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'rgb(var(--card))', border: '1px solid rgb(var(--border))', borderRadius: '12px', fontSize: '11px' }} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top products + Recent orders */}
          <div className="grid lg:grid-cols-5 gap-5">
            {/* Top products */}
            <div className="lg:col-span-2 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
              <h3 className="font-bold mb-4">Top Products</h3>
              <div className="space-y-3">
                {(topProducts.length ? topProducts : [
                  { name: 'Dolo 650mg', sales: 1240, revenue: 37200 },
                  { name: 'Vitamin D3 Capsules', sales: 890, revenue: 44500 },
                  { name: 'Paracetamol 500mg', sales: 760, revenue: 15200 },
                  { name: 'Omeprazole 20mg', sales: 580, revenue: 17400 },
                  { name: 'Cetirizine 10mg', sales: 470, revenue: 11750 },
                ]).slice(0, 5).map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-5 text-xs font-bold text-[rgb(var(--muted))]">#{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{p.name || p._id}</p>
                      <p className="text-[10px] text-[rgb(var(--muted))]">{p.sales} units sold</p>
                    </div>
                    <span className="text-xs font-bold text-primary-600">₹{((p.revenue || 0)/1000).toFixed(1)}K</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent orders */}
            <div className="lg:col-span-3 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Recent Orders</h3>
                <a href="/admin/orders" className="text-xs text-primary-600 font-medium hover:text-primary-700">View All →</a>
              </div>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : (
                <RecentOrdersTable orders={recentOrders} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
