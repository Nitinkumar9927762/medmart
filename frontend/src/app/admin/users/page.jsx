'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Users, Search, ShieldOff, Shield, CheckCircle2, XCircle,
  Building2, User, ChevronLeft, ChevronRight, Mail, Phone,
  Eye, Filter, Download
} from 'lucide-react';
import { adminService } from '@/services/api';
import { Badge, Skeleton } from '@/components/ui';
import toast from 'react-hot-toast';

const ROLE_STYLE = {
  customer: { variant: 'primary', label: 'Customer' },
  b2b: { variant: 'orange', label: 'B2B' },
  admin: { variant: 'danger', label: 'Admin' },
  super_admin: { variant: 'danger', label: 'Super Admin' },
};

function UserDetailModal({ user, onClose, onAction }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-[rgb(var(--bg))] rounded-2xl border border-[rgb(var(--border))] w-full max-w-md p-6 shadow-2xl"
      >
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-2xl font-bold text-primary-600">
            {user.avatar?.url
              ? <img src={user.avatar.url} alt="" className="w-full h-full rounded-full object-cover" />
              : user.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h3 className="font-bold text-lg">{user.name}</h3>
            <Badge variant={ROLE_STYLE[user.role]?.variant}>{ROLE_STYLE[user.role]?.label}</Badge>
          </div>
        </div>

        <div className="space-y-3 text-sm mb-5">
          <div className="flex items-center gap-2 text-[rgb(var(--muted))]">
            <Mail size={14} /><span>{user.email}</span>
          </div>
          {user.phone && <div className="flex items-center gap-2 text-[rgb(var(--muted))]"><Phone size={14} /><span>{user.phone}</span></div>}
          <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">Verified:</span><Badge variant={user.isVerified ? 'success' : 'warning'}>{user.isVerified ? 'Yes' : 'No'}</Badge></div>
          <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">Joined:</span><span>{new Date(user.createdAt).toLocaleDateString('en-IN')}</span></div>
          <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">Orders:</span><span className="font-semibold">{user.totalOrders || 0}</span></div>
          <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">Total Spent:</span><span className="font-semibold">₹{(user.totalSpent || 0).toFixed(0)}</span></div>
          {user.role === 'b2b' && <>
            <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">Business:</span><span>{user.businessName}</span></div>
            <div className="flex items-center gap-2"><span className="text-[rgb(var(--muted))]">B2B Status:</span><Badge variant={user.b2bApproved ? 'success' : 'warning'}>{user.b2bApproved ? 'Approved' : 'Pending'}</Badge></div>
          </>}
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-[rgb(var(--border))] text-sm font-medium hover:bg-[rgb(var(--card))] transition-colors">
            Close
          </button>
          <button
            onClick={() => onAction('block', user)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
              user.isBlocked
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            {user.isBlocked ? <><Shield size={14} /> Unblock</> : <><ShieldOff size={14} /> Block</>}
          </button>
          {user.role === 'b2b' && !user.b2bApproved && (
            <button
              onClick={() => onAction('b2b', user)}
              className="flex-1 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={14} /> Approve B2B
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { user: adminUser } = useSelector(s => s.auth);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (!adminUser || !['admin', 'super_admin'].includes(adminUser.role)) {
      router.push('/'); return;
    }
  }, [adminUser]);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15, search: search || undefined, role: roleFilter !== 'all' ? roleFilter : undefined };
    adminService.getUsers(params)
      .then(({ data }) => {
        setUsers(data.data.users);
        setPagination(data.data.pagination);
      })
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, [page, search, roleFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleAction = async (action, targetUser) => {
    try {
      if (action === 'block') {
        await adminService.toggleUserBlock(targetUser._id);
        toast.success(targetUser.isBlocked ? 'User unblocked' : 'User blocked');
      } else if (action === 'b2b') {
        await adminService.toggleB2BApproval(targetUser._id);
        toast.success('B2B account approved!');
      }
      setSelectedUser(null);
      fetchUsers();
    } catch {
      toast.error('Action failed');
    }
  };

  return (
    <div className="p-6">
      {selectedUser && (
        <UserDetailModal user={selectedUser} onClose={() => setSelectedUser(null)} onAction={handleAction} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-[rgb(var(--muted))]">{pagination?.total || 0} registered users</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex-1 min-w-48 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
          className="px-4 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm focus:outline-none"
        >
          <option value="all">All Roles</option>
          <option value="customer">Customers</option>
          <option value="b2b">B2B Partners</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]">
                {['User', 'Role', 'Status', 'Orders', 'Spent', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-[rgb(var(--muted))] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="border-b border-[rgb(var(--border))]">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[rgb(var(--muted))]">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    No users found
                  </td>
                </tr>
              ) : (
                users.map(u => (
                  <tr key={u._id} className="border-b border-[rgb(var(--border))] hover:bg-[rgb(var(--bg))] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center font-bold text-primary-600 text-sm overflow-hidden flex-shrink-0">
                          {u.avatar?.url
                            ? <img src={u.avatar.url} className="w-full h-full object-cover" alt="" />
                            : u.name?.[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate max-w-[140px]">{u.name}</p>
                          <p className="text-xs text-[rgb(var(--muted))] truncate max-w-[140px]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={ROLE_STYLE[u.role]?.variant}>{ROLE_STYLE[u.role]?.label}</Badge>
                      {u.role === 'b2b' && !u.b2bApproved && (
                        <Badge variant="warning" className="ml-1 text-[10px]">Pending</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isBlocked ? 'danger' : u.isVerified ? 'success' : 'warning'}>
                        {u.isBlocked ? 'Blocked' : u.isVerified ? 'Verified' : 'Unverified'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">{u.totalOrders || 0}</td>
                    <td className="px-4 py-3 font-medium">₹{(u.totalSpent || 0).toFixed(0)}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))] text-xs">
                      {new Date(u.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="w-8 h-8 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 text-primary-600 flex items-center justify-center transition-colors"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[rgb(var(--border))]">
            <p className="text-xs text-[rgb(var(--muted))]">
              {(page - 1) * 15 + 1}–{Math.min(page * 15, pagination.total)} of {pagination.total}
            </p>
            <div className="flex items-center gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="w-8 h-8 rounded-lg border border-[rgb(var(--border))] flex items-center justify-center disabled:opacity-40 hover:bg-[rgb(var(--bg))]">
                <ChevronLeft size={14} />
              </button>
              <span className="text-sm font-medium">{page} / {pagination.pages}</span>
              <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)}
                className="w-8 h-8 rounded-lg border border-[rgb(var(--border))] flex items-center justify-center disabled:opacity-40 hover:bg-[rgb(var(--bg))]">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
