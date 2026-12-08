import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import InstallAppBanner from '@/components/InstallAppBanner';
import FirstLoginPasswordPrompt from '@/components/FirstLoginPasswordPrompt';

export const viewport: Viewport = {
  themeColor: '#133f2f',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'KISAHOMI — Integrated Agricultural Operations',
  description:
    'Four Counties. One Connected Operation. Regenerative produce, organic farm inputs, agronomy services, and Scan-to-Soil traceability across Siaya, Kisumu, Homa Bay, and Migori.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KISAHOMI',
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <FirstLoginPasswordPrompt />
        <InstallAppBanner />
      </body>
    </html>
  );
}
