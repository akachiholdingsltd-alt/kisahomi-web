'use client';

import { useEffect, useState } from 'react';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import { SERVICE_MEDIA, proxiedImage } from '@/lib/shop-media';
import { KENYA_47_COUNTIES } from '@/lib/kenya-counties';
import SafeMediaImage from '@/components/SafeMediaImage';
import { CheckCircle2, Compass, Sprout, FlaskConical, Tractor, School, Wrench } from 'lucide-react';

const SERVICES = [
  {
    code: 'soil_test',
    title: 'Soil Testing & Brix Diagnostics',
    summary: 'Comprehensive field testing for pH, NPK, electrical conductivity, organic matter, moisture, and leaf Brix nutrient density with actionable regenerative amendment plans.',
    icon: FlaskConical,
  },
  {
    code: 'surveying',
    title: 'Farm Surveying & GPS Mapping',
    summary: 'Contour mapping, boundary demarcation, drainage planning, and EUDR-ready GeoJSON farm polygon recording.',
    icon: Compass,
  },
  {
    code: 'farm_design',
    title: 'Permaculture & Syntropic Farm Design',
    summary: 'Custom multi-strata agroforestry blueprints integrating water harvesting, pollinator corridors, and high-value botanicals.',
    icon: Sprout,
  },
  {
    code: 'training_permaculture',
    title: 'Permaculture & Regenerative Training',
    summary: 'Practical workshops at KISAHOMI HQ or on-farm covering composting, vermiculture, biochar, and living soils.',
    icon: Sprout,
  },
  {
    code: 'training_syntropic_regenerative',
    title: 'Syntropic Agroforestry Intensive',
    summary: 'Hands-on training on natural succession, strategic biomass pruning, and soil restoration without synthetic chemicals.',
    icon: Sprout,
  },
  {
    code: 'crop_advisory',
    title: 'Crop Advisory (Indigenous Veg, Moringa, Hibiscus, Lemongrass)',
    summary: 'Season-long agronomic guidance for high-Brix indigenous vegetables, hibiscus, moringa, lemongrass, and tree crops.',
    icon: Wrench,
  },
  {
    code: 'mechanised_land_prep',
    title: 'Mechanised Land Preparation',
    summary: 'Conservation-minded land clearing, ripping, and bed preparation tailored for smallholder and commercial blocks.',
    icon: Tractor,
  },
  {
    code: 'circular_apiary',
    title: 'Circular Farming & Apiary Systems',
    summary: 'Integrated bees, red-worm vermicomposting, rabbitry, and organic waste loops modeled on Lacamo Organics.',
    icon: Sprout,
  },
  {
    code: 'farm_management',
    title: 'Full Farm Management',
    summary: 'Turnkey supervision, labour scheduling, input supply, and harvest aggregation under KISAHOMI production standards.',
    icon: Wrench,
  },
  {
    code: 'buzzing_safari_school',
    title: 'Buzzing Safari — Institutional School Farming',
    summary: 'Replicable 3-phase, 5-module school agroecology and beekeeping program for primary and secondary schools across the four counties.',
    icon: School,
  },
];

export default function ServicesPage() {
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    email: '',
    service_type: 'soil_test',
    county_name: 'Siaya',
    acreage: '1',
    preferred_date: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [humanCheck, setHumanCheck] = useState<HumanCheckValue>({ a: 4, b: 3, answer: '', honeypot: '', verified: false });
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInternalMember, setIsInternalMember] = useState(false);

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => r.json())
      .then((d) => {
        if (d.isInternalMember) setIsInternalMember(true);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/services/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          acreage: form.acreage ? Number(form.acreage) : undefined,
        human_check: { a: humanCheck.a, b: humanCheck.b, answer: humanCheck.answer, honeypot: humanCheck.honeypot },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit service booking.');
      setSubmittedRef(data.bookingId || 'Confirmed');
      setForm({
        customer_name: '',
        phone: '',
        email: '',
        service_type: 'soil_test',
        county_name: 'Siaya',
        acreage: '1',
        preferred_date: '',
        notes: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Field &amp; Advisory Services
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-kisahomi-forest">
            Regenerative Agronomy, Surveying &amp; School Farming
          </h1>
          <p className="mt-3 text-base text-kisahomi-muted">
            Whether you are establishing a quarter-acre botanical block, transitioning to syntropic
            agroforestry, or launching Buzzing Safari at a school, our production and analytics teams
            work alongside you from soil test to harvest.
          </p>
        </div>
        <div className="overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-sand/40 shadow-md lg:col-span-7">
          <img
            src="/sections/field-advisory.webp"
            alt="KISAHOMI agronomists conducting soil testing and farm advisory in Western Kenya"
            className="aspect-video w-full object-contain"
          />
        </div>
      </div>

      {isInternalMember && (
        <div className="mt-6 rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-forest px-5 py-3.5 text-sm text-kisahomi-cream">
          <strong className="text-kisahomi-gold">Internal KISAHOMI Farmer Member Active:</strong>{' '}
          You automatically receive <strong>15% OFF all KISAHOMI agronomy, surveying, design, and training services</strong>.
        </div>
      )}

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((svc) => {
          const Icon = svc.icon;
          const media = SERVICE_MEDIA[svc.code];
          return (
            <div key={svc.code} className="kisahomi-card flex flex-col justify-between overflow-hidden">
              <div>
                <div className="relative flex h-48 w-full items-center justify-center overflow-hidden bg-[#f9f6ef] p-2.5">
                  <SafeMediaImage
                    src={media ? proxiedImage(media.url) : '/sections/field-advisory.webp'}
                    alt={svc.title}
                    className="max-h-full max-w-full rounded-xl object-contain"
                  />
                  <div className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white/95 text-kisahomi-forest shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="p-5 pb-2">
                  <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
                    {svc.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{svc.summary}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, service_type: svc.code }));
                    document.getElementById('book-service')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left text-xs font-bold uppercase tracking-wider text-kisahomi-leaf hover:text-kisahomi-forest"
                >
                  Request this service &rarr;
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Booking Form */}
      <section id="book-service" className="mt-16 rounded-3xl border border-kisahomi-forest/15 bg-white p-6 shadow-sm sm:p-10">
        <div className="max-w-2xl">
          <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
            Book an Agronomy Visit or Training
          </h2>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Submit your farm or institution details and our operations team will follow up with
            scheduling and a tailored workplan.
          </p>
        </div>

        {submittedRef && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-4 text-sm text-kisahomi-forest">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
            <div>
              <p className="font-semibold">Service request received.</p>
              <p className="text-xs text-kisahomi-muted">
                Reference: {submittedRef}. Our team will contact you shortly to confirm dates.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-kisahomi-ink">Full Name / School</label>
            <input
              type="text"
              required
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              placeholder="e.g. Jane Otieno or Yala Primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-kisahomi-ink">Phone Number</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              placeholder="+254 7XX XXX XXX"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-kisahomi-ink">Email (Optional)</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-kisahomi-ink">Service Requested</label>
            <select
              value={form.service_type}
              onChange={(e) => setForm({ ...form, service_type: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
            >
              {SERVICES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-kisahomi-ink">County</label>
            <select
              value={form.county_name}
              onChange={(e) => setForm({ ...form, county_name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
            >
              {KENYA_47_COUNTIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-kisahomi-ink">Est. Acreage</label>
              <input
                type="number"
                step="0.125"
                min="0.125"
                value={form.acreage}
                onChange={(e) => setForm({ ...form, acreage: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-kisahomi-ink">Preferred Date</label>
              <input
                type="date"
                value={form.preferred_date}
                onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-kisahomi-ink">
              Farm Location &amp; Notes
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
              placeholder="Share sub-county/ward, target crops, or training goals..."
            />
          </div>

          <div className="sm:col-span-2">
            <HumanCheck onChange={setHumanCheck} />
            <button type="submit" disabled={submitting || !humanCheck.verified} className="kisahomi-btn-primary disabled:opacity-50">
              {submitting ? 'Submitting...' : 'Submit Service Request'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
