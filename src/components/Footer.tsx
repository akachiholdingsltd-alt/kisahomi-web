'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/ops')) {
    return null;
  }

  return (
    <footer className="border-t border-kisahomi-forest/15 bg-kisahomi-forest text-kisahomi-cream">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-white p-3.5 shadow-sm">
                <img
                  src="/brand/kisahomi-logo.webp"
                  alt="KISAHOMI"
                  className="h-full w-full object-contain"
                />
              </span>
              <div>
                <p className="font-serif text-xl font-bold tracking-wide">KISAHOMI</p>
                <p className="text-xs text-kisahomi-cream/80">
                  Four Counties. One Connected Operation.
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-kisahomi-cream/80">
              Integrated regenerative agriculture, certified organic inputs, soil &amp; Brix
              agronomy, and traceable botanical value chains across Siaya, Kisumu, Homa Bay,
              and Migori Counties — with packaging and distribution in Nairobi.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-kisahomi-cream/85">
              <li><Link href="/about" className="hover:text-kisahomi-gold">About KISAHOMI</Link></li>
              <li><Link href="/services" className="hover:text-kisahomi-gold">Agronomy &amp; Services</Link></li>
              <li><Link href="/shop" className="hover:text-kisahomi-gold">CHIRO Market</Link></li>
              <li><Link href="/partners" className="hover:text-kisahomi-gold">Preferred Partners</Link></li>
              <li><Link href="/academy" className="hover:text-kisahomi-gold">KISAHOMI Academy</Link></li>
              <li><Link href="/trace/KSH-2026-HIB-001" className="hover:text-kisahomi-gold">Scan-to-Soil Passport</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              Hubs &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-kisahomi-cream/85">
              <li>KISAHOMI HQ — Siaya County, Western Kenya</li>
              <li>Migori Aggregation Hub — Uriri, Migori County</li>
              <li>Distribution &amp; Export Hub — Nairobi</li>
              <li><Link href="/contact" className="underline hover:text-kisahomi-gold">Send an Inquiry</Link></li>
              <li><Link href="/login" className="underline hover:text-kisahomi-gold">Staff &amp; Partner Login</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-kisahomi-cream/15 pt-8 sm:flex-row">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-kisahomi-cream/70">
              Powered by
            </span>
            <div className="flex items-center gap-5">
              <img
                src="/brand/akachi-logo.webp"
                alt="Akachi Produce & Supplies"
                className="h-12 w-auto object-contain drop-shadow-sm"
              />
              <span className="h-8 w-px bg-kisahomi-cream/25" aria-hidden="true" />
              <img
                src="/brand/lacamo-logo.webp"
                alt="Lacamo Organics"
                className="h-16 w-auto object-contain drop-shadow-sm"
              />
            </div>
          </div>
          <p className="text-xs text-kisahomi-cream/70">
            &copy; {new Date().getFullYear()} KISAHOMI Integrated Agricultural Operations. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
