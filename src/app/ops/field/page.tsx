'use client';

import { useEffect, useState } from 'react';
import { FALLBACK_SITES } from '@/lib/fallback-data';
import { FlaskConical, Sprout, School, CheckCircle2 } from 'lucide-react';

interface SoilTestItem {
  id: string;
  crop: string;
  soil_ph: number;
  leaf_brix: number;
  brix_line_quality: string;
  tested_at: string;
  sites?: { name?: string } | null;
}

interface FieldRecordItem {
  id: string;
  entity_type: string;
  title: string;
  recorded_at: string;
  payload?: { weight_kg?: number | null; notes?: string };
  sites?: { name?: string } | null;
}

interface CohortItem {
  id: string;
  cohort_year: number;
  current_phase: number;
  student_count: number;
  completed_modules: string[];
  harvest_revenue_kes: number;
  mentor_name: string;
  sites?: { name?: string } | null;
}

const ALL_BUZZING_MODULES = [
  'Sustainable Vegetable Production',
  'Apiculture & Pollination Ecology',
  'Living Soils, Composting & Biochar',
  'Water Harvesting & Syntropic Food Forests',
  'Youth Agribusiness & Nutrition',
];

export default function OpsFieldPage() {
  const [tab, setTab] = useState<'soil' | 'harvest' | 'buzzing'>('soil');
  const [soilTests, setSoilTests] = useState<SoilTestItem[]>([]);
  const [fieldRecords, setFieldRecords] = useState<FieldRecordItem[]>([]);
  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [soilForm, setSoilForm] = useState({
    site_code: 'KSH-AK-WPF',
    crop: 'Hibiscus (Roselle)',
    soil_ph: '6.4',
    nitrogen_ppm: '48',
    phosphorus_ppm: '34',
    potassium_ppm: '215',
    ec_ms_cm: '0.42',
    moisture_pct: '30',
    organic_matter_pct: '4.1',
    leaf_brix: '14.5',
    brix_line_quality: 'Fuzzy / High Mineral',
    tested_at: new Date().toISOString().slice(0, 10),
  });

  const [harvestForm, setHarvestForm] = useState({
    site_code: 'KSH-OUT-ECHO',
    entity_type: 'harvests',
    title: '',
    weight_kg: '',
    notes: '',
  });

  const [buzzingForm, setBuzzingForm] = useState({
    site_code: 'KSH-AK-YALA-SCH',
    current_phase: 1,
    student_count: 120,
    completed_modules: ['Sustainable Vegetable Production'],
    harvest_revenue_kes: 0,
    mentor_name: 'Mr. Odinga',
  });

  async function refresh() {
    try {
      const res = await fetch('/api/v1/ops/field');
      if (!res.ok) return;
      const data = await res.json();
      setSoilTests(data.soilTests || []);
      setFieldRecords(data.fieldRecords || []);
      setCohorts(data.cohorts || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function submitSoil(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'soil_brix',
        site_code: soilForm.site_code,
        crop: soilForm.crop,
        soil_ph: Number(soilForm.soil_ph),
        nitrogen_ppm: Number(soilForm.nitrogen_ppm),
        phosphorus_ppm: Number(soilForm.phosphorus_ppm),
        potassium_ppm: Number(soilForm.potassium_ppm),
        ec_ms_cm: Number(soilForm.ec_ms_cm),
        moisture_pct: Number(soilForm.moisture_pct),
        organic_matter_pct: Number(soilForm.organic_matter_pct),
        leaf_brix: Number(soilForm.leaf_brix),
        brix_line_quality: soilForm.brix_line_quality,
        tested_at: soilForm.tested_at,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Soil & Leaf Brix reading saved to Supabase.');
      refresh();
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('record_table', 'field_records');
    fd.append('caption', harvestForm.title || file.name);
    const res = await fetch('/api/v1/ops/evidence', { method: 'POST', body: fd });
    const d = await res.json();
    setUploadingPhoto(false);
    if (res.ok && d.url) {
      setUploadedPhotoUrl(d.url);
      setNotice('Field evidence photo uploaded to Supabase Storage.');
    }
  }

  async function submitHarvest(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'field_record',
        site_code: harvestForm.site_code,
        entity_type: harvestForm.entity_type,
        title: harvestForm.title,
        weight_kg: harvestForm.weight_kg ? Number(harvestForm.weight_kg) : undefined,
        notes: harvestForm.notes,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Field / Harvest record logged.');
      setHarvestForm({ ...harvestForm, title: '', weight_kg: '', notes: '' });
      refresh();
    }
  }

  async function submitBuzzing(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'buzzing_safari',
        ...buzzingForm,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Buzzing Safari school cohort progress updated.');
      refresh();
    }
  }

  function toggleModule(mod: string) {
    setBuzzingForm((prev) => ({
      ...prev,
      completed_modules: prev.completed_modules.includes(mod)
        ? prev.completed_modules.filter((m) => m !== mod)
        : [...prev.completed_modules, mod],
    }));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Production &amp; Analytics Field Desk
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Field Officer Suite — Soil, Brix, Harvests &amp; Buzzing Safari
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('soil')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'soil'
              ? 'bg-kisahomi-forest text-kisahomi-cream'
              : 'bg-white text-kisahomi-forest border border-kisahomi-forest/15'
          }`}
        >
          <FlaskConical className="h-4 w-4" /> Soil &amp; Leaf Brix Lab
        </button>
        <button
          type="button"
          onClick={() => setTab('harvest')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'harvest'
              ? 'bg-kisahomi-forest text-kisahomi-cream'
              : 'bg-white text-kisahomi-forest border border-kisahomi-forest/15'
          }`}
        >
          <Sprout className="h-4 w-4" /> Harvests &amp; Field Logs
        </button>
        <button
          type="button"
          onClick={() => setTab('buzzing')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'buzzing'
              ? 'bg-kisahomi-forest text-kisahomi-cream'
              : 'bg-white text-kisahomi-forest border border-kisahomi-forest/15'
          }`}
        >
          <School className="h-4 w-4" /> Buzzing Safari Schools
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      {tab === 'soil' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={submitSoil} className="kisahomi-card space-y-4 p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Log Soil Test &amp; Leaf Brix Reading
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Farm Site</label>
                <select
                  value={soilForm.site_code}
                  onChange={(e) => setSoilForm({ ...soilForm, site_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  {FALLBACK_SITES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.farm_manager_name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Crop</label>
                <input
                  type="text"
                  required
                  value={soilForm.crop}
                  onChange={(e) => setSoilForm({ ...soilForm, crop: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Soil pH</label>
                <input
                  type="number"
                  step="0.1"
                  value={soilForm.soil_ph}
                  onChange={(e) => setSoilForm({ ...soilForm, soil_ph: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  Leaf Brix (&deg;Bx)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={soilForm.leaf_brix}
                  onChange={(e) => setSoilForm({ ...soilForm, leaf_brix: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">N (ppm)</label>
                <input
                  type="number"
                  value={soilForm.nitrogen_ppm}
                  onChange={(e) => setSoilForm({ ...soilForm, nitrogen_ppm: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">P (ppm)</label>
                <input
                  type="number"
                  value={soilForm.phosphorus_ppm}
                  onChange={(e) => setSoilForm({ ...soilForm, phosphorus_ppm: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">K (ppm)</label>
                <input
                  type="number"
                  value={soilForm.potassium_ppm}
                  onChange={(e) => setSoilForm({ ...soilForm, potassium_ppm: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  Organic Matter (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={soilForm.organic_matter_pct}
                  onChange={(e) => setSoilForm({ ...soilForm, organic_matter_pct: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">EC (mS/cm)</label>
                <input
                  type="number"
                  step="0.01"
                  value={soilForm.ec_ms_cm}
                  onChange={(e) => setSoilForm({ ...soilForm, ec_ms_cm: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Test Date</label>
                <input
                  type="date"
                  value={soilForm.tested_at}
                  onChange={(e) => setSoilForm({ ...soilForm, tested_at: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button type="submit" disabled={saving} className="kisahomi-btn-primary">
              {saving ? 'Saving...' : 'Save Soil & Brix Test'}
            </button>
          </form>

          <div className="kisahomi-card p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Recent Soil &amp; Brix Readings ({soilTests.length})
            </h2>
            <div className="mt-4 space-y-3">
              {soilTests.length === 0 ? (
                <p className="text-xs text-kisahomi-muted">
                  No field soil tests logged yet. Submit your first reading on the left.
                </p>
              ) : (
                soilTests.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl bg-kisahomi-cream p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-kisahomi-forest">
                        {t.crop} &mdash; {t.sites?.name || 'Network Site'}
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        pH {t.soil_ph} &bull; {t.tested_at}
                      </p>
                    </div>
                    <span className="rounded-lg bg-kisahomi-leaf/15 px-3 py-1 font-serif text-base font-bold text-kisahomi-forest">
                      {t.leaf_brix}&deg;Bx
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'harvest' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={submitHarvest} className="kisahomi-card space-y-4 p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Log Field Visit, Nursery or Harvest Record
            </h2>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Farm Site</label>
              <select
                value={harvestForm.site_code}
                onChange={(e) => setHarvestForm({ ...harvestForm, site_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              >
                {FALLBACK_SITES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.farm_manager_name})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Record Type</label>
                <select
                  value={harvestForm.entity_type}
                  onChange={(e) => setHarvestForm({ ...harvestForm, entity_type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="harvests">Harvest</option>
                  <option value="production">Production</option>
                  <option value="nursery">Nursery</option>
                  <option value="field-visits">Field Visit</option>
                  <option value="site-updates">Site Update</option>
                  <option value="issues">Issue / Alert</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  Weight (kg, optional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={harvestForm.weight_kg}
                  onChange={(e) => setHarvestForm({ ...harvestForm, weight_kg: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Summary Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Bondo Hibiscus First Picking"
                value={harvestForm.title}
                onChange={(e) => setHarvestForm({ ...harvestForm, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Field Notes</label>
              <textarea
                rows={3}
                value={harvestForm.notes}
                onChange={(e) => setHarvestForm({ ...harvestForm, notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Attach Field Evidence Photo (Camera / Gallery)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="mt-1 block w-full text-xs text-kisahomi-muted file:mr-3 file:rounded-lg file:border-0 file:bg-kisahomi-sand file:px-3 file:py-1.5 file:font-semibold file:text-kisahomi-forest"
              />
              {uploadingPhoto && <p className="mt-1 text-[11px] text-kisahomi-muted">Uploading photo...</p>}
              {uploadedPhotoUrl && (
                <a href={uploadedPhotoUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[11px] font-semibold text-kisahomi-lake underline">
                  Photo uploaded &rarr; View
                </a>
              )}
            </div>
            <button type="submit" disabled={saving} className="kisahomi-btn-primary">
              {saving ? 'Logging...' : 'Save Field Record'}
            </button>
          </form>

          <div className="kisahomi-card p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Recent Field &amp; Harvest Logs ({fieldRecords.length})
            </h2>
            <div className="mt-4 space-y-3">
              {fieldRecords.length === 0 ? (
                <p className="text-xs text-kisahomi-muted">No field records submitted yet.</p>
              ) : (
                fieldRecords.map((r) => (
                  <div key={r.id} className="rounded-xl bg-kisahomi-cream p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-kisahomi-forest">{r.title}</span>
                      <span className="rounded-full bg-kisahomi-sand px-2 py-0.5 text-[11px] font-bold capitalize text-kisahomi-forest">
                        {r.entity_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-kisahomi-muted">
                      {r.sites?.name} {r.payload?.weight_kg ? `• ${r.payload.weight_kg} kg` : ''} &bull;{' '}
                      {new Date(r.recorded_at).toLocaleDateString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'buzzing' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={submitBuzzing} className="kisahomi-card space-y-4 p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Update Buzzing Safari School Cohort
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">School Site</label>
                <select
                  value={buzzingForm.site_code}
                  onChange={(e) => setBuzzingForm({ ...buzzingForm, site_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="KSH-AK-YALA-SCH">Yala Township Primary School (Gem, Siaya)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Lead Mentor</label>
                <input
                  type="text"
                  value={buzzingForm.mentor_name}
                  onChange={(e) => setBuzzingForm({ ...buzzingForm, mentor_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  Current Phase (1–3)
                </label>
                <select
                  value={buzzingForm.current_phase}
                  onChange={(e) =>
                    setBuzzingForm({ ...buzzingForm, current_phase: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  <option value={1}>Phase 1 — Foundation &amp; Soil Setup</option>
                  <option value={2}>Phase 2 — Pollinators &amp; Crop Integration</option>
                  <option value={3}>Phase 3 — Student Harvest &amp; Nutrition</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  Participating Students
                </label>
                <input
                  type="number"
                  value={buzzingForm.student_count}
                  onChange={(e) =>
                    setBuzzingForm({ ...buzzingForm, student_count: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-kisahomi-ink">
                  School Harvest Value / Revenue (KES)
                </label>
                <input
                  type="number"
                  value={buzzingForm.harvest_revenue_kes}
                  onChange={(e) =>
                    setBuzzingForm({ ...buzzingForm, harvest_revenue_kes: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-kisahomi-ink">Completed Modules</p>
              <div className="mt-2 space-y-1.5">
                {ALL_BUZZING_MODULES.map((m) => (
                  <label key={m} className="flex items-center gap-2 text-xs text-kisahomi-ink">
                    <input
                      type="checkbox"
                      checked={buzzingForm.completed_modules.includes(m)}
                      onChange={() => toggleModule(m)}
                      className="accent-kisahomi-forest"
                    />
                    {m}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={saving} className="kisahomi-btn-primary">
              {saving ? 'Updating...' : 'Save Buzzing Safari Progress'}
            </button>
          </form>

          <div className="kisahomi-card p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Active Buzzing Safari Cohorts ({cohorts.length})
            </h2>
            <div className="mt-4 space-y-3">
              {cohorts.map((c) => (
                <div key={c.id} className="rounded-2xl bg-kisahomi-cream p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-serif text-base font-bold text-kisahomi-forest">
                      {c.sites?.name || 'Yala Township Primary School'}
                    </p>
                    <span className="rounded-full bg-kisahomi-gold/25 px-2.5 py-0.5 text-xs font-bold text-kisahomi-forest">
                      Phase {c.current_phase} / 3
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-kisahomi-muted">
                    Mentor: {c.mentor_name} &bull; {c.student_count} Students &bull; Cohort{' '}
                    {c.cohort_year}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-kisahomi-leaf">
                    Modules Completed: {(c.completed_modules || []).length} / 5
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
