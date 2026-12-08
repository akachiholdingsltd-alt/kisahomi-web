'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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

export default function PreferredPartnersPage() {
  const [isInternalMember, setIsInternalMember] = useState(false);

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => r.json())
      .then((d) => {
        if (d.isInternalMember) setIsInternalMember(true);
      })
      .catch(() => {});
  }, []);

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
              Sign in to automatically unlock 30% off seedlings, 15% off KISAHOMI inputs/services,
              and Preferred Partner discounts.
            </p>
          </div>
          <Link href="/login" className="kisahomi-btn-primary text-xs">
            Sign In to Unlock Member Rates
          </Link>
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PARTNER_CATEGORIES.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="kisahomi-card group flex flex-col overflow-hidden">
              <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                <img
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
                <Link
                  href="/contact"
                  className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-kisahomi-forest hover:text-kisahomi-leaf"
                >
                  Request Partner Referral <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Partner Onboarding CTA */}
      <section className="mt-14 rounded-3xl bg-kisahomi-forest p-8 text-kisahomi-cream sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
              Value-Chain Collaboration
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
              Become a KISAHOMI Preferred Partner
            </h2>
            <p className="mt-2 text-sm text-kisahomi-cream/85">
              Offer discounted insurance, agri-finance, machinery, packaging, logistics, agronomy,
              or veterinary services to our growing four-county network of farmers and schools.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-kisahomi-gold px-6 py-3 text-sm font-bold text-kisahomi-ink hover:bg-[#d8aa3e]"
          >
            Apply as a Partner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
