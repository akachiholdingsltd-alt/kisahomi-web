import Link from 'next/link';
import { MapPin, Building2, Sprout, Truck } from 'lucide-react';

export const metadata = {
  title: 'About KISAHOMI — Integrated Agricultural Operations',
  description:
    'Learn about KISAHOMI unified regenerative operations across Siaya, Kisumu, Homa Bay, and Migori Counties and our KISAHOMI Farm Sites network.',
};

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
          permaculture and syntropic production across our{' '}
          <strong className="text-kisahomi-forest">KISAHOMI Farm Sites</strong>, county aggregation
          centres, processing at <strong className="text-kisahomi-forest">KISAHOMI HQ</strong>,
          and fulfilment through Nairobi, we deliver traceable, nutrient-dense foods and organic
          farm inputs across Kenya and export markets.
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
              Regenerative farm production, certified nursery systems, institutional school farming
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
              KISAHOMI HQ circular processing, demonstration &amp; training hub, value addition,
              and soil/Brix data analytics.
            </p>
          </div>
        </div>
      </div>

      {/* Unified Four-County Network & Aggregation Flow */}
      <section className="mt-16">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <MapPin className="h-4 w-4" />
          Four-County Supply Chain &amp; Privacy-Protected Network
        </div>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          KISAHOMI Farm Sites &amp; Regional Aggregation Hubs
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-kisahomi-muted">
          To protect farm owner and manager privacy, all participating farms across our network
          operate publicly as one unified <strong className="text-kisahomi-forest">KISAHOMI FARM SITES</strong> network.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-6 text-kisahomi-cream shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              Total Acreage Under Cultivation
            </p>
            <p className="mt-1 font-serif text-4xl font-bold">6.975 Acres</p>
            <p className="mt-1 text-xs text-kisahomi-cream/80">
              Unified KISAHOMI Farm Sites across Siaya &amp; Migori (expanding to Kisumu &amp; Homa Bay)
            </p>
          </div>
          <div className="kisahomi-card p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Connected Operating Footprint
            </p>
            <p className="mt-1 font-serif text-4xl font-bold text-kisahomi-forest">4 Counties + Nairobi</p>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Siaya, Kisumu, Homa Bay &amp; Migori production connected to Nairobi distribution &amp; export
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
            KISAHOMI Farm Sites network and unlock 30% off seedlings &amp; 15% off inputs.
          </p>
          <Link href="/signup" className="kisahomi-btn-primary">
            Apply to Join Network
          </Link>
        </div>
      </section>
    </div>
  );
}
