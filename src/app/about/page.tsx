import Link from 'next/link';
import {
  MapPin,
  Building2,
  Sprout,
  Truck,
  ShieldCheck,
  Globe2,
  FlaskConical,
  ArrowRight,
  CheckCircle2,
  School,
} from 'lucide-react';

export const metadata = {
  title: 'About KISAHOMI — Regenerative East African Agricultural Operations',
  description:
    'KISAHOMI unites regenerative agronomy, living-soil science, county aggregation, and Scan-to-Soil traceability across Western Kenya and Nairobi for local and international markets.',
};

const STRATEGIC_PILLARS = [
  {
    num: '01',
    title: 'Regenerative & Syntropic Agronomy',
    subtitle: 'Living Soils First',
    image: '/about/pillar-soil.webp',
    icon: Sprout,
    body: 'Every KISAHOMI Farm Site is cultivated on living-soil principles—combining vermicompost, biochar, multi-strata agroforestry, and botanical pest stewardship to rebuild soil organic matter while eliminating synthetic chemical residues.',
  },
  {
    num: '02',
    title: 'Laboratory QA & Scan-to-Soil Traceability',
    subtitle: 'Export & EUDR Ready',
    image: '/about/pillar-traceability.webp',
    icon: FlaskConical,
    body: 'From baseline soil NPK and pH diagnostics to pre-harvest Leaf Brix nutrient testing and GPS-verified sourcing polygons, every batch carries a public digital passport engineered for discerning Kenyan and international buyers.',
  },
  {
    num: '03',
    title: 'County Aggregation to Global Fulfilment',
    subtitle: 'Disciplined Cold & Dry Chains',
    image: '/partners/logistics.webp',
    icon: Truck,
    body: 'Produce moves through standardized quality control, digital weighing, and batch logging from KISAHOMI Farm Sites to County Aggregation Centres, KISAHOMI HQ processing, and our Nairobi Distribution & Export Hub.',
  },
  {
    num: '04',
    title: 'Farmer Equity & Youth Stewardship',
    subtitle: 'Shared Prosperity',
    image: '/buzzing/phase-3-harvest.webp',
    icon: School,
    body: 'Verified network farmers unlock automatic seedling and input discounts, preferred value-chain partner rates, and closed-loop payout verification—while Buzzing Safari equips the next generation through living school farms.',
  },
];

const PUBLIC_NETWORK_CLUSTERS = [
  {
    label: 'KISAHOMI FARM SITES — Siaya County',
    category: 'Cultivated Network',
    county: 'Siaya County',
    role: 'Active regenerative production sites including the Buzzing Safari institutional school farming pilot',
    acreage: '5.475 Acres',
    cultivated: true,
  },
  {
    label: 'KISAHOMI FARM SITES — Migori County',
    category: 'Cultivated Network',
    county: 'Migori County (Uriri)',
    role: 'Active regenerative production sites feeding the Migori County Aggregation Centre',
    acreage: '1.500 Acres',
    cultivated: true,
  },
  {
    label: 'Migori County Aggregation Centre (Uriri)',
    category: 'Active Aggregation Hub',
    county: 'Migori County',
    role: 'Receiving, quality control, weighing, data logging, storage & dispatch to KISAHOMI HQ',
    acreage: 'Active Hub',
    cultivated: false,
  },
  {
    label: 'Kisumu & Homa Bay Aggregation Centres',
    category: 'Planned Expansion Hubs',
    county: 'Kisumu & Homa Bay',
    role: 'Upcoming county aggregation hubs — currently vetting & onboarding new partner farms',
    acreage: 'Onboarding',
    cultivated: false,
  },
  {
    label: 'KISAHOMI HQ',
    category: 'Processing & Training Hub',
    county: 'Siaya County',
    role: 'Central processing, soil & leaf lab, demonstration & training hub',
    acreage: 'Central Hub',
    cultivated: false,
  },
  {
    label: 'Nairobi Distribution & Export Hub',
    category: 'Fulfilment Hub',
    county: 'Nairobi County',
    role: 'Final packaging, Kenya online order fulfilment, B2B distribution & international export dispatch',
    acreage: 'Active Hub',
    cultivated: false,
  },
];

const INTERNATIONAL_STANDARDS = [
  '100% Chemical-Free Regenerative Cultivation',
  'Batch-Level Soil NPK, pH & Leaf Brix Verification',
  'Deforestation-Free GPS-Polygon Traceability (EUDR-Ready)',
  'Closed-Loop Digital Farmer Payout Confirmation',
  'Dual-Market Fulfilment: Kenya Domestic & Export Ready',
  'Full Value-Chain Protection Across Plants & Animals',
];

export default function AboutPage() {
  return (
    <div>
      {/* Full-Bleed Executive Hero */}
      <section className="relative overflow-hidden bg-[#0e2a1f] text-kisahomi-cream">
        <img loading="lazy" decoding="async"
          src="/about/hero-basin.webp"
          alt="Sunrise over KISAHOMI regenerative agroforestry landscapes in Western Kenya"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b2219]/95 via-[#133f2f]/80 to-[#0e2a1f]/50" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-kisahomi-gold/45 bg-kisahomi-gold/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
              <Globe2 className="h-3.5 w-3.5" />
              About KISAHOMI &bull; Lake Victoria Basin to Global Markets
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Regenerative East African Agriculture, Engineered for Global Trust.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-kisahomi-cream/90 sm:text-lg">
              KISAHOMI is an integrated Kenyan agricultural enterprise uniting{' '}
              <strong className="text-white">Akachi Produce &amp; Supplies</strong> and{' '}
              <strong className="text-white">Lacamo Organics</strong>. From living soils in Siaya,
              Kisumu, Homa Bay, and Migori Counties to value-added botanicals, seedlings, and
              traceable harvests dispatched through Nairobi, we build resilient, transparent supply
              chains for households, retailers, institutional buyers, and international export
              partners.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-6 py-3 text-sm font-bold text-kisahomi-ink transition hover:bg-[#d8aa3e]"
              >
                Explore CHIRO Marketplace <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/trace/KSH-2026-HIB-001"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <ShieldCheck className="h-4 w-4 text-kisahomi-gold" />
                Inspect Scan-to-Soil Passports
              </Link>
            </div>
          </div>

          {/* Executive Metrics Strip */}
          <div className="mt-14 grid gap-4 border-t border-white/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-widest text-kisahomi-gold">
                Under Cultivation
              </p>
              <p className="mt-1 font-serif text-3xl font-bold text-white">6.975 Acres</p>
              <p className="mt-1 text-xs text-kisahomi-cream/80">Unified KISAHOMI Farm Sites</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-widest text-kisahomi-gold">
                Operating Corridor
              </p>
              <p className="mt-1 font-serif text-3xl font-bold text-white">4 Counties + NBO</p>
              <p className="mt-1 text-xs text-kisahomi-cream/80">
                Siaya, Kisumu, Homa Bay, Migori &amp; Nairobi
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-widest text-kisahomi-gold">
                Quality &amp; Proof
              </p>
              <p className="mt-1 font-serif text-3xl font-bold text-white">Scan-to-Soil</p>
              <p className="mt-1 text-xs text-kisahomi-cream/80">
                Verified Soil NPK, pH &amp; Leaf Brix per batch
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-widest text-kisahomi-gold">
                Export Compliance
              </p>
              <p className="mt-1 font-serif text-3xl font-bold text-white">EUDR-Ready</p>
              <p className="mt-1 text-xs text-kisahomi-cream/80">
                Deforestation-free GPS-verified sourcing
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Founding Enterprise Alliance */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            The Founding Alliance
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest sm:text-4xl">
            Two Complementary Kenyan Enterprises. One Disciplined Standard.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-kisahomi-muted sm:text-base">
            KISAHOMI bridges the gap between smallholder regenerative farming and international
            buyer expectations by combining field-proven nursery and production expertise with
            centralized circular processing, laboratory diagnostics, and digital traceability.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="kisahomi-card flex flex-col gap-5 p-7 sm:flex-row sm:items-center">
            <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl bg-kisahomi-cream p-3">
              <img loading="lazy" decoding="async"
                src="/brand/akachi-logo.webp"
                alt="Akachi Produce & Supplies"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                Field Production &amp; Nurseries
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold text-kisahomi-forest">
                Akachi Produce &amp; Supplies
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">
                Leads regenerative cultivation across KISAHOMI Farm Sites, certified botanical and
                tree-crop nursery propagation, institutional school farming (Buzzing Safari), and
                regional input supply.
              </p>
            </div>
          </div>

          <div className="kisahomi-card flex flex-col gap-5 p-7 sm:flex-row sm:items-center">
            <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl bg-kisahomi-cream p-3">
              <img loading="lazy" decoding="async"
                src="/brand/lacamo-logo.webp"
                alt="Lacamo Organics"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                Circular Processing &amp; Soil Science
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold text-kisahomi-forest">
                Lacamo Organics
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">
                Anchors KISAHOMI HQ circular processing, solar drying, value addition, vermiculture
                and biochar production, soil/Brix analytical diagnostics, and export quality
                documentation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Editorial Pillars */}
      <section className="border-y border-kisahomi-forest/10 bg-kisahomi-sand/45 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              How We Operate
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest sm:text-4xl">
              Four Pillars Built for Local Impact &amp; International Standards
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {STRATEGIC_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="kisahomi-card group flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                    <img loading="lazy" decoding="async"
                      src={pillar.image}
                      alt={pillar.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-kisahomi-forest/95 px-3 py-1 text-xs font-bold text-kisahomi-gold shadow-sm">
                      <Icon className="h-3.5 w-3.5" />
                      {pillar.num} &bull; {pillar.subtitle}
                    </span>
                  </div>
                  <div className="p-6 sm:p-7">
                    <h3 className="font-serif text-2xl font-bold text-kisahomi-forest">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-kisahomi-muted">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Standards & Compliance Assurance Band */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-kisahomi-forest p-8 text-kisahomi-cream shadow-lg sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
                Institutional Assurance
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
                Built for Discerning Buyers, Institutions &amp; Global Partners
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-kisahomi-cream/85">
                Whether sourcing wholesale botanicals for export, retail shelves in Nairobi, or
                partnering on climate-resilient school and farmer programs, KISAHOMI delivers
                verifiable data at every link in the chain.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              {INTERNATIONAL_STANDARDS.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-medium text-white"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-kisahomi-gold" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Unified Four-County Network & Aggregation Footprint */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <MapPin className="h-4 w-4" />
          Four-County Supply Chain &amp; Privacy-Protected Network
        </div>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          KISAHOMI Farm Sites &amp; Regional Aggregation Hubs
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-kisahomi-muted">
          To protect farm owner and manager privacy, all participating farms across our network
          operate publicly as one unified{' '}
          <strong className="text-kisahomi-forest">KISAHOMI FARM SITES</strong> network totaling{' '}
          <strong className="text-kisahomi-forest">6.975 Acres</strong> under active cultivation.
        </p>

        <div className="mt-6 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-5 py-3.5">Network Node</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">County</th>
                  <th className="px-5 py-3.5 text-right">Footprint / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {PUBLIC_NETWORK_CLUSTERS.map((node) => (
                  <tr key={node.label} className="hover:bg-kisahomi-cream/50">
                    <td className="px-5 py-4 font-semibold text-kisahomi-forest">
                      {node.label}
                      <p className="mt-0.5 text-xs font-normal text-kisahomi-muted">{node.role}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          node.cultivated
                            ? 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                            : 'bg-kisahomi-sand text-kisahomi-muted'
                        }`}
                      >
                        {node.cultivated ? (
                          <Sprout className="h-3 w-3" />
                        ) : node.category.includes('Aggregation') ? (
                          <Truck className="h-3 w-3" />
                        ) : (
                          <Building2 className="h-3 w-3" />
                        )}
                        {node.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-kisahomi-muted">{node.county}</td>
                    <td className="px-5 py-4 text-right font-semibold text-kisahomi-forest">
                      {node.acreage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Executive Closing CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-cream p-6 sm:p-8">
          <div className="max-w-2xl">
            <h3 className="font-serif text-2xl font-bold text-kisahomi-forest">
              Partner, Source, or Grow with KISAHOMI
            </h3>
            <p className="mt-1 text-sm text-kisahomi-muted">
              Connect with our team for export sourcing, B2B supply contracts, preferred value-chain
              partnerships, or farm onboarding across Siaya, Kisumu, Homa Bay, and Migori Counties.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="kisahomi-btn-primary">
              Institutional &amp; Export Inquiries
            </Link>
            <Link href="/signup" className="kisahomi-btn-secondary">
              Join KISAHOMI Network
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
