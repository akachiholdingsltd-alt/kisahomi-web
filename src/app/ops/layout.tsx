'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { canAccessOpsRoute } from '@/lib/rbac';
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
  Truck,
  Navigation,
  FileText,
  ShieldAlert,
  Tag,
  LogOut,
  ExternalLink,
} from 'lucide-react';

const OPS_NAV = [
  { href: '/ops', label: 'Overview', icon: LayoutDashboard },
  { href: '/ops/orders', label: 'Live Orders', icon: ShoppingCart },
  { href: '/ops/inquiries', label: 'Ops Inbox & Routing', icon: Inbox },
  { href: '/ops/aggregation', label: 'Aggregation Centres', icon: Truck },
  { href: '/ops/dispatch', label: 'GPS Transport & Dispatch', icon: Navigation },
  { href: '/ops/sites', label: 'Sites & Outgrowers', icon: MapPin },
  { href: '/ops/documents', label: 'Farmer Documents', icon: FileText },
  { href: '/ops/field', label: 'Field & Soil Lab', icon: FlaskConical },
  { href: '/ops/processing', label: 'HQ Processing', icon: Factory },
  { href: '/ops/livestock', label: 'Livestock & Circular', icon: Bug },
  { href: '/ops/traceability', label: 'QR Traceability', icon: QrCode },
  { href: '/ops/inventory', label: 'Inventory Ledger', icon: Boxes },
  { href: '/ops/payouts', label: 'Farmer Payouts', icon: Wallet },
  { href: '/ops/finance', label: 'Finance & Costing', icon: Receipt },
  { href: '/ops/governance', label: 'Profit Share & JSC', icon: Scale },
  { href: '/ops/catalog', label: 'Catalog & Coupons', icon: Tag },
  { href: '/ops/team', label: 'Team & Roles', icon: Shield },
  { href: '/ops/audit', label: 'Security & Audit', icon: ShieldAlert },
];

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [appRole, setAppRole] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.appRole) setAppRole(d.appRole);
        if (d?.displayName) setDisplayName(d.displayName);
      })
      .catch(() => {});
  }, []);

  const visibleNav = appRole
    ? OPS_NAV.filter((item) => canAccessOpsRoute(appRole, item.href))
    : OPS_NAV;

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
              <p className="text-[11px] text-kisahomi-gold">
                {appRole ? appRole.replaceAll('_', ' ') : 'Internal ERP'}
              </p>
            </div>
          </Link>

          <nav className="space-y-0.5">
            {visibleNav.map((item) => {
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
          {displayName && (
            <div className="mb-2 rounded-xl bg-white/10 px-3 py-2">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="text-[10px] uppercase tracking-wider text-kisahomi-gold">
                {appRole ? appRole.replaceAll('_', ' ') : 'Staff'}
              </p>
            </div>
          )}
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
            {visibleNav.map((item) => (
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
