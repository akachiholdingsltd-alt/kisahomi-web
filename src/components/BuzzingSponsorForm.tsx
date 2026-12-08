'use client';

import { useState } from 'react';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import { CheckCircle2, HeartHandshake } from 'lucide-react';

export default function BuzzingSponsorForm() {
  const [form, setForm] = useState({
    full_name: '',
    organization: '',
    email: '',
    phone: '',
    partner_role: 'Corporate / NGO Sponsor',
    county: 'Siaya County',
    school_level: 'Primary School',
    sponsorship_scope: 'Full Cohort Sponsorship (All 3 Phases & 5 Modules)',
    school_count: '1 School',
    preferred_term: 'Term 1 Intake',
    notes: '',
  });
  const [humanCheck, setHumanCheck] = useState<HumanCheckValue>({
    a: 4,
    b: 3,
    answer: '',
    honeypot: '',
    verified: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const subject = `Buzzing Safari Sponsorship: ${form.sponsorship_scope} (${form.county})`;
      const message = [
        `Partnership Role: ${form.partner_role}`,
        `Target County: ${form.county}`,
        `School Level: ${form.school_level}`,
        `Sponsorship Scope: ${form.sponsorship_scope}`,
        `Number of Schools: ${form.school_count}`,
        `Preferred Intake: ${form.preferred_term}`,
        form.notes ? `Additional Notes: ${form.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name,
          organization: form.organization,
          email: form.email,
          phone: form.phone,
          county_or_country: form.county,
          category: 'academy_training',
          subject,
          message,
          human_check: {
            a: humanCheck.a,
            b: humanCheck.b,
            answer: humanCheck.answer,
            honeypot: humanCheck.honeypot,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit sponsorship inquiry.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Network error submitting sponsorship request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="sponsor" className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="kisahomi-card overflow-hidden">
        <div className="bg-kisahomi-forest px-6 py-6 text-kisahomi-cream sm:px-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
            <HeartHandshake className="h-4 w-4" />
            Partner or Sponsor a Buzzing Safari Cohort
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            Bring Living Classrooms to Western Kenya Schools
          </h2>
          <p className="mt-1.5 text-xs text-kisahomi-cream/85 sm:text-sm">
            Choose a county, school level, and whether you would like to sponsor a full school
            cohort or a specific curriculum module. Our Operations &amp; Academy desk will send a
            tailored impact budget within 24 hours.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {submitted ? (
            <div className="flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-5 text-sm text-kisahomi-forest">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
              <div>
                <p className="font-bold">Thank you for partnering with Buzzing Safari!</p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Your sponsorship request for <strong>{form.sponsorship_scope}</strong> in{' '}
                  <strong>{form.county}</strong> ({form.school_level}) has been logged in our
                  Operations inbox. We will reach out shortly.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="e.g. Dr. Grace Achieng"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Organization / School / Individual
                  </label>
                  <input
                    type="text"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    placeholder="Company, Foundation, School or Self"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@organization.org"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+254 7XX XXX XXX"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Target County *</label>
                  <select
                    value={form.county}
                    onChange={(e) => setForm({ ...form, county: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Siaya County">Siaya County</option>
                    <option value="Kisumu County">Kisumu County</option>
                    <option value="Homa Bay County">Homa Bay County</option>
                    <option value="Migori County">Migori County</option>
                    <option value="All Four KISAHOMI Counties">All Four KISAHOMI Counties</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">School Level *</label>
                  <select
                    value={form.school_level}
                    onChange={(e) => setForm({ ...form, school_level: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Primary School">Primary School</option>
                    <option value="Junior Secondary School (JSS)">Junior Secondary School (JSS)</option>
                    <option value="Senior Secondary School">Senior Secondary School</option>
                    <option value="Mixed Primary & Secondary">Mixed Primary &amp; Secondary</option>
                    <option value="Community / Vocational Institution">Community / Vocational</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Partnership Role *</label>
                  <select
                    value={form.partner_role}
                    onChange={(e) => setForm({ ...form, partner_role: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Corporate / NGO Sponsor">Corporate / NGO Sponsor</option>
                    <option value="Individual / Diaspora Sponsor">Individual / Diaspora Sponsor</option>
                    <option value="School Principal / Board Partner">School Principal / Board</option>
                    <option value="County Government / Education Partner">County / Education Partner</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-kisahomi-forest">
                  Sponsorship Type (Full Cohort or Specific Module) *
                </label>
                <select
                  value={form.sponsorship_scope}
                  onChange={(e) => setForm({ ...form, sponsorship_scope: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2.5 text-xs font-semibold"
                >
                  <option value="Full Cohort Sponsorship (All 3 Phases & 5 Modules)">
                    Full Cohort Sponsorship (All 3 Phases &amp; 5 Modules)
                  </option>
                  <option value="Sponsor Module 01 — Sustainable Vegetable Production & Indigenous Greens">
                    Sponsor Module 01 — Sustainable Vegetable Production &amp; Indigenous Greens
                  </option>
                  <option value="Sponsor Module 02 — Apiculture, Pollination Ecology & Safe Hive Stewardship">
                    Sponsor Module 02 — Apiculture, Pollination Ecology &amp; Safe Hive Stewardship
                  </option>
                  <option value="Sponsor Module 03 — Living Soils, Composting & Biochar Making">
                    Sponsor Module 03 — Living Soils, Composting &amp; Biochar Making
                  </option>
                  <option value="Sponsor Module 04 — Water Harvesting & Syntropic School Food Forests">
                    Sponsor Module 04 — Water Harvesting &amp; Syntropic School Food Forests
                  </option>
                  <option value="Sponsor Module 05 — Youth Agribusiness, Record-Keeping & Nutrition">
                    Sponsor Module 05 — Youth Agribusiness, Record-Keeping &amp; Nutrition
                  </option>
                  <option value="Sponsor Tools, Seedlings & Beehives Only">
                    Sponsor Tools, Seedlings &amp; Beehives Only
                  </option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Number of Schools to Support
                  </label>
                  <select
                    value={form.school_count}
                    onChange={(e) => setForm({ ...form, school_count: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="1 School">1 School (Pilot Cohort)</option>
                    <option value="2–5 Schools">2–5 Schools (Sub-County Cluster)</option>
                    <option value="6–10 Schools">6–10 Schools (County Cohort)</option>
                    <option value="10+ Schools">10+ Schools (Multi-County Impact)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Preferred School Term / Intake
                  </label>
                  <select
                    value={form.preferred_term}
                    onChange={(e) => setForm({ ...form, preferred_term: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Term 1 Intake">Term 1 Intake (Jan–Apr)</option>
                    <option value="Term 2 Intake">Term 2 Intake (May–Aug)</option>
                    <option value="Term 3 Intake">Term 3 Intake (Sep–Nov)</option>
                    <option value="Flexible / Immediate">Flexible / Immediate Start</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-kisahomi-forest">
                  Specific School Name or Additional Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Share a preferred school name, branding/CSR goals, or questions..."
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>

              <HumanCheck onChange={setHumanCheck} />

              <button
                type="submit"
                disabled={submitting || !humanCheck.verified}
                className="kisahomi-btn-primary w-full py-3 disabled:opacity-50"
              >
                {submitting ? 'Submitting Partnership Request...' : 'Submit Buzzing Safari Sponsorship Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
