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
  metadataBase: new URL('https://kisahomi.com'),
  title: {
    default: 'KISAHOMI — Integrated Agricultural Operations | Regenerative Produce & Seedlings Kenya',
    template: '%s | KISAHOMI',
  },
  description:
    'Four Counties. One Connected Operation. Organic hibiscus, moringa, seedlings, vermicompost bio-inputs, agronomy services, and Scan-to-Soil traceability across Siaya, Kisumu, Homa Bay, and Migori in Kenya.',
  keywords: [
    'KISAHOMI',
    'organic produce Kenya',
    'regenerative agriculture Kenya',
    'hibiscus seedlings Kenya',
    'moringa seedlings Siaya',
    'vermicompost organic fertilizer Kenya',
    'syntropic agroforestry Kenya',
    'Lake Victoria basin agribusiness',
    'Siaya Kisumu Homa Bay Migori farming',
    'Scan-to-Soil traceability',
  ],
  alternates: {
    canonical: 'https://kisahomi.com',
  },
  openGraph: {
    type: 'website',
    locale: 'en_KE',
    url: 'https://kisahomi.com',
    siteName: 'KISAHOMI Integrated Agricultural Operations',
    title: 'KISAHOMI — Integrated Agricultural Operations',
    description:
      'Regenerative produce, certified organic seedlings, bio-inputs, and Scan-to-Soil traceability across Siaya, Kisumu, Homa Bay, and Migori.',
    images: [
      {
        url: '/brand/kisahomi-logo.webp?v=19',
        width: 512,
        height: 512,
        alt: 'KISAHOMI Integrated Agricultural Operations Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KISAHOMI — Integrated Agricultural Operations',
    description:
      'Four Counties. One Connected Operation. Regenerative produce, organic seedlings, farm inputs & agronomy across Western Kenya.',
    images: ['/brand/kisahomi-logo.webp?v=19'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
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

const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'KISAHOMI — Integrated Agricultural Operations',
  alternateName: 'KISAHOMI',
  url: 'https://kisahomi.com',
  logo: 'https://kisahomi.com/brand/kisahomi-logo.webp?v=19',
  description:
    'Regenerative agribusiness connecting Siaya, Kisumu, Homa Bay, and Migori counties with organic produce, certified seedlings, bio-inputs, agronomy, and Scan-to-Soil traceability.',
  areaServed: ['Siaya County', 'Kisumu County', 'Homa Bay County', 'Migori County', 'Kenya'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <FirstLoginPasswordPrompt />
        <InstallAppBanner />
      </body>
    </html>
  );
}
