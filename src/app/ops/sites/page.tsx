'use client';

import { useEffect, useState } from 'react';
import { Sprout, Building2, UserPlus, PlusCircle, CheckCircle2, Users, UserX, Trash2 } from 'lucide-react';

interface SiteRow {
  id: string;
  code: string;
  name: string;
  owner_block: string;
  site_type: string;
  sub_county: string;
  locality: string;
  acreage: number | null;
  include_in_cultivated_totals: boolean;
  farm_manager_name: string;
  counties?: { name?: string } | null;
}

interface FarmHandRow {
  id: string;
  site_code: string;
  site_name: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role_title: string;
  status: 'active' | 'deactivated';
}

interface OutgrowerRow {
  id: string;
  farmer_code: string;
  full_name: string;
  phone: string | null;
  acreage: number | null;
  focus_crops: string[];
  sites?: { code?: string; name?: string } | null;
}

export default function OpsSitesPage() {
  const [sites, setSites] = useState<SiteRow[]>([]);
  const [outgrowers, setOutgrowers] = useState<OutgrowerRow[]>([]);
  const [farmHands, setFarmHands] = useState<FarmHandRow[]>([]);
  const [addingHandForSite, setAddingHandForSite] = useState<string | null>(null);
  const [handForm, setHandForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    role_title: 'Farm Hand',
    provision_login: false,
  });
  const [tab, setTab] = useState<'sites' | 'outgrowers'>('sites');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [siteForm, setSiteForm] = useState({
    code: '',
    name: '',
    county_name: 'Siaya',
    sub_county: '',
    locality: '',
    owner_block: 'outgrower',
    site_type: 'outgrower_farm',
    acreage: '1.0',
    include_in_cultivated_totals: true,
    farm_manager_name: '',
    initial_hand_name: '',
    initial_hand_phone: '',
    initial_hand_email: '',
  });

  const [farmerForm, setFarmerForm] = useState({
    site_code: 'KSH-OUT-ECHO',
    farmer_code: `KSH-FRM-${Math.floor(100 + Math.random() * 900)}`,
    full_name: '',
    phone: '',
    acreage: '0.5',
    focus_crops: 'Hibiscus, Moringa, Indigenous Vegetables',
  });

  async function refresh() {
    try {
      const res = await fetch('/api/v1/ops/sites');
      if (!res.ok) return;
      const data = await res.json();
      setSites(data.sites || []);
      setOutgrowers(data.outgrowers || []);
      const fhRes = await fetch('/api/v1/ops/farm-hands');
      if (fhRes.ok) {
        const fhData = await fhRes.json();
        setFarmHands(fhData.farmHands || []);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAddSite(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'site',
        ...siteForm,
        acreage: siteForm.acreage ? Number(siteForm.acreage) : null,
      }),
    });
    setSaving(false);
    if (res.ok) {
      if (siteForm.initial_hand_name.trim()) {
        await fetch('/api/v1/ops/farm-hands', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            site_code: siteForm.code,
            site_name: siteForm.name,
            full_name: siteForm.initial_hand_name,
            phone: siteForm.initial_hand_phone || null,
            email: siteForm.initial_hand_email || null,
            provision_login: Boolean(siteForm.initial_hand_email.trim()),
          }),
        });
      }
      setNotice(`Farm site "${siteForm.name}" added to live network!`);
      setSiteForm({
        ...siteForm,
        code: '',
        name: '',
        sub_county: '',
        locality: '',
        farm_manager_name: '',
        initial_hand_name: '',
        initial_hand_phone: '',
        initial_hand_email: '',
      });
      refresh();
    }
  }

  async function handleAddFarmHand(siteCode: string, siteName: string) {
    if (!handForm.full_name.trim()) return;
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/farm-hands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_code: siteCode,
        site_name: siteName,
        ...handForm,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) {
      const pwdNote = d.provisionedPassword
        ? ` (App Login: ${handForm.email} / Temp Password: ${d.provisionedPassword})`
        : '';
      setNotice(`Added farm hand "${handForm.full_name}" under ${siteName}.${pwdNote}`);
      setHandForm({ full_name: '', phone: '', email: '', role_title: 'Farm Hand', provision_login: false });
      setAddingHandForSite(null);
      refresh();
    }
  }

  async function handleToggleFarmHand(hand: FarmHandRow) {
    const nextStatus = hand.status === 'active' ? 'deactivated' : 'active';
    const res = await fetch('/api/v1/ops/farm-hands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: hand.id, status: nextStatus }),
    });
    if (res.ok) {
      setNotice(`${hand.full_name} is now ${nextStatus}.`);
      refresh();
    }
  }

  async function handleRemoveFarmHand(hand: FarmHandRow) {
    if (!confirm(`Remove farm hand ${hand.full_name} from ${hand.site_name}?`)) return;
    const res = await fetch(`/api/v1/ops/farm-hands?id=${encodeURIComponent(hand.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotice(`Removed farm hand ${hand.full_name}.`);
      refresh();
    }
  }

  async function handleAddFarmer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'outgrower',
        site_code: farmerForm.site_code,
        farmer_code: farmerForm.farmer_code,
        full_name: farmerForm.full_name,
        phone: farmerForm.phone,
        acreage: Number(farmerForm.acreage || 0),
        focus_crops: farmerForm.focus_crops
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Outgrower farmer "${farmerForm.full_name}" registered!`);
      setFarmerForm({
        ...farmerForm,
        farmer_code: `KSH-FRM-${Math.floor(100 + Math.random() * 900)}`,
        full_name: '',
        phone: '',
      });
      refresh();
    }
  }

  const cultivatedSites = sites.filter((s) => s.include_in_cultivated_totals);
  const akachiAcres = cultivatedSites
    .filter((s) => s.owner_block === 'kisahomi_farm_sites')
    .reduce((sum, s) => sum + Number(s.acreage || 0), 0);
  const outgrowerAcres = cultivatedSites
    .filter((s) => s.owner_block === 'outgrower')
    .reduce((sum, s) => sum + Number(s.acreage || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Live Four-County Production Network
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Sites, Farm Managers &amp; Outgrower Registry
        </h1>
      </div>

      {/* Live Acreage KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            KISAHOMI Farm Sites (Akachi Block)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {akachiAcres.toFixed(3)} ac
          </p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Outgrower Partner Farms
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {outgrowerAcres.toFixed(3)} ac
          </p>
        </div>
        <div className="rounded-2xl border border-kisahomi-leaf/40 bg-kisahomi-forest p-5 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
            Live Total Cultivated Acreage
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-white">
            {(akachiAcres + outgrowerAcres).toFixed(3)} ac
          </p>
          <p className="mt-1 text-xs font-medium text-white/95">
            Excludes KISAHOMI HQ &amp; Siaya County Aggregation Centre (Processing, Demo &amp; Training)
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('sites')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'sites'
              ? 'bg-kisahomi-forest text-kisahomi-cream'
              : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          Farm Sites &amp; Hubs ({sites.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('outgrowers')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'outgrowers'
              ? 'bg-kisahomi-forest text-kisahomi-cream'
              : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          Registered Outgrower Farmers ({outgrowers.length})
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      {tab === 'sites' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddSite} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <PlusCircle className="h-5 w-5 text-kisahomi-leaf" /> Add New Farm Site or School
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Site Code (e.g. KSH-OUT-005)"
                value={siteForm.code}
                onChange={(e) => setSiteForm({ ...siteForm, code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
              <select
                value={siteForm.county_name}
                onChange={(e) => setSiteForm({ ...siteForm, county_name: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                <option value="Siaya">Siaya</option>
                <option value="Kisumu">Kisumu</option>
                <option value="Homa Bay">Homa Bay</option>
                <option value="Migori">Migori</option>
                <option value="Nairobi">Nairobi</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Site / Farm / School Name"
              value={siteForm.name}
              onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Sub-County (e.g. Gem)"
                value={siteForm.sub_county}
                onChange={(e) => setSiteForm({ ...siteForm, sub_county: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Locality / Ward"
                value={siteForm.locality}
                onChange={(e) => setSiteForm({ ...siteForm, locality: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={siteForm.owner_block}
                onChange={(e) => setSiteForm({ ...siteForm, owner_block: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                <option value="outgrower">Outgrower Farm</option>
                <option value="kisahomi_farm_sites">KISAHOMI Farm Site (Akachi)</option>
                <option value="county_hub">County Hub</option>
                <option value="distribution_hub">Distribution Hub</option>
              </select>
              <input
                type="number"
                step="0.025"
                min="0"
                placeholder="Acreage"
                value={siteForm.acreage}
                onChange={(e) => setSiteForm({ ...siteForm, acreage: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Farm Manager / Supervisor Name"
              value={siteForm.farm_manager_name}
              onChange={(e) => setSiteForm({ ...siteForm, farm_manager_name: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-kisahomi-ink">
              <input
                type="checkbox"
                checked={siteForm.include_in_cultivated_totals}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, include_in_cultivated_totals: e.target.checked })
                }
                className="accent-kisahomi-forest"
              />
              Include in active cultivated acreage totals
            </label>
            <div className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/60 p-3 space-y-2">
              <p className="text-xs font-bold text-kisahomi-forest">
                Optional: Assign Initial Farm Hand During Onboarding
              </p>
              <input
                type="text"
                placeholder="Farm Hand Full Name (optional)"
                value={siteForm.initial_hand_name}
                onChange={(e) => setSiteForm({ ...siteForm, initial_hand_name: e.target.value })}
                className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Phone (optional)"
                  value={siteForm.initial_hand_phone}
                  onChange={(e) => setSiteForm({ ...siteForm, initial_hand_phone: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="email"
                  placeholder="Email for App Login (optional)"
                  value={siteForm.initial_hand_email}
                  onChange={(e) => setSiteForm({ ...siteForm, initial_hand_email: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
            <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
              {saving ? 'Saving...' : 'Save Site to Network'}
            </button>
          </form>

          <div className="kisahomi-card overflow-hidden p-6 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              All Live Sites ({sites.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {sites.map((s) => {
                const siteHands = farmHands.filter((fh) => fh.site_code === s.code);
                const isAddingHere = addingHandForSite === s.code;
                return (
                  <div key={s.id} className="rounded-xl bg-kisahomi-cream px-4 py-3 text-sm space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-kisahomi-forest">{s.name}</p>
                        <p className="text-xs text-kisahomi-muted">
                          {s.locality}, {s.sub_county} ({s.counties?.name || 'Kenya'}) &bull; Manager:{' '}
                          <strong>{s.farm_manager_name}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-kisahomi-forest">
                          {s.include_in_cultivated_totals ? (
                            <Sprout className="h-3 w-3 text-kisahomi-leaf" />
                          ) : (
                            <Building2 className="h-3 w-3 text-kisahomi-muted" />
                          )}
                          {s.acreage !== null ? `${Number(s.acreage).toFixed(3)} ac` : 'Hub'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAddingHandForSite(isAddingHere ? null : s.code)}
                          className="inline-flex items-center gap-1 rounded-full bg-kisahomi-forest px-2.5 py-1 text-[11px] font-bold text-white hover:bg-kisahomi-leaf"
                        >
                          <Users className="h-3 w-3" /> {isAddingHere ? 'Cancel' : '+ Farm Hand'}
                        </button>
                      </div>
                    </div>

                    {siteHands.length > 0 && (
                      <div className="space-y-1.5 border-t border-kisahomi-forest/10 pt-2">
                        {siteHands.map((fh) => (
                          <div
                            key={fh.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs"
                          >
                            <div>
                              <span className="font-bold text-kisahomi-forest">{fh.full_name}</span>
                              <span className="ml-1.5 text-[11px] text-kisahomi-muted">
                                ({fh.role_title}{fh.phone ? ` • ${fh.phone}` : ''}{fh.email ? ` • ${fh.email}` : ''})
                              </span>
                              <span
                                className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  fh.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {fh.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleFarmHand(fh)}
                                className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900"
                              >
                                <UserX className="h-3 w-3" />
                                {fh.status === 'active' ? 'Deactivate' : 'Reactivate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveFarmHand(fh)}
                                className="rounded-md bg-red-50 p-1 text-red-700 hover:bg-red-100"
                                aria-label="Remove farm hand"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {isAddingHere && (
                      <div className="space-y-2 rounded-lg border border-kisahomi-forest/20 bg-white p-3 text-xs">
                        <div className="grid gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            placeholder="Farm Hand Name *"
                            value={handForm.full_name}
                            onChange={(e) => setHandForm({ ...handForm, full_name: e.target.value })}
                            className="rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5"
                          />
                          <input
                            type="text"
                            placeholder="Phone"
                            value={handForm.phone}
                            onChange={(e) => setHandForm({ ...handForm, phone: e.target.value })}
                            className="rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5"
                          />
                          <input
                            type="email"
                            placeholder="Email (for app login)"
                            value={handForm.email}
                            onChange={(e) => setHandForm({ ...handForm, email: e.target.value })}
                            className="rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-kisahomi-forest">
                            <input
                              type="checkbox"
                              checked={handForm.provision_login}
                              onChange={(e) =>
                                setHandForm({ ...handForm, provision_login: e.target.checked })
                              }
                            />
                            Create App Login (Temp Password: FarmHand2027@)
                          </label>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleAddFarmHand(s.code, s.name)}
                            className="rounded-lg bg-kisahomi-forest px-3 py-1.5 font-bold text-white"
                          >
                            {saving ? 'Saving...' : 'Save Farm Hand'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddFarmer} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <UserPlus className="h-5 w-5 text-kisahomi-leaf" /> Register Outgrower Farmer
            </h2>
            <input
              type="text"
              required
              placeholder="Farmer Full Name"
              value={farmerForm.full_name}
              onChange={(e) => setFarmerForm({ ...farmerForm, full_name: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Farmer Code"
                value={farmerForm.farmer_code}
                onChange={(e) => setFarmerForm({ ...farmerForm, farmer_code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
              <input
                type="tel"
                placeholder="Phone (+254...)"
                value={farmerForm.phone}
                onChange={(e) => setFarmerForm({ ...farmerForm, phone: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={farmerForm.site_code}
                onChange={(e) => setFarmerForm({ ...farmerForm, site_code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                {sites.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.125"
                min="0"
                placeholder="Acreage"
                value={farmerForm.acreage}
                onChange={(e) => setFarmerForm({ ...farmerForm, acreage: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Focus Crops (comma separated)"
              value={farmerForm.focus_crops}
              onChange={(e) => setFarmerForm({ ...farmerForm, focus_crops: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
              {saving ? 'Registering...' : 'Register Outgrower'}
            </button>
          </form>

          <div className="kisahomi-card p-6 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Outgrower Farmer Directory ({outgrowers.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {outgrowers.length === 0 ? (
                <p className="text-xs text-kisahomi-muted">
                  No individual outgrower farmer profiles added yet. Use the form on the left to
                  register farmers under any site or county hub.
                </p>
              ) : (
                outgrowers.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-xl bg-kisahomi-cream px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-kisahomi-forest">
                        {o.full_name}{' '}
                        <span className="font-mono text-xs text-kisahomi-muted">
                          ({o.farmer_code})
                        </span>
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        {o.sites?.name || 'Network'} &bull; {o.phone || 'No phone'} &bull;{' '}
                        {(o.focus_crops || []).join(', ')}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-kisahomi-forest">
                      {Number(o.acreage || 0).toFixed(2)} ac
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
