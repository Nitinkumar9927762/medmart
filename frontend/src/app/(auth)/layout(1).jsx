import Link from 'next/link';
import { Pill } from 'lucide-react';

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex flex-col items-center justify-center p-4">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mb-8">
        <div className="w-10 h-10 rounded-2xl bg-primary-600 flex items-center justify-center shadow-lg shadow-primary-200 dark:shadow-primary-900/40">
          <Pill size={20} className="text-white" />
        </div>
        <span className="font-bold text-2xl tracking-tight">
          Med<span className="text-primary-600">Mart</span>
        </span>
      </Link>

      {/* Card */}
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-xl shadow-black/5 dark:shadow-black/40 border border-[rgb(var(--border))] p-8">
        {children}
      </div>

      {/* Footer links */}
      <p className="mt-6 text-xs text-[rgb(var(--muted))] text-center">
        By continuing, you agree to our{' '}
        <Link href="/terms" className="underline hover:text-primary-600">Terms</Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline hover:text-primary-600">Privacy Policy</Link>
      </p>
    </div>
  );
}
