'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { Menu, X, Lock, User, UserPlus } from 'lucide-react';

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

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setSignedIn(Boolean(data.user));
    });
  }, [pathname]);

  if (pathname?.startsWith('/ops')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-kisahomi-forest/10 bg-kisahomi-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-kisahomi-forest/15 bg-white p-3 shadow-sm sm:h-24 sm:w-24 sm:p-3.5">
            <img
              src="/brand/kisahomi-logo.webp"
              alt="KISAHOMI Integrated Agricultural Operations"
              className="h-full w-full object-contain"
            />
          </span>
          <div>
            <span className="block font-serif text-lg font-bold tracking-wide text-kisahomi-forest">
              KISAHOMI
            </span>
            <span className="hidden text-[11px] font-medium tracking-wide text-kisahomi-muted sm:block">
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
            <Link
              href="/account"
              className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-sm font-semibold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
            >
              <User className="h-3.5 w-3.5" />
              My Account
            </Link>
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

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg p-2 text-kisahomi-forest hover:bg-kisahomi-sand md:hidden"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-kisahomi-forest/10 bg-kisahomi-cream px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-kisahomi-ink hover:bg-kisahomi-sand"
              >
                {item.label}
              </Link>
            ))}
            {signedIn ? (
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-kisahomi-forest px-4 py-2.5 text-sm font-semibold text-kisahomi-cream"
              >
                <User className="h-4 w-4" />
                My Account
              </Link>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm font-semibold text-kisahomi-forest"
                >
                  <Lock className="h-4 w-4" />
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2.5 text-sm font-semibold text-kisahomi-cream"
                >
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
