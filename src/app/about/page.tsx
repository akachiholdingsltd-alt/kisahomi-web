import { FALLBACK_SITES, ORG_LEADERSHIP } from '@/lib/fallback-data';
import { MapPin, Users, Building2, Sprout } from 'lucide-react';

export const metadata = {
  title: 'About KISAHOMI — Integrated Agricultural Operations',
  description:
    'Learn about KISAHOMI unified operations across Siaya, Kisumu, Homa Bay, and Migori Counties, our executive team, and active farm network.',
};

export default function AboutPage() {
  const cultivatedSites = FALLBACK_SITES.filter((s) => s.include_in_cultivated_totals);
  const akachiBlockSites = cultivatedSites.filter((s) => s.owner_block === 'kisahomi_farm_sites');
  const outgrowerSites = cultivatedSites.filter((s) => s.owner_block === 'outgrower');
  const akachiTotal = akachiBlockSites.reduce((sum, s) => sum + (s.acreage ?? 0), 0);
  const outgrowerTotal = outgrowerSites.reduce((sum, s) => sum + (s.acreage ?? 0), 0);
  const grandTotal = akachiTotal + outgrowerTotal;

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
          permaculture and syntropic production, outgrower aggregation, processing at our Ogero
          headquarters, and fulfilment through Nairobi Ruai, we deliver traceable, nutrient-dense
          foods and organic farm inputs with full operational transparency.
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
              KISAHOMI HQ (Ogero, Gem — 30 acres) circular processing, demonstration &amp;
              training site, value addition, and soil/Brix data analytics.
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
          {ORG_LEADERSHIP.map((unit) => (
            <div key={unit.tier} className="kisahomi-card p-6">
              <span className="inline-block rounded-full bg-kisahomi-sand px-3 py-1 text-xs font-semibold text-kisahomi-forest">
                {unit.tier}
              </span>
              <h3 className="mt-3 font-serif text-xl font-bold text-kisahomi-forest">
                {unit.lead}
              </h3>
              <p className="mt-2 text-sm text-kisahomi-muted">{unit.scope}</p>
              <ul className="mt-4 space-y-1.5 border-t border-kisahomi-forest/10 pt-3 text-xs text-kisahomi-ink">
                {unit.reports.map((line) => (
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

      {/* Live Acreage & Sites Table */}
      <section className="mt-16">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <MapPin className="h-4 w-4" />
          Four-County Network
        </div>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          Active Cultivated Sites &amp; Regional Hubs
        </h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              KISAHOMI Farm Sites (Akachi Block)
            </p>
            <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
              {akachiTotal.toFixed(3)} ac
            </p>
            <p className="mt-1 text-xs text-kisahomi-muted">4 sites in Gem, Siaya County</p>
          </div>
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Outgrower Partner Farms
            </p>
            <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
              {outgrowerTotal.toFixed(3)} ac
            </p>
            <p className="mt-1 text-xs text-kisahomi-muted">Bondo (Siaya) &amp; Uriri (Migori)</p>
          </div>
          <div className="kisahomi-card border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-kisahomi-cream">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
              Total Active Cultivated Acreage
            </p>
            <p className="mt-1 font-serif text-3xl font-bold">{grandTotal.toFixed(3)} ac</p>
            <p className="mt-1 text-xs text-kisahomi-cream/80">
              Excludes 30-acre Ogero HQ (Processing, Demo &amp; Training)
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Site Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Farm Manager / Lead</th>
                  <th className="px-4 py-3 text-right">Acreage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {FALLBACK_SITES.map((site) => (
                  <tr key={site.code} className="hover:bg-kisahomi-cream/50">
                    <td className="px-4 py-3 font-semibold text-kisahomi-forest">
                      {site.name}
                      <p className="text-xs font-normal text-kisahomi-muted">{site.role_note}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          site.include_in_cultivated_totals
                            ? 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                            : 'bg-kisahomi-sand text-kisahomi-muted'
                        }`}
                      >
                        {site.include_in_cultivated_totals ? (
                          <Sprout className="h-3 w-3" />
                        ) : (
                          <Building2 className="h-3 w-3" />
                        )}
                        {site.include_in_cultivated_totals ? 'Cultivated' : 'HQ / Hub'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-kisahomi-muted">
                      {site.locality}, {site.sub_county} ({site.county})
                    </td>
                    <td className="px-4 py-3 text-kisahomi-ink">{site.farm_manager_name}</td>
                    <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                      {site.acreage !== null ? `${site.acreage.toFixed(3)} ac` : '—'}
                      {!site.include_in_cultivated_totals && site.acreage !== null && (
                        <span className="block text-[11px] font-normal text-kisahomi-muted">
                          HQ Site
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
