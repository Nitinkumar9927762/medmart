'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Package, Heart, MapPin, CreditCard, Star, Gift,
  User, Edit2, Phone, Mail, Shield, ChevronRight,
  TrendingUp, Clock, CheckCircle2
} from 'lucide-react';
import { orderService, userService } from '@/services/api';
import { updateUserProfile } from '@/store/slices/authSlice';
import { Badge, Button, Input, Skeleton, Card } from '@/components/ui';
import toast from 'react-hot-toast';

const ORDER_STATUS_STYLE = {
  placed: { color: 'warning', label: 'Placed' },
  confirmed: { color: 'primary', label: 'Confirmed' },
  shipped: { color: 'primary', label: 'Shipped' },
  delivered: { color: 'success', label: 'Delivered' },
  cancelled: { color: 'danger', label: 'Cancelled' },
};

function StatCard({ label, value, icon: Icon, color, href }) {
  return (
    <Link href={href || '#'}>
      <motion.div
        whileHover={{ y: -2 }}
        className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5 cursor-pointer hover:border-primary-300 transition-all"
      >
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
          <Icon size={20} />
        </div>
        <div className="text-2xl font-bold text-[rgb(var(--fg))]">{value}</div>
        <div className="text-sm text-[rgb(var(--muted))] mt-0.5">{label}</div>
      </motion.div>
    </Link>
  );
}

function EditProfileModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-[rgb(var(--bg))] rounded-2xl border border-[rgb(var(--border))] p-6 w-full max-w-md shadow-xl"
      >
        <h3 className="text-lg font-bold mb-5">Edit Profile</h3>
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Phone Number"
            value={form.phone}
            onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            placeholder="10-digit mobile number"
          />
        </div>
        <div className="flex gap-3 mt-6">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" isLoading={loading} onClick={handleSave}>Save Changes</Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    orderService.getMyOrders({ limit: 5 })
      .then(({ data }) => setOrders(data.data.orders || []))
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [user]);

  const handleSaveProfile = async (form) => {
    try {
      const { data } = await userService.updateProfile(form);
      dispatch(updateUserProfile(data.data));
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    }
  };

  if (!user) return null;

  const totalOrders = user.totalOrders || orders.length;
  const wishlistCount = 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {editOpen && (
        <EditProfileModal user={user} onClose={() => setEditOpen(false)} onSave={handleSaveProfile} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">My Account</h1>
          <p className="text-[rgb(var(--muted))] text-sm mt-0.5">Welcome back, {user.name?.split(' ')[0]}!</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile card */}
        <div className="lg:col-span-1">
          <Card className="p-5 space-y-4">
            {/* Avatar */}
            <div className="flex flex-col items-center text-center pb-4 border-b border-[rgb(var(--border))]">
              <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-3 overflow-hidden ring-4 ring-primary-50 dark:ring-primary-900/20">
                {user.avatar?.url ? (
                  <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-primary-600">{user.name?.[0]?.toUpperCase()}</span>
                )}
              </div>
              <h2 className="font-bold text-lg">{user.name}</h2>
              <Badge variant={user.role === 'b2b' ? 'orange' : user.role === 'admin' ? 'danger' : 'primary'} className="mt-1">
                {user.role === 'b2b' ? '🏢 B2B Partner' : user.role === 'admin' ? '🛡️ Admin' : '👤 Customer'}
              </Badge>
              {!user.isVerified && (
                <Badge variant="warning" className="mt-1">⚠️ Email not verified</Badge>
              )}
            </div>

            {/* Contact info */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail size={15} className="text-[rgb(var(--muted))]" />
                <span className="text-[rgb(var(--muted))] truncate">{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone size={15} className="text-[rgb(var(--muted))]" />
                  <span className="text-[rgb(var(--muted))]">{user.phone}</span>
                </div>
              )}
              {user.referralCode && (
                <div className="flex items-center gap-3 text-sm">
                  <Gift size={15} className="text-[rgb(var(--muted))]" />
                  <span className="text-[rgb(var(--muted))]">Referral: <strong className="text-primary-600">{user.referralCode}</strong></span>
                </div>
              )}
            </div>

            <Button variant="secondary" size="sm" className="w-full" onClick={() => setEditOpen(true)}>
              <Edit2 size={14} /> Edit Profile
            </Button>

            {/* Quick links */}
            <div className="pt-2 border-t border-[rgb(var(--border))] space-y-1">
              {[
                { label: 'My Addresses', href: '/profile#addresses', icon: MapPin },
                { label: 'Change Password', href: '/profile#password', icon: Shield },
              ].map(({ label, href, icon: Icon }) => (
                <Link key={href} href={href} className="flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[rgb(var(--card))] text-sm transition-colors">
                  <span className="flex items-center gap-2 text-[rgb(var(--muted))]"><Icon size={14} />{label}</span>
                  <ChevronRight size={14} className="text-[rgb(var(--muted))]" />
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <StatCard label="Total Orders" value={totalOrders} icon={Package} color="bg-primary-100 dark:bg-primary-900/30 text-primary-600" href="/orders" />
            <StatCard label="Wishlist Items" value={wishlistCount} icon={Heart} color="bg-red-100 dark:bg-red-900/30 text-red-500" href="/wishlist" />
            <StatCard label="Total Spent" value={`₹${(user.totalSpent || 0).toFixed(0)}`} icon={TrendingUp} color="bg-purple-100 dark:bg-purple-900/30 text-purple-600" href="/orders" />
          </div>

          {/* Recent Orders */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">Recent Orders</h3>
              <Link href="/orders" className="text-sm text-primary-600 font-medium hover:underline">View all →</Link>
            </div>

            {ordersLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-8 text-[rgb(var(--muted))]">
                <Package size={32} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">No orders yet</p>
                <Link href="/products" className="text-primary-600 text-sm font-medium hover:underline mt-1 inline-block">Start Shopping →</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map(order => {
                  const st = ORDER_STATUS_STYLE[order.status] || { color: 'default', label: order.status };
                  return (
                    <Link key={order._id} href={`/orders/${order._id}`}>
                      <div className="flex items-center justify-between p-3 rounded-xl border border-[rgb(var(--border))] hover:border-primary-300 hover:bg-[rgb(var(--card))] transition-all">
                        <div>
                          <p className="text-sm font-semibold">{order.orderId}</p>
                          <p className="text-xs text-[rgb(var(--muted))]">
                            {order.items?.length} item{order.items?.length !== 1 ? 's' : ''} · {new Date(order.createdAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-sm">₹{order.totalAmount?.toFixed(0)}</span>
                          <Badge variant={st.color}>{st.label}</Badge>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          {/* B2B section */}
          {user.role === 'b2b' && (
            <Card className="p-5 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                  <CreditCard size={20} className="text-orange-600" />
                </div>
                <div>
                  <h3 className="font-bold">B2B Account</h3>
                  <p className="text-sm text-[rgb(var(--muted))]">{user.businessName}</p>
                </div>
                <Badge variant={user.b2bApproved ? 'success' : 'warning'} className="ml-auto">
                  {user.b2bApproved ? '✅ Approved' : '⏳ Pending Approval'}
                </Badge>
              </div>
              {user.b2bApproved && (
                <Link href="/b2b">
                  <Button variant="outline" size="sm">Go to B2B Dashboard →</Button>
                </Link>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
