import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/common/Providers';
import { Toaster } from 'react-hot-toast';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata = {
  title: { default: 'MedMart — Your Trusted Healthcare Partner', template: '%s | MedMart' },
  description: 'Order medicines, healthcare products & wellness essentials. Get up to 60% off on 50,000+ products. Fast delivery across India.',
  keywords: ['online pharmacy', 'medicines', 'healthcare', 'buy medicines online', 'MedMart'],
  openGraph: {
    title: 'MedMart — Your Trusted Healthcare Partner',
    description: 'Order medicines & healthcare products online at best prices.',
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: 'MedMart',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: { borderRadius: '10px', fontFamily: 'var(--font-geist-sans)' },
              success: { iconTheme: { primary: '#16a34a', secondary: '#fff' } },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
