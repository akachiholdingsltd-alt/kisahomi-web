import Link from 'next/link';
import { MapPin, Users, Building2, Sprout, Truck } from 'lucide-react';

export const metadata = {
  title: 'About KISAHOMI — Integrated Agricultural Operations',
  description:
    'Learn about KISAHOMI unified operations across Siaya, Kisumu, Homa Bay, and Migori Counties, our leadership departments, and anonymized outgrower network.',
};

const PUBLIC_DEPARTMENTS = [
  {
    tier: 'Executive Governance',
    lead: 'Joint Steering Committee (JSC)',
    scope:
      'Strategic oversight, capital governance, county expansion, and transparent farmer & value-chain partnerships across Akachi Ventures Ltd and Lacamo Organics Ltd.',
    highlights: [
      'Four-county regenerative supply chain governance',
      'End-to-end digital auditability & farm privacy protection',
    ],
  },
  {
    tier: 'Operations, Sales & Fulfilment',
    lead: 'Ms. Otieno — Head of Operations',
    scope:
      'Central intake & triage of all buyer orders, service bookings, soil/leaf queries, county aggregation logistics, and Nairobi distribution & export fulfilment.',
    highlights: [
      'Nairobi Packaging, Distribution & Online Fulfilment Hub',
      'County Aggregation Centres (Migori Live; Kisumu & Homa Bay Planned)',
    ],
  },
  {
    tier: 'Production & Outgrower Network',
    lead: 'Mr. Walgwe — Head of Production',
    scope:
      'Regenerative agronomy standards, outgrower onboarding & vetting, soil & leaf test response, nurseries, and institutional school farming (Buzzing Safari).',
    highlights: [
      'Active cultivated network across Siaya & Migori (6.975 ac)',
      'Geo-verified outgrower expansion into Kisumu & Homa Bay',
    ],
  },
  {
    tier: 'Processing, Value Addition & Data Analytics',
    lead: 'Mr. Audi — Head of Processing & Analytics',
    scope:
      'KISAHOMI HQ circular processing & training hub, soil/Brix laboratory data analysis, Scan-to-Soil QR traceability, and export quality certification.',
    highlights: [
      'KISAHOMI HQ (30.0 ac Processing, Demo & Training Hub)',
      'Digital lot traceability from farm -> aggregation -> HQ -> buyer',
    ],
  },
];

const PUBLIC_NETWORK_CLUSTERS = [
  {
    label: 'KISAHOMI HQ',
    category: 'HQ / Processing Hub',
    county: 'Siaya County',
    role: 'Central processing, soil & leaf lab, demonstration & training hub (excluded from cultivated totals)',
    acreage: '30.000 ac',
    cultivated: false,
  },
  {
    label: 'KISAHOMI OUTGROWER — Siaya Core Block',
    category: 'Cultivated Network',
    county: 'Siaya County',
    role: '4 active regenerative production blocks including Buzzing Safari institutional school pilot',
    acreage: '0.875 ac',
    cultivated: true,
  },
  {
    label: 'KISAHOMI OUTGROWER — Siaya Outgrower Cluster',
    category: 'Cultivated Network',
    county: 'Siaya County',
    role: 'Verified regenerative outgrower partner farms supplying botanicals, tubers & indigenous greens',
    acreage: '4.600 ac',
    cultivated: true,
  },
  {
    label: 'KISAHOMI OUTGROWER — Migori Outgrower Cluster',
    category: 'Cultivated Network',
    county: 'Migori County (Uriri)',
    role: 'Verified regenerative outgrower partner farms feeding the Migori County Aggregation Centre',
    acreage: '1.500 ac',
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
    role: 'Upcoming county aggregation hubs — currently vetting & onboarding new outgrowers',
    acreage: 'Onboarding',
    cultivated: false,
  },
  {
    label: 'Nairobi Distribution & Export Hub',
    category: 'Fulfilment Hub',
    county: 'Nairobi County',
    role: 'Final packaging, Kenya online order fulfilment, B2B distribution & export dispatch',
    acreage: 'Active Hub',
    cultivated: false,
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          About KISAHOMI
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-kisahomi-forest">
          One Unified Regenerative Operation Across Four Counties
        </h1>
        <p className="mt-4 text-base leading-relaxed text-kisahomi-muted">
          KISAHOMI operates as a single integrated agricultural enterprise powered by{' '}
          <strong className="text-kisahomi-forest">Akachi Produce &amp; Supplies</strong> and{' '}
          <strong className="text-kisahomi-forest">Lacamo Organics</strong>. By uniting
          permaculture and syntropic production, county aggregation centres, processing at{' '}
          <strong className="text-kisahomi-forest">KISAHOMI HQ</strong>, and fulfilment through
          Nairobi, we deliver traceable, nutrient-dense foods and organic farm inputs across Kenya
          and export markets.
        </p>
      </div>

      {/* Partner Strip */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="kisahomi-card flex items-center gap-5 p-6">
          <img
            src="/brand/akachi-logo.webp"
            alt="Akachi Produce & Supplies"
            className="h-14 w-auto object-contain"
          />
          <div>
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Akachi Produce &amp; Supplies
            </h2>
            <p className="mt-1 text-sm text-kisahomi-muted">
              Farm-block production, regenerative nursery systems, institutional school farming
              (Buzzing Safari), and regional input distribution.
            </p>
          </div>
        </div>

        <div className="kisahomi-card flex items-center gap-5 p-6">
          <img
            src="/brand/lacamo-logo.webp"
            alt="Lacamo Organics"
            className="h-16 w-16 rounded-full object-contain"
          />
          <div>
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Lacamo Organics
            </h2>
            <p className="mt-1 text-sm text-kisahomi-muted">
              KISAHOMI HQ (30 acres) circular processing, demonstration &amp; training hub, value
              addition, and soil/Brix data analytics.
            </p>
          </div>
        </div>
      </div>

      {/* Executive Leadership */}
      <section className="mt-16">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <Users className="h-4 w-4" />
          Operational Structure
        </div>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          Leadership &amp; Department Responsibilities
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {PUBLIC_DEPARTMENTS.map((unit) => (
            <div key={unit.tier} className="kisahomi-card p-6">
              <span className="inline-block rounded-full bg-kisahomi-sand px-3 py-1 text-xs font-semibold text-kisahomi-forest">
                {unit.tier}
              </span>
              <h3 className="mt-3 font-serif text-xl font-bold text-kisahomi-forest">
                {unit.lead}
              </h3>
              <p className="mt-2 text-sm text-kisahomi-muted">{unit.scope}</p>
              <ul className="mt-4 space-y-1.5 border-t border-kisahomi-forest/10 pt-3 text-xs text-kisahomi-ink">
                {unit.highlights.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-kisahomi-leaf" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Anonymized Four-County Network & Aggregation Flow */}
      <section className="mt-16">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <MapPin className="h-4 w-4" />
          Four-County Supply Chain &amp; Privacy-Protected Network
        </div>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          Active Cultivated Footprint &amp; Aggregation Centres
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-kisahomi-muted">
          To protect farmer privacy and security, individual outgrower farm names and farm manager
          identities are never published publicly. All verified member farms appear as{' '}
          <strong className="text-kisahomi-forest">KISAHOMI OUTGROWER</strong> across our network
          and satellite map.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              KISAHOMI Core Farm Blocks
            </p>
            <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">0.875 ac</p>
            <p className="mt-1 text-xs text-kisahomi-muted">4 active sites in Siaya County</p>
          </div>
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Verified Outgrower Farms
            </p>
            <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">6.100 ac</p>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Siaya &amp; Migori (expanding to Kisumu &amp; Homa Bay)
            </p>
          </div>
          <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-kisahomi-cream shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              Total Active Cultivated Acreage
            </p>
            <p className="mt-1 font-serif text-3xl font-bold">6.975 ac</p>
            <p className="mt-1 text-xs text-kisahomi-cream/80">
              Excludes 30-acre KISAHOMI HQ (Processing, Demo &amp; Training)
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Network Node</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">County</th>
                  <th className="px-4 py-3 text-right">Footprint / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {PUBLIC_NETWORK_CLUSTERS.map((node) => (
                  <tr key={node.label} className="hover:bg-kisahomi-cream/50">
                    <td className="px-4 py-3 font-semibold text-kisahomi-forest">
                      {node.label}
                      <p className="text-xs font-normal text-kisahomi-muted">{node.role}</p>
                    </td>
                    <td className="px-4 py-3">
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
                    <td className="px-4 py-3 text-kisahomi-muted">{node.county}</td>
                    <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                      {node.acreage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream p-5">
          <p className="text-sm text-kisahomi-forest">
            Farming in <strong>Siaya, Kisumu, Homa Bay, or Migori</strong>? Apply to join the
            KISAHOMI Outgrower Network and unlock 30% off seedlings &amp; 15% off inputs.
          </p>
          <Link href="/signup" className="kisahomi-btn-primary">
            Apply as Outgrower
          </Link>
        </div>
      </section>
    </div>
  );
}
