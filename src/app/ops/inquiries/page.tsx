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
  created_at: string;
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
        .limit(30),
      supabase
        .from('service_bookings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30),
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
        <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
          Inquiries &amp; Agronomy Bookings
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Unified inbox for Contact page messages and Service requests.
        </p>
      </div>

      {/* Service Bookings */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
          Agronomy &amp; School Farming Bookings ({bookings.length})
        </h2>
        <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Client / School</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">County &amp; Acres</th>
                  <th className="px-4 py-3">Preferred Date</th>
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
                  bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-kisahomi-forest">{b.customer_name}</p>
                        <p className="text-xs text-kisahomi-muted">{b.phone}</p>
                      </td>
                      <td className="px-4 py-3 capitalize">{b.service_type.replaceAll('_', ' ')}</td>
                      <td className="px-4 py-3 text-xs text-kisahomi-muted">
                        {b.county_name || '—'} &bull; {b.acreage ? `${b.acreage} ac` : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">{b.preferred_date || 'Flexible'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))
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
            inquiries.map((inq) => (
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
                  <span className="rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                    {inq.category.replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="mt-3 text-sm text-kisahomi-ink">{inq.message}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
