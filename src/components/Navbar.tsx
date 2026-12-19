'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { Menu, X, Lock, User, UserPlus, LayoutDashboard, Home } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';

const NAV_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/services', label: 'Services' },
  { href: '/shop', label: 'Shop' },
  { href: '/academy', label: 'Academy' },
  { href: '/partners', label: 'Partners' },
  { href: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [isFarmHand, setIsFarmHand] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      setSignedIn(Boolean(user));
      if (user) {
        fetch('/api/v1/auth/member-status')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.appRole === 'farm_hand' || d?.isFarmHand) {
              setIsFarmHand(true);
              setIsStaff(false);
        setIsFarmHand(false);
            } else if (d?.appRole) {
              setIsStaff(true);
              setIsFarmHand(false);
            }
          })
          .catch(() => {});
      } else {
        setIsStaff(false);
      }
    });
  }, [pathname]);

  if (pathname?.startsWith('/ops') || pathname?.startsWith('/farm-hand')) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-kisahomi-forest/10 bg-kisahomi-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-kisahomi-forest/15 bg-white p-1.5 shadow-sm sm:h-20 sm:w-20 sm:p-3 md:h-24 md:w-24 md:p-3.5">
              <img
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI Integrated Agricultural Operations"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <span className="block font-serif text-base font-bold tracking-wide text-kisahomi-forest sm:text-lg">
                KISAHOMI
              </span>
              <span className="block text-[10px] font-medium tracking-wide text-kisahomi-muted sm:text-[11px]">
                Four Counties. One Connected Operation.
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-kisahomi-forest text-kisahomi-cream'
                      : 'text-kisahomi-ink hover:bg-kisahomi-sand/80 hover:text-kisahomi-forest'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {signedIn ? (
              <div className="ml-2 flex items-center gap-2">
                {isFarmHand ? (
                  <Link
                    href="/farm-hand"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-sm font-semibold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
                  >
                    <User className="h-3.5 w-3.5" />
                    My Farm Portal
                  </Link>
                ) : (
                  <>
                    {!isFarmHand && <NotificationBell theme="light" noticeHref={isStaff ? '/ops/notices' : '/account#notice-board'} />}
                    {isStaff && (
                      <Link
                        href="/ops"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm font-semibold text-kisahomi-forest transition hover:bg-kisahomi-sand/60"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Ops Hub
                      </Link>
                    )}
                    <Link
                      href="/account"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-sm font-semibold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
                    >
                      <User className="h-3.5 w-3.5" />
                      My Account
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className="ml-2 flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm font-semibold text-kisahomi-forest transition hover:border-kisahomi-forest hover:bg-kisahomi-sand/60"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-3.5 py-2 text-sm font-semibold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Sign Up
                </Link>
              </div>
            )}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            {signedIn && !isFarmHand && (
              <NotificationBell theme="light" noticeHref={isStaff ? '/ops/notices' : '/account#notice-board'} />
            )}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-kisahomi-forest/20 bg-white text-kisahomi-forest shadow-xs active:bg-kisahomi-sand"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Slide-Over Hamburger Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-[82%] max-w-xs flex-col justify-between overflow-y-auto bg-kisahomi-forest p-5 text-white shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white p-1.5">
                    <img
                      src="/brand/kisahomi-logo.webp"
                      alt="KISAHOMI"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div>
                    <p className="font-serif text-base font-bold text-white">KISAHOMI</p>
                    <p className="text-[10px] text-kisahomi-gold">Four Counties. One Operation.</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-xl p-2 text-white/85 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-4 flex flex-col gap-1" aria-label="Mobile Primary">
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    pathname === '/'
                      ? 'bg-kisahomi-gold font-bold text-kisahomi-ink'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  <Home className="h-4 w-4" />
                  Home
                </Link>
                {NAV_LINKS.map((item) => {
                  const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-kisahomi-gold font-bold text-kisahomi-ink'
                          : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="mt-6 space-y-2 border-t border-white/15 pt-4">
              {signedIn ? (
                isFarmHand ? (
                  <Link
                    href="/farm-hand"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-kisahomi-gold px-4 py-3 text-sm font-bold text-kisahomi-ink"
                  >
                    <User className="h-4 w-4" />
                    My Farm Portal
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-kisahomi-gold px-4 py-3 text-sm font-bold text-kisahomi-ink"
                    >
                      <User className="h-4 w-4" />
                      My Account
                    </Link>
                    {isStaff && (
                      <Link
                        href="/ops"
                        onClick={() => setOpen(false)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Open Operations Hub
                      </Link>
                    )}
                  </>
                )
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    <Lock className="h-4 w-4" />
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-kisahomi-gold px-3 py-2.5 text-sm font-bold text-kisahomi-ink"
                  >
                    <UserPlus className="h-4 w-4" />
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
