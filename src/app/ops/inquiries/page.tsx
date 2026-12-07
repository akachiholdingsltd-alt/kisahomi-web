import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';

interface InquiryRow {
  id: string;
  full_name: string;
  organization: string | null;
  email: string;
  phone: string | null;
  category: string;
  subject: string;
  message: string;
  status: string;
  routed_department?: string | null;
  created_at: string;
}

interface BookingRow {
  id: string;
  customer_name: string;
  phone: string;
  service_type: string;
  county_name: string | null;
  acreage: number | null;
  preferred_date: string | null;
  status: string;
  routed_department?: string | null;
  created_at: string;
}

function getDeptBadge(dept?: string | null, fallbackType?: string) {
  const key = dept || (fallbackType === 'soil_test' ? 'soil_leaf_lab' : 'operations_sales');
  if (key === 'soil_leaf_lab') {
    return {
      label: 'Soil & Leaf Lab (Ops / Production / Analytics)',
      cls: 'bg-emerald-100 text-emerald-900',
    };
  }
  if (key === 'production') {
    return {
      label: 'Production (Mr. Walgwe)',
      cls: 'bg-lime-100 text-lime-900',
    };
  }
  if (key === 'processing_analytics') {
    return {
      label: 'Processing & Analytics (Mr. Audi)',
      cls: 'bg-sky-100 text-sky-900',
    };
  }
  return {
    label: 'Operations & Sales (Ms. Otieno)',
    cls: 'bg-kisahomi-sand text-kisahomi-forest',
  };
}

async function loadInbox() {
  if (!isServerSupabaseConfigured()) {
    return { inquiries: [] as InquiryRow[], bookings: [] as BookingRow[] };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const [inqRes, bookRes] = await Promise.all([
      supabase
        .from('contact_inquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('service_bookings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40),
    ]);
    return {
      inquiries: (inqRes.data as InquiryRow[]) || [],
      bookings: (bookRes.data as BookingRow[]) || [],
    };
  } catch {
    return { inquiries: [], bookings: [] };
  }
}

export default async function OpsInquiriesPage() {
  const { inquiries, bookings } = await loadInbox();

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Operations Intake &amp; Department Triage
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Inquiries, Agronomy Bookings &amp; Routing
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          All incoming inquiries and service bookings land first in Operations (Ms. Otieno) and are
          automatically tagged for the responsible department. Soil &amp; Leaf Test queries may be
          addressed by Operations (Ms. Otieno), Production (Mr. Walgwe), or Data Analytics (Mr. Audi).
        </p>
      </div>

      {/* Routing Policy Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-kisahomi-forest/15 bg-white p-3.5 text-xs">
          <p className="font-bold text-kisahomi-forest">1. Operations Triage</p>
          <p className="mt-0.5 text-kisahomi-muted">Ms. Otieno — All orders, wholesale &amp; general intake</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
          <p className="font-bold text-emerald-900">2. Soil &amp; Leaf Lab Queries</p>
          <p className="mt-0.5 text-emerald-800">Shared desk: Ops, Production, or Data Analytics</p>
        </div>
        <div className="rounded-xl border border-lime-200 bg-lime-50/70 p-3.5 text-xs">
          <p className="font-bold text-lime-900">3. Production &amp; Farms</p>
          <p className="mt-0.5 text-lime-800">Mr. Walgwe — Agronomy, land prep &amp; outgrowers</p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs">
          <p className="font-bold text-sky-900">4. Processing &amp; Export</p>
          <p className="mt-0.5 text-sky-800">Mr. Audi — EUDR traceability &amp; lab analytics</p>
        </div>
      </div>

      {/* Service Bookings */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
          Agronomy, Soil Lab &amp; School Bookings ({bookings.length})
        </h2>
        <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Client / School</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Routed Department</th>
                  <th className="px-4 py-3">County &amp; Acres</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-kisahomi-muted">
                      No service bookings yet.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => {
                    const dept = getDeptBadge(b.routed_department, b.service_type);
                    return (
                      <tr key={b.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-kisahomi-forest">{b.customer_name}</p>
                          <p className="text-xs text-kisahomi-muted">{b.phone}</p>
                        </td>
                        <td className="px-4 py-3 capitalize">{b.service_type.replaceAll('_', ' ')}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dept.cls}`}>
                            {dept.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-kisahomi-muted">
                          {b.county_name || '—'} &bull; {b.acreage ? `${b.acreage} ac` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Contact Inquiries */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
          Contact Inquiries ({inquiries.length})
        </h2>
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="kisahomi-card p-8 text-center text-xs text-kisahomi-muted">
              No contact inquiries yet.
            </div>
          ) : (
            inquiries.map((inq) => {
              const dept = getDeptBadge(inq.routed_department);
              return (
                <div key={inq.id} className="kisahomi-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-base font-bold text-kisahomi-forest">
                        {inq.subject}
                      </h3>
                      <p className="text-xs text-kisahomi-muted">
                        {inq.full_name} {inq.organization ? `(${inq.organization})` : ''} &bull;{' '}
                        {inq.email} {inq.phone ? `• ${inq.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dept.cls}`}>
                        {dept.label}
                      </span>
                      <span className="rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                        {inq.category.replaceAll('_', ' ')}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-kisahomi-ink">{inq.message}</p>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
