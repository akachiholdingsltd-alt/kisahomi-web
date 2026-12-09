'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import {
  ShieldCheck,
  Landmark,
  Tractor,
  Package,
  Palette,
  Truck,
  Sprout,
  Stethoscope,
  Award,
  ArrowRight,
  CheckCircle2,
  Handshake,
} from 'lucide-react';

const PARTNER_CATEGORIES = [
  {
    title: 'Agricultural & Livestock Insurance',
    scope: 'Plants & Animals',
    perk: 'Preferential member premiums',
    desc: 'Weather-indexed crop insurance, greenhouse & tree-crop protection, and livestock mortality cover negotiated for KISAHOMI farmers.',
    image: '/partners/insurance.webp',
    icon: ShieldCheck,
  },
  {
    title: 'Agri-Banking & Farm Financial Products',
    scope: 'Credit & Working Capital',
    perk: 'Discounted interest & input credit',
    desc: 'Partner Kenyan banks and SACCOs offering seasonal harvest financing, irrigation asset finance, and direct M-Pesa/Co-op Bank settlement accounts.',
    image: '/partners/banking.webp',
    icon: Landmark,
  },
  {
    title: 'Farm Machinery & Mechanisation',
    scope: 'Land Prep & Processing',
    perk: 'Member-rate tractor & equipment hire',
    desc: 'Conservation rippers, tractors, planters, solar botanical dryers, and milling machinery at negotiated group rates across the four counties.',
    image: '/partners/machinery.webp',
    icon: Tractor,
  },
  {
    title: 'Packaging & Cold-Chain Materials',
    scope: 'Post-Harvest & Retail',
    perk: 'Bulk cooperative pricing',
    desc: 'Food-grade kraft pouches, export cartons, honey jars, vacuum seals, and QR traceability label stock at KISAHOMI network rates.',
    image: '/partners/packaging.webp',
    icon: Package,
  },
  {
    title: 'Branding, Design & Export Compliance',
    scope: 'Market Readiness',
    perk: 'Subsidised compliance & branding',
    desc: 'KEBS certification support, EUDR deforestation-free polygon compliance, retail shelf design, and export documentation partners.',
    image: '/partners/branding.webp',
    icon: Palette,
  },
  {
    title: 'Agricultural Transportation & Logistics',
    scope: 'Four Counties ↔ Nairobi & Export',
    perk: 'Consolidated freight discounts',
    desc: 'Scheduled farm-to-County Aggregation Centre & KISAHOMI HQ runs, Nairobi distribution vans, and refrigerated produce transport.',
    image: '/partners/logistics.webp',
    icon: Truck,
  },
  {
    title: 'Certified Agronomists & Soil Specialists',
    scope: 'Plant Health & Living Soils',
    perk: '15% KISAHOMI Member Discount',
    desc: 'Accredited soil scientists, syntropic farm designers, and crop protection advisors supporting every phase from nursery to harvest.',
    image: '/partners/agronomy.webp',
    icon: Sprout,
  },
  {
    title: 'Veterinarians & Animal Health Practitioners',
    scope: 'Livestock, Apiary & Circular Farms',
    perk: 'Preferred member call-out & vaccine rates',
    desc: 'Licensed Kenyan veterinarians supporting dairy cattle, goats, indigenous poultry, rabbitry units, and apiary health.',
    image: '/partners/veterinary.webp',
    icon: Stethoscope,
  },
];

const COMPREHENSIVE_SERVICE_PROVIDERS = [
  'Crop & Livestock Insurance Provider',
  'Agri-Banking, Microfinance & SACCO Products',
  'Farm Machinery, Tractors & Mechanisation Hire',
  'Irrigation Systems, Boreholes & Solar Water Pumping',
  'Greenhouse, Shade-Net & Farm Structure Construction',
  'Food-Grade Packaging, Bottles, Pouches & Export Cartons',
  'Branding, Label Design & KEBS / EUDR Export Compliance',
  'Agricultural Transport, Cold-Chain & Freight Logistics',
  'Certified Agronomists, Soil & Leaf Testing Laboratories',
  'Licensed Veterinarians & Animal Health Clinics',
  'Animal Feeds, Mineral Supplements & Dairy Nutrition',
  'Artificial Insemination (AI) & Livestock Breeding Services',
  'Apiary, Beehives & Beekeeping Equipment Suppliers',
  'Organic Fertilisers, Vermicompost, Biochar & Bio-Pesticides',
  'Certified Seeds, Grafted Fruit Trees & Tissue Culture Nurseries',
  'Solar Dryers, Milling & Agro-Processing Machinery',
  'Cold Storage, Packhouses & Grain/Botanical Warehousing',
  'Agri-Tech, Drone Mapping, GPS Surveying & Farm Software',
  'Commodity Off-Takers, Export Brokers & Retail Chains',
  'Biogas, Waste-to-Compost & Circular Farm Technology',
  'Agricultural Legal, Land Surveying & Valuation Services',
  'Agricultural Training, Extension & Research Institutions',
];

export default function PreferredPartnersPage() {
  const [isInternalMember, setIsInternalMember] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    provider_category: COMPREHENSIVE_SERVICE_PROVIDERS[0],
    value_chain_scope: 'Both Plants & Animals',
    coverage_area: 'Four KISAHOMI Counties (Siaya, Kisumu, Homa Bay, Migori)',
    member_discount_offer: '15% Member Discount',
    details: '',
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

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => r.json())
      .then((d) => {
        if (d.isInternalMember) setIsInternalMember(true);
      })
      .catch(() => {});
  }, []);

  async function handlePartnerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: partnerForm.contact_name,
          organization: partnerForm.company_name,
          email: partnerForm.email,
          phone: partnerForm.phone,
          county_or_country: partnerForm.coverage_area,
          category: 'general',
          subject: `Preferred Partner Application: ${partnerForm.provider_category}`,
          message: [
            `Service Provider Category: ${partnerForm.provider_category}`,
            `Value-Chain Scope: ${partnerForm.value_chain_scope}`,
            `Coverage Area: ${partnerForm.coverage_area}`,
            `Proposed Member Benefit / Discount: ${partnerForm.member_discount_offer}`,
            partnerForm.details ? `Service Details: ${partnerForm.details}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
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
        setError(data.error || 'Could not submit partner application.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Network error submitting application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          KISAHOMI Value-Chain Ecosystem
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-kisahomi-forest">
          Preferred Partners &amp; Member Benefits
        </h1>
        <p className="mt-3 text-base leading-relaxed text-kisahomi-muted">
          We partner with trusted institutions across the entire Kenyan agricultural value chain
          for both <strong>plants and animals</strong>—so verified KISAHOMI network farmers unlock
          discounted rates on insurance, banking, machinery, packaging, branding, transport,
          agronomy, and veterinary care.
        </p>
      </div>

      {isInternalMember ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest px-5 py-4 text-sm text-kisahomi-cream">
          <Award className="h-5 w-5 shrink-0 text-kisahomi-gold" />
          <div>
            <p className="font-bold text-kisahomi-gold">
              Internal KISAHOMI Network Member Verified
            </p>
            <p className="text-xs text-kisahomi-cream/85">
              You automatically receive <strong>30% OFF all seedlings</strong>,{' '}
              <strong>15% OFF KISAHOMI products, inputs &amp; services</strong>, plus access to
              all Preferred Partner member rates below.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-sand/65 px-5 py-4 text-sm">
          <div>
            <p className="font-bold text-kisahomi-forest">
              Are you a KISAHOMI Network Farmer or Staff Member?
            </p>
            <p className="text-xs text-kisahomi-muted">
              Sign in or sign up—our platform automatically recognizes your role and onboarding
              tier by email to unlock 30% off seedlings, 15% off KISAHOMI inputs/services, and
              Preferred Partner discounts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/login" className="kisahomi-btn-primary text-xs">
              Sign In
            </Link>
            <Link href="/signup" className="kisahomi-btn-secondary text-xs">
              Sign Up / Apply
            </Link>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PARTNER_CATEGORIES.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="kisahomi-card group flex flex-col overflow-hidden">
              <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                <img loading="lazy" decoding="async"
                  src={p.image}
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kisahomi-forest shadow-sm">
                  {p.scope}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-2 text-kisahomi-leaf">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-[11px] font-bold">{p.perk}</span>
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-bold leading-snug text-kisahomi-forest">
                    {p.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{p.desc}</p>
                </div>
                <a
                  href="#apply-partner"
                  className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-kisahomi-forest hover:text-kisahomi-leaf"
                >
                  Request Partner Referral <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comprehensive Become a Preferred Partner Application Form */}
      <section
        id="apply-partner"
        className="mt-14 overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-white shadow-sm"
      >
        <div className="bg-kisahomi-forest p-8 text-kisahomi-cream sm:p-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
            <Handshake className="h-4 w-4" />
            Value-Chain Collaboration
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            Become a KISAHOMI Preferred Partner
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-kisahomi-cream/85">
            Offer discounted insurance, agri-finance, machinery, packaging, logistics, agronomy,
            veterinary, or any specialized agricultural service across plants and animals to our
            growing four-county network of farmers and schools.
          </p>
        </div>

        <div className="p-6 sm:p-10">
          {submitted ? (
            <div className="flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-5 text-sm text-kisahomi-forest">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
              <div>
                <p className="font-bold">Preferred Partner Application Received!</p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Thank you, <strong>{partnerForm.company_name}</strong> ({partnerForm.provider_category}).
                  Our Operations team will review your member discount proposal and respond shortly.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePartnerSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Organization / Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerForm.company_name}
                    onChange={(e) => setPartnerForm({ ...partnerForm, company_name: e.target.value })}
                    placeholder="e.g. Lake Basin Agri-Insurance Ltd"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Primary Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerForm.contact_name}
                    onChange={(e) => setPartnerForm({ ...partnerForm, contact_name: e.target.value })}
                    placeholder="Full Name & Title"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={partnerForm.email}
                    onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                    placeholder="partnerships@company.co.ke"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={partnerForm.phone}
                    onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                    placeholder="+254 7XX XXX XXX"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-kisahomi-forest">
                  Agricultural Service Provider Category (22 Value-Chain Categories) *
                </label>
                <select
                  value={partnerForm.provider_category}
                  onChange={(e) =>
                    setPartnerForm({ ...partnerForm, provider_category: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2.5 text-xs font-semibold"
                >
                  {COMPREHENSIVE_SERVICE_PROVIDERS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Value-Chain Scope *
                  </label>
                  <select
                    value={partnerForm.value_chain_scope}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, value_chain_scope: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Both Plants & Animals">Both Plants &amp; Animals</option>
                    <option value="Plants & Crops Only">Plants &amp; Crops Only</option>
                    <option value="Livestock, Apiary & Animals Only">
                      Livestock, Apiary &amp; Animals Only
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Service Coverage Area *
                  </label>
                  <select
                    value={partnerForm.coverage_area}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, coverage_area: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Four KISAHOMI Counties (Siaya, Kisumu, Homa Bay, Migori)">
                      Four KISAHOMI Counties
                    </option>
                    <option value="All 47 Kenya Counties (Nationwide)">
                      All 47 Kenya Counties (Nationwide)
                    </option>
                    <option value="Western Kenya & Nairobi Corridor">
                      Western Kenya &amp; Nairobi Corridor
                    </option>
                    <option value="East Africa / Export Markets">
                      East Africa / Export Markets
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-kisahomi-forest">
                    Proposed KISAHOMI Member Discount *
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerForm.member_discount_offer}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, member_discount_offer: e.target.value })
                    }
                    placeholder="e.g. 15% off / Preferential rates"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-kisahomi-forest">
                  Describe Your Services &amp; How Members Benefit *
                </label>
                <textarea
                  rows={3}
                  required
                  value={partnerForm.details}
                  onChange={(e) => setPartnerForm({ ...partnerForm, details: e.target.value })}
                  placeholder="Share your service offerings, turnaround times, accreditation (e.g. IRA, CBK, KVB, KEBS), and member rate structure..."
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>

              <HumanCheck onChange={setHumanCheck} />

              <button
                type="submit"
                disabled={submitting || !humanCheck.verified}
                className="kisahomi-btn-primary py-3 disabled:opacity-50"
              >
                {submitting ? 'Submitting Partner Application...' : 'Submit Preferred Partner Application'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
