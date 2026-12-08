import Link from 'next/link';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { FALLBACK_SITES, ORG_LEADERSHIP } from '@/lib/fallback-data';
import { ShoppingCart, MapPin, Inbox, Scale, ArrowRight } from 'lucide-react';

async function loadMetrics() {
  if (!isServerSupabaseConfigured()) {
    return { orderCount: 0, inquiryCount: 0, bookingCount: 0 };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const [ordersRes, inquiriesRes, bookingsRes] = await Promise.all([
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('contact_inquiries').select('id', { count: 'exact', head: true }),
      supabase.from('service_bookings').select('id', { count: 'exact', head: true }),
    ]);
    return {
      orderCount: ordersRes.count ?? 0,
      inquiryCount: inquiriesRes.count ?? 0,
      bookingCount: bookingsRes.count ?? 0,
    };
  } catch {
    return { orderCount: 0, inquiryCount: 0, bookingCount: 0 };
  }
}

export default async function OpsOverviewPage() {
  const metrics = await loadMetrics();
  const cultivated = FALLBACK_SITES.filter((s) => s.include_in_cultivated_totals);
  const totalCultivated = cultivated.reduce((sum, s) => sum + (s.acreage ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Unified Entity Dashboard (Akachi &times; Lacamo)
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Operations Hub Overview
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Full cross-network transparency across production, outgrowers, storefront orders, and
          joint commercial settlements.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-kisahomi-leaf/40 bg-kisahomi-forest p-5 text-white shadow-md">
          <p className="text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
            Live Total Cultivated Acreage
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-white">
            {totalCultivated.toFixed(3)} Acres
          </p>
          <p className="mt-1 text-xs font-medium text-white/95">
            0.875 Acres Core Block + 6.100 Acres Outgrowers
          </p>
        </div>

        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            KISAHOMI HQ &amp; Siaya Hub
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">30.0 ac</p>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Main HQ + Siaya County Aggregation Centre (Excluded from cultivated)
          </p>
        </div>

        <Link href="/ops/orders" className="kisahomi-card p-5 hover:border-kisahomi-forest/30">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Storefront Orders
            </p>
            <ShoppingCart className="h-4 w-4 text-kisahomi-leaf" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            {metrics.orderCount}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-kisahomi-leaf">
            Open Live Order Desk <ArrowRight className="h-3 w-3" />
          </p>
        </Link>

        <Link href="/ops/inquiries" className="kisahomi-card p-5 hover:border-kisahomi-forest/30">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Inquiries &amp; Bookings
            </p>
            <Inbox className="h-4 w-4 text-kisahomi-lake" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            {metrics.inquiryCount + metrics.bookingCount}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-kisahomi-lake">
            {metrics.inquiryCount} inquiries &bull; {metrics.bookingCount} bookings
          </p>
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/ops/sites" className="kisahomi-card flex items-start gap-4 p-5">
          <MapPin className="mt-0.5 h-5 w-5 text-kisahomi-forest" />
          <div>
            <h2 className="font-serif text-base font-bold text-kisahomi-forest">
              Sites, Managers &amp; Buzzing Safari
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              View Akachi Block sub-outgrowers, outgrower farms, and Yala Township Primary School.
            </p>
          </div>
        </Link>

        <Link href="/ops/orders" className="kisahomi-card flex items-start gap-4 p-5">
          <ShoppingCart className="mt-0.5 h-5 w-5 text-kisahomi-leaf" />
          <div>
            <h2 className="font-serif text-base font-bold text-kisahomi-forest">
              Real-Time Order Fulfilment
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Track Consumer, Retailer, and Wholesaler orders live and update dispatch status.
            </p>
          </div>
        </Link>

        <Link href="/ops/governance" className="kisahomi-card flex items-start gap-4 p-5">
          <Scale className="mt-0.5 h-5 w-5 text-kisahomi-gold" />
          <div>
            <h2 className="font-serif text-base font-bold text-kisahomi-forest">
              Dual-Mode Profit Sharing
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Calculate and log 50/50 KISAHOMI Network splits and 60/40 External Channel settlements.
            </p>
          </div>
        </Link>
      </div>

      {/* Leadership Snapshot */}
      <section className="rounded-2xl border border-kisahomi-forest/15 bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
          Executive &amp; Operational Structure
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {ORG_LEADERSHIP.map((item) => (
            <div key={item.tier} className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                {item.tier}
              </p>
              <p className="mt-1 font-serif text-base font-bold text-kisahomi-forest">
                {item.lead}
              </p>
              <p className="mt-1 text-xs text-kisahomi-muted">{item.scope}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
