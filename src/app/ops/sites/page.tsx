import { FALLBACK_SITES } from '@/lib/fallback-data';
import { Sprout, Building2, School } from 'lucide-react';

export default function OpsSitesPage() {
  const akachiBlock = FALLBACK_SITES.filter((s) => s.owner_block === 'kisahomi_farm_sites');
  const outgrowers = FALLBACK_SITES.filter((s) => s.owner_block === 'outgrower');
  const hubs = FALLBACK_SITES.filter((s) => !s.include_in_cultivated_totals);

  const akachiAcres = akachiBlock.reduce((s, r) => s + (r.acreage ?? 0), 0);
  const outgrowerAcres = outgrowers.reduce((s, r) => s + (r.acreage ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
          Sites, Farm Managers &amp; Cultivated Acreage
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Supervised under Head of Production (Mr. Walgwe), with KISAHOMI HQ (Ogero) operated by
          Mr. Audi and Nairobi Ruai managed by Brenda under Ms. Otieno.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Akachi Block (4 Sites)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {akachiAcres.toFixed(3)} ac
          </p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Outgrowers (4 Farms)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {outgrowerAcres.toFixed(3)} ac
          </p>
        </div>
        <div className="kisahomi-card bg-kisahomi-forest p-5 text-kisahomi-cream">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
            Total Cultivated Network
          </p>
          <p className="mt-1 font-serif text-3xl font-bold">
            {(akachiAcres + outgrowerAcres).toFixed(3)} ac
          </p>
        </div>
      </div>

      {/* Akachi Block */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-kisahomi-forest">
          <Sprout className="h-5 w-5 text-kisahomi-leaf" />
          KISAHOMI Farm Sites — Akachi Block ({akachiAcres.toFixed(3)} ac)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {akachiBlock.map((site) => (
            <div key={site.code} className="kisahomi-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-bold text-kisahomi-forest">{site.name}</h3>
                  <p className="text-xs text-kisahomi-muted">
                    {site.locality}, {site.sub_county}, {site.county}
                  </p>
                </div>
                <span className="rounded-lg bg-kisahomi-sand px-2.5 py-1 text-xs font-bold text-kisahomi-forest">
                  {site.acreage?.toFixed(3)} ac
                </span>
              </div>
              <p className="mt-3 text-xs text-kisahomi-ink">
                <strong>Farm Manager:</strong> {site.farm_manager_name}
              </p>
              {site.site_type === 'institutional_school' && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-kisahomi-gold/20 px-2.5 py-0.5 text-[11px] font-bold text-kisahomi-forest">
                  <School className="h-3 w-3" />
                  Buzzing Safari 2026 Pilot
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Outgrowers */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-kisahomi-forest">
          <Sprout className="h-5 w-5 text-kisahomi-forest" />
          Outgrower Partner Farms ({outgrowerAcres.toFixed(3)} ac)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {outgrowers.map((site) => (
            <div key={site.code} className="kisahomi-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-bold text-kisahomi-forest">{site.name}</h3>
                  <p className="text-xs text-kisahomi-muted">
                    {site.locality}, {site.sub_county}, {site.county}
                  </p>
                </div>
                <span className="rounded-lg bg-kisahomi-leaf/15 px-2.5 py-1 text-xs font-bold text-kisahomi-forest">
                  {site.acreage?.toFixed(3)} ac
                </span>
              </div>
              <p className="mt-3 text-xs text-kisahomi-ink">
                <strong>Supervisor / Manager:</strong> {site.farm_manager_name}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* HQ & Hubs */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-kisahomi-forest">
          <Building2 className="h-5 w-5 text-kisahomi-lake" />
          HQ &amp; Distribution Hubs (Excluded from Cultivated Totals)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {hubs.map((site) => (
            <div key={site.code} className="kisahomi-card bg-kisahomi-sand/50 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-bold text-kisahomi-forest">{site.name}</h3>
                  <p className="text-xs text-kisahomi-muted">
                    {site.locality}, {site.sub_county}, {site.county}
                  </p>
                </div>
                {site.acreage !== null && (
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-kisahomi-muted">
                    {site.acreage.toFixed(1)} ac (HQ)
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-kisahomi-muted">{site.role_note}</p>
              <p className="mt-2 text-xs text-kisahomi-ink">
                <strong>Lead:</strong> {site.farm_manager_name}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
