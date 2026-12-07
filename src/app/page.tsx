import Link from 'next/link';
import {
  Sprout,
  ShieldCheck,
  ShoppingBag,
  BookOpen,
  Compass,
  ArrowRight,
  Leaf,
  MapPin,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-kisahomi-forest/10 bg-gradient-to-br from-kisahomi-forest via-[#184b38] to-[#1e5c42] text-kisahomi-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-kisahomi-gold/40 bg-kisahomi-gold/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              <MapPin className="h-3.5 w-3.5" />
              Siaya &bull; Kisumu &bull; Homa Bay &bull; Migori
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Four Counties. One Connected Operation.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-kisahomi-cream/85 sm:text-lg">
              KISAHOMI unites regenerative farming, certified organic inputs, soil &amp; Brix
              agronomy, and traceable botanical harvests across Western Kenya — connecting
              living soils directly to households, retailers, and wholesale buyers.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-6 py-3 text-sm font-bold text-kisahomi-ink transition hover:bg-[#d8aa3e]"
              >
                <ShoppingBag className="h-4 w-4" />
                Explore the Shop
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/30 bg-white/10 px-6 py-3 text-sm font-semibold text-kisahomi-cream transition hover:bg-white/20"
              >
                Book Agronomy Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/trace/KSH-2026-HIB-001"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/25 px-5 py-3 text-sm font-medium text-kisahomi-cream/90 transition hover:bg-white/10"
              >
                <ShieldCheck className="h-4 w-4 text-kisahomi-gold" />
                Sample Scan-to-Soil Passport
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="relative rounded-3xl border border-white/15 bg-white/95 p-6 text-center shadow-2xl">
              <img
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI Emblem"
                className="mx-auto h-72 w-72 object-contain sm:h-80 sm:w-80"
              />
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-kisahomi-forest/10 pt-4 text-left">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    Cultivated
                  </p>
                  <p className="font-serif text-lg font-bold text-kisahomi-forest">6.975 ac</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    HQ Hub
                  </p>
                  <p className="font-serif text-lg font-bold text-kisahomi-forest">30 ac</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    Counties
                  </p>
                  <p className="font-serif text-lg font-bold text-kisahomi-forest">4 + NBO</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              What We Do
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
              Regenerative Value Chains from Soil to Shelf
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-muted">
              Every harvest, seedling, and soil amendment in the KISAHOMI network is backed by
              transparent agronomy, verified soil health testing, and fair community partnerships.
            </p>
          </div>
          <div className="overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-sand/40 shadow-md lg:col-span-7">
            <img
              src="/sections/soil-to-shelf.webp"
              alt="Regenerative Value Chains from Soil to Shelf across Western Kenya"
              className="aspect-video w-full object-contain"
            />
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/shop" className="kisahomi-card group p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-kisahomi-forest/10 text-kisahomi-forest">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
              Dual Storefront
            </h3>
            <p className="mt-2 text-sm text-kisahomi-muted">
              Shop organic fertilizers, foliar sprays, biopesticides, and certified seedlings
              alongside aggregated botanicals, flours, honey, and indigenous vegetables.
            </p>
          </Link>

          <Link href="/services" className="kisahomi-card group p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-kisahomi-leaf/15 text-kisahomi-leaf">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
              Agronomy &amp; Farm Design
            </h3>
            <p className="mt-2 text-sm text-kisahomi-muted">
              Soil testing, surveying, permaculture &amp; syntropic farm design, mechanised land
              preparation, circular apiary systems, and full farm management.
            </p>
          </Link>

          <Link href="/trace/KSH-2026-HIB-001" className="kisahomi-card group p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-kisahomi-gold/20 text-kisahomi-forest">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
              Scan-to-Soil Traceability
            </h3>
            <p className="mt-2 text-sm text-kisahomi-muted">
              Inspect verified soil pH, NPK, organic matter, leaf Brix nutrient density, and
              county origin on every traced KISAHOMI batch.
            </p>
          </Link>

          <Link href="/academy" className="kisahomi-card group p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-kisahomi-lake/15 text-kisahomi-lake">
              <BookOpen className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
              KISAHOMI Academy
            </h3>
            <p className="mt-2 text-sm text-kisahomi-muted">
              Open-access books, research papers, syntropic videos, the Buzzing Safari school
              farming program, and the Luoland Heritage Codex.
            </p>
          </Link>
        </div>
      </section>

      {/* Buzzing Safari & Network Highlight */}
      <section className="border-y border-kisahomi-forest/10 bg-kisahomi-sand/60">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-leaf/15 px-3 py-1 text-xs font-semibold text-kisahomi-forest">
              <Sprout className="h-3.5 w-3.5" />
              Institutional School Farming
            </span>
            <h2 className="mt-3 font-serif text-3xl font-bold text-kisahomi-forest">
              The Buzzing Safari Program
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-muted">
              Piloting at Yala Township Primary School in Gem, Siaya County and designed for
              replication across all four counties, Buzzing Safari equips students with hands-on
              agroecology, beekeeping, soil stewardship, and school nutrition harvests.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/academy" className="kisahomi-btn-primary">
                Learn About Buzzing Safari
              </Link>
              <Link href="/about" className="kisahomi-btn-secondary">
                View Four-County Footprint
              </Link>
            </div>
          </div>

          <div className="kisahomi-card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
              <Leaf className="h-4 w-4" />
              Live Network Footprint
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between border-b border-kisahomi-forest/10 pb-3">
                <div>
                  <p className="font-semibold text-kisahomi-forest">KISAHOMI Farm Sites (Akachi Block)</p>
                  <p className="text-xs text-kisahomi-muted">WPF, Orango&apos;s, Nyar-Kisii &amp; Yala Township Primary</p>
                </div>
                <span className="font-serif text-lg font-bold text-kisahomi-forest">0.875 ac</span>
              </div>
              <div className="flex items-center justify-between border-b border-kisahomi-forest/10 pb-3">
                <div>
                  <p className="font-semibold text-kisahomi-forest">Outgrower Partner Farms</p>
                  <p className="text-xs text-kisahomi-muted">Echo-Fruits &amp; Regina&apos;s (Bondo), Dorcas &amp; Dorothy (Uriri)</p>
                </div>
                <span className="font-serif text-lg font-bold text-kisahomi-forest">6.100 ac</span>
              </div>
              <div className="flex items-center justify-between border-b border-kisahomi-forest/10 pb-3">
                <div>
                  <p className="font-semibold text-kisahomi-leaf">Total Active Cultivated Acreage</p>
                  <p className="text-xs text-kisahomi-muted">Tracked across Siaya &amp; Migori (Kisumu &amp; Homa Bay expanding)</p>
                </div>
                <span className="font-serif text-xl font-bold text-kisahomi-leaf">6.975 ac</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-kisahomi-sand/70 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-kisahomi-forest">KISAHOMI HQ (Ogero, Gem)</p>
                  <p className="text-xs text-kisahomi-muted">Processing, Demonstration &amp; Training Site (Not counted in cultivated totals)</p>
                </div>
                <span className="text-sm font-bold text-kisahomi-muted">30.0 ac</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
