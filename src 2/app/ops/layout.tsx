'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Menu,
  X,
  Megaphone,
} from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';

const OPS_NAV = [
  { href: '/ops', label: 'Overview', icon: LayoutDashboard },
  { href: '/ops/notices', label: 'Notice Board & Calendar', icon: Megaphone },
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
  const [appRole, setAppRole] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.appRole) setAppRole(d.appRole);
        if (d?.displayName) setDisplayName(d.displayName);
      })
      .catch(() => {});
  }, []);

  // Close drawer automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const visibleNav = appRole
    ? OPS_NAV.filter((item) => canAccessOpsRoute(appRole, item.href))
    : OPS_NAV;

  const currentNav = visibleNav.find((item) => item.href === pathname);

  async function handleSignOut() {
    setMobileMenuOpen(false);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
    await fetch('/api/v1/auth/signout', { method: 'POST', credentials: 'include' }).catch(() => {});
    window.location.href = '/login';
  }

  const sidebarContent = (
    <>
      <div>
        <div className="flex items-center justify-between pb-4">
          <Link href="/ops" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-2 shadow-sm md:h-16 md:w-16 md:p-2.5">
              <img
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="font-serif text-base font-bold tracking-wide text-white">KISAHOMI Ops</p>
              <p className="text-[11px] capitalize text-kisahomi-gold">
                {appRole ? appRole.replaceAll('_', ' ') : 'Internal ERP'}
              </p>
            </div>
          </Link>

          <div className="hidden md:block">
            <NotificationBell theme="dark" noticeHref="/ops/notices" />
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-xl p-2 text-white/85 hover:bg-white/10 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Operations Navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition md:py-2 ${
                  active
                    ? 'bg-kisahomi-gold font-bold text-kisahomi-ink shadow-sm'
                    : 'text-kisahomi-cream/90 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-5 space-y-1.5 border-t border-white/15 pt-4">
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
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-kisahomi-gold hover:bg-white/10"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Public Site
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-kisahomi-cream/85 hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-kisahomi-cream">
      {/* Desktop Pinned Full-Height Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-kisahomi-forest/15 bg-kisahomi-forest p-4 text-kisahomi-cream md:flex print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Hamburger Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[82%] max-w-xs flex-col justify-between overflow-y-auto bg-kisahomi-forest p-4 text-kisahomi-cream shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar with Hamburger Menu */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-kisahomi-forest px-4 py-3 text-white shadow-sm md:hidden print:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Operations Menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white active:bg-white/20"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-serif text-sm font-bold text-white">
                {currentNav?.label || 'KISAHOMI Ops'}
              </p>
              <p className="truncate text-[10px] uppercase tracking-wider text-kisahomi-gold">
                {displayName || 'Operations Hub'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell theme="dark" noticeHref="/ops/notices" />
            <Link
              href="/"
              className="rounded-full border border-kisahomi-gold/50 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-kisahomi-gold"
            >
              Public Site
            </Link>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
