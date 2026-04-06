'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Package, ShoppingBag, Users, BarChart2,
  Tag, Settings, Pill, ChevronRight, LogOut, Bell
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Coupons', href: '/admin/coupons', icon: Tag },
];

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useSelector(s => s.auth);

  useEffect(() => {
    if (user && !['admin', 'super_admin'].includes(user.role)) {
      router.push('/');
    }
  }, [user]);

  const isActive = (href, exact) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="flex min-h-screen bg-[rgb(var(--bg))]">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-[rgb(var(--border))] bg-[rgb(var(--card))] sticky top-0 h-screen">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-[rgb(var(--border))]">
          <div className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center">
            <Pill size={16} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm">MedMart</p>
            <p className="text-[10px] text-[rgb(var(--muted))]">Admin Panel</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ label, href, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link key={href} href={href}>
                <motion.div
                  whileHover={{ x: 2 }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-primary-600 text-white shadow-sm shadow-primary-200 dark:shadow-primary-900/40'
                      : 'text-[rgb(var(--muted))] hover:bg-[rgb(var(--bg))] hover:text-[rgb(var(--fg))]'
                  }`}
                >
                  <Icon size={17} />
                  {label}
                  {active && <ChevronRight size={14} className="ml-auto" />}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        {/* User info */}
        {user && (
          <div className="p-3 border-t border-[rgb(var(--border))]">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[rgb(var(--bg))]">
              <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center font-bold text-primary-600 text-sm">
                {user.name?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{user.name?.split(' ')[0]}</p>
                <p className="text-[10px] text-[rgb(var(--muted))] capitalize">{user.role.replace('_', ' ')}</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 overflow-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3 border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/95 backdrop-blur-md">
          {/* Mobile: current page name */}
          <h2 className="font-semibold text-sm">
            {NAV_ITEMS.find(n => isActive(n.href, n.exact))?.label || 'Admin'}
          </h2>
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-lg border border-[rgb(var(--border))] flex items-center justify-center hover:bg-[rgb(var(--card))] transition-colors relative">
              <Bell size={15} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            <Link href="/" className="text-xs text-primary-600 font-medium hover:underline px-2">
              ← Back to Store
            </Link>
          </div>
        </div>

        {/* Page content */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
