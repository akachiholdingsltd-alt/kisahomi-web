'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  LayoutDashboard,
  ShoppingCart,
  MapPin,
  Inbox,
  Scale,
  FlaskConical,
  QrCode,
  Boxes,
  Wallet,
  Factory,
  Bug,
  Receipt,
  Shield,
  LogOut,
  ExternalLink,
} from 'lucide-react';

const OPS_NAV = [
  { href: '/ops', label: 'Overview', icon: LayoutDashboard },
  { href: '/ops/orders', label: 'Live Orders', icon: ShoppingCart },
  { href: '/ops/sites', label: 'Sites & Outgrowers', icon: MapPin },
  { href: '/ops/field', label: 'Field & Soil Lab', icon: FlaskConical },
  { href: '/ops/processing', label: 'Ogero Processing', icon: Factory },
  { href: '/ops/livestock', label: 'Livestock & Circular', icon: Bug },
  { href: '/ops/traceability', label: 'QR Traceability', icon: QrCode },
  { href: '/ops/inventory', label: 'Inventory Ledger', icon: Boxes },
  { href: '/ops/payouts', label: 'Farmer Payouts', icon: Wallet },
  { href: '/ops/finance', label: 'Finance & Periods', icon: Receipt },
  { href: '/ops/inquiries', label: 'Inquiries & Bookings', icon: Inbox },
  { href: '/ops/governance', label: 'Profit Share & JSC', icon: Scale },
  { href: '/ops/team', label: 'Team & Roles', icon: Shield },
];

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-kisahomi-cream">
      {/* Pinned Full-Height Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-kisahomi-forest/15 bg-kisahomi-forest p-4 text-kisahomi-cream md:flex print:hidden">
        <div>
          <Link href="/ops" className="flex items-center gap-3 pb-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white p-2.5 shadow-sm">
              <img
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="font-serif text-base font-bold tracking-wide">KISAHOMI Ops</p>
              <p className="text-[11px] text-kisahomi-gold">Full Internal ERP</p>
            </div>
          </Link>

          <nav className="space-y-0.5">
            {OPS_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active
                      ? 'bg-kisahomi-gold font-bold text-kisahomi-ink'
                      : 'text-kisahomi-cream/85 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 space-y-1 border-t border-white/15 pt-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold text-kisahomi-gold hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Site
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium text-kisahomi-cream/80 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-kisahomi-forest/10 bg-white px-4 py-3 md:hidden print:hidden">
          <Link href="/ops" className="font-serif text-base font-bold text-kisahomi-forest">
            KISAHOMI Ops
          </Link>
          <div className="flex items-center gap-2 overflow-x-auto">
            {OPS_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  pathname === item.href
                    ? 'bg-kisahomi-forest text-kisahomi-cream'
                    : 'text-kisahomi-muted'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="whitespace-nowrap rounded-lg border border-kisahomi-forest/20 px-2.5 py-1 text-xs font-semibold text-kisahomi-forest"
            >
              Public Site
            </Link>
          </div>
        </header>

        <div className="flex-1 p-5 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
