'use client';

import { useState } from 'react';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import { MapPin, CheckCircle2, Mail, Building2 } from 'lucide-react';

export default function ContactPage() {
  const [form, setForm] = useState({
    full_name: '',
    organization: '',
    email: '',
    phone: '',
    county_or_country: 'Siaya County',
    category: 'wholesale_produce',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [humanCheck, setHumanCheck] = useState<HumanCheckValue>({ a: 4, b: 3, answer: '', honeypot: '', verified: false });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, human_check: { a: humanCheck.a, b: humanCheck.b, answer: humanCheck.answer, honeypot: humanCheck.honeypot } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send inquiry.');
      setSubmitted(true);
      setForm({
        full_name: '',
        organization: '',
        email: '',
        phone: '',
        county_or_country: 'Siaya County',
        category: 'wholesale_produce',
        subject: '',
        message: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Contact KISAHOMI
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-kisahomi-forest">
            Let&apos;s Grow Together
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-kisahomi-muted">
            Reach our operations, wholesale, export, and agronomy teams for bulk botanical orders,
            retailer accounts, outgrower partnerships, or Buzzing Safari school enrollment.
          </p>

          <div className="mt-8 space-y-4">
            <div className="kisahomi-card flex items-start gap-4 p-5">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-forest" />
              <div>
                <h2 className="font-serif text-base font-bold text-kisahomi-forest">
                  KISAHOMI HQ — Siaya County
                </h2>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Siaya County, Western Kenya &bull; 30-Acre Processing, Demonstration &amp;
                  Training Site
                </p>
              </div>
            </div>

            <div className="kisahomi-card flex items-start gap-4 p-5">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
              <div>
                <h2 className="font-serif text-base font-bold text-kisahomi-forest">
                  Nairobi Distribution Hub — Ruai
                </h2>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Packaging, retail fulfilment, wholesale dispatch, and export coordination.
                </p>
              </div>
            </div>

            <div className="kisahomi-card flex items-start gap-4 p-5">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-lake" />
              <div>
                <h2 className="font-serif text-base font-bold text-kisahomi-forest">
                  Direct Response Guarantee
                </h2>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Every inquiry routes straight into our Operations Hub inbox for prompt follow-up.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-kisahomi-forest/15 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">Send a Message</h2>

            {submitted && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-4 text-sm text-kisahomi-forest">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
                <div>
                  <p className="font-semibold">Thank you! Your inquiry has been received.</p>
                  <p className="text-xs text-kisahomi-muted">
                    Our team will respond to you shortly.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">
                  Organization / Farm (Optional)
                </label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                  placeholder="+254..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">Inquiry Topic</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm"
                >
                  <option value="wholesale_produce">Wholesale Produce</option>
                  <option value="retailer_account">Retailer Trade Account</option>
                  <option value="farm_inputs_seedlings">Farm Inputs &amp; Seedlings</option>
                  <option value="agronomy_services">Agronomy &amp; Soil Services</option>
                  <option value="academy_training">Academy &amp; Buzzing Safari</option>
                  <option value="outgrower_partnership">Outgrower Partnership</option>
                  <option value="export_eudr">Export &amp; EUDR Sourcing</option>
                  <option value="general">General Inquiry</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-kisahomi-ink">
                  County / Country
                </label>
                <input
                  type="text"
                  value={form.county_or_country}
                  onChange={(e) => setForm({ ...form, county_or_country: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-kisahomi-ink">Subject</label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-kisahomi-ink">Message</label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <HumanCheck onChange={setHumanCheck} />
                <button type="submit" disabled={submitting || !humanCheck.verified} className="kisahomi-btn-primary disabled:opacity-50">
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
