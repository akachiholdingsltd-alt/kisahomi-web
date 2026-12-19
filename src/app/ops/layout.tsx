'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { performFullSignOut } from '@/lib/signout';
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
  Handshake,
  Eye,
  ChevronDown,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';

const OPS_NAV_GROUPS = [
  {
    id: 'command',
    label: 'Command & Comms',
    items: [
      { href: '/ops', label: 'Overview', icon: LayoutDashboard },
      { href: '/ops/notices', label: 'Notice Board & Calendar', icon: Megaphone },
      { href: '/ops/inquiries', label: 'Ops Inbox & Routing', icon: Inbox },
      { href: '/ops/partners', label: 'Partner Centre', icon: Handshake },
    ],
  },
  {
    id: 'farms',
    label: 'Farms & Production',
    items: [
      { href: '/ops/sites', label: 'Sites, Outgrowers & Hands', icon: MapPin },
      { href: '/ops/farmer-journey', label: 'Farmer Stages & Spend', icon: TrendingUp },
      { href: '/ops/inventory', label: 'Inventory & Daily Log', icon: Boxes },
      { href: '/ops/field', label: 'Field & Soil Lab', icon: FlaskConical },
      { href: '/ops/livestock', label: 'Livestock & Circular', icon: Bug },
      { href: '/ops/documents', label: 'Farmer Documents', icon: FileText },
    ],
  },
  {
    id: 'supply',
    label: 'Aggregation & Supply',
    items: [
      { href: '/ops/aggregation', label: 'Aggregation Centres', icon: Truck },
      { href: '/ops/dispatch', label: 'GPS Transport & Dispatch', icon: Navigation },
      { href: '/ops/processing', label: 'HQ Processing', icon: Factory },
      { href: '/ops/traceability', label: 'QR Traceability', icon: QrCode },
    ],
  },
  {
    id: 'commerce',
    label: 'Sales, Finance & JSC',
    items: [
      { href: '/ops/orders', label: 'Live Orders', icon: ShoppingCart },
      { href: '/ops/catalog', label: 'Catalog & Coupons', icon: Tag },
      { href: '/ops/payouts', label: 'Farmer Payouts', icon: Wallet },
      { href: '/ops/finance', label: 'Finance & Costing', icon: Receipt },
      { href: '/ops/governance', label: 'Profit Share & JSC', icon: Scale },
    ],
  },
  {
    id: 'admin',
    label: 'Admin & Security',
    items: [
      { href: '/ops/team', label: 'Team & Roles', icon: Shield },
      { href: '/ops/preview', label: 'Preview User View', icon: Eye },
      { href: '/ops/audit', label: 'Security & Audit', icon: ShieldAlert },
    ],
  },
];

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [appRole, setAppRole] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    command: true,
    farms: true,
  });

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.appRole === 'farm_hand' || d?.isFarmHand) {
          window.location.href = '/farm-hand';
          return;
        }
        if (d?.appRole) setAppRole(d.appRole);
        if (d?.displayName) setDisplayName(d.displayName);
      })
      .catch(() => {});
  }, []);

  // Auto-open the group containing the current active route & close mobile drawer
  useEffect(() => {
    setMobileMenuOpen(false);
    const activeGroup = OPS_NAV_GROUPS.find((g) => g.items.some((i) => i.href === pathname));
    if (activeGroup) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
  }, [pathname]);

  const visibleGroups = OPS_NAV_GROUPS.map((group) => ({
    ...group,
    items: appRole ? group.items.filter((item) => canAccessOpsRoute(appRole, item.href)) : group.items,
  })).filter((g) => g.items.length > 0);

  const allVisibleItems = visibleGroups.flatMap((g) => g.items);
  const currentNav = allVisibleItems.find((item) => item.href === pathname);

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleSignOut() {
    setMobileMenuOpen(false);
    await performFullSignOut('/login?signed_out=1');
  }

  const sidebarContent = (
    <>
      <div>
        <div className="flex items-center justify-between pb-4">
          <Link href="/ops" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-2 shadow-sm md:h-14 md:w-14 md:p-2">
              <img
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="font-serif text-base font-bold tracking-wide text-white">KISAHOMI Ops</p>
              <p className="text-[11px] capitalize text-kisahomi-gold">
                {appRole ? appRole.replaceAll('_', ' ') : 'Command Centre'}
              </p>
            </div>
          </Link>

          <div className="hidden md:block">
            <NotificationBell theme="dark" noticeHref="/ops/notices" placement="sidebar" />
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

        <nav className="space-y-2" aria-label="Operations Navigation">
          {visibleGroups.map((group) => {
            const isOpen = Boolean(openGroups[group.id]);
            const hasActive = group.items.some((i) => i.href === pathname);
            return (
              <div key={group.id} className="rounded-xl bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider transition ${
                    hasActive ? 'text-kisahomi-gold' : 'text-kisahomi-cream/75 hover:text-white'
                  }`}
                >
                  <span>{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
                {isOpen && (
                  <div className="mt-0.5 space-y-0.5 pb-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                            active
                              ? 'bg-kisahomi-gold font-bold text-kisahomi-ink shadow-sm'
                              : 'text-kisahomi-cream/90 hover:bg-white/10'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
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
