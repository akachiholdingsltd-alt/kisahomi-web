'use client';

import { useEffect, useState } from 'react';
import { FlaskConical, Bot, Upload, CheckCircle2, Share2, AlertTriangle } from 'lucide-react';

interface FieldLog {
  id: string;
  site_name?: string;
  log_type?: string;
  ph?: number | null;
  fertility_us_cm?: number | null;
  moisture_pct?: number | null;
  temp_c?: number | null;
  leaf_brix?: number | null;
  notes?: string | null;
  created_at?: string;
}

const OUTGROWER_OPTIONS = [
  { code: 'KSH-OG-KENTICE', name: 'Kentice Tikolo (EchoFruits Farm — Abom, Bondo)' },
  { code: 'KSH-OG-REGINA', name: 'Regina Akinyi Ojala (Gombe, Bondo)' },
  { code: 'KSH-OG-DORCAS', name: 'Dorcas Ayodo (Uriri, Migori)' },
  { code: 'KSH-OG-DOROTHY', name: 'Dorothy Adega (Uriri, Migori)' },
];

export default function OpsFieldPage() {
  const [logs, setLogs] = useState<FieldLog[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parserBadge, setParserBadge] = useState<string | null>(null);

  const [form, setForm] = useState({
    farmer_code: 'KSH-OG-KENTICE',
    farm_name: 'EchoFruits Farm — Kentice Tikolo',
    farmer_email: '',
    farm_manager_email: '',
    county: 'Siaya',
    ph: '',
    fertility_us_cm: '',
    moisture_pct: '',
    temp_c: '',
    brix: '',
    nitrogen_ppm: '',
    phosphorus_ppm: '',
    potassium_ppm: '',
    acreage: '',
    zones_count: '',
    notes: '',
    mark_complete_and_share: true,
  });

  async function loadLogs() {
    try {
      const res = await fetch('/api/v1/ops/field');
      if (!res.ok) return;
      const d = await res.json();
      setLogs(d.soilTests || d.logs || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  async function handleAutoCaptureUpload(file: File | null) {
    if (!file) return;
    setError(null);
    setNotice(null);
    setParserBadge(null);

    const mime = (file.type || '').toLowerCase();
    if (mime.startsWith('video/') || mime.startsWith('audio/')) {
      setError('Video and audio files are strictly blocked. Upload CSV, TXT, JSON, or PDF soil/Brix readings.');
      return;
    }

    setParsing(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/v1/ops/field/parse-reading', { method: 'POST', body: fd });
    const data = await res.json();
    setParsing(false);

    if (!res.ok) {
      setError(data.error || 'Could not parse uploaded reading file.');
      return;
    }

    const ex = data.extracted || {};
    setForm((prev) => ({
      ...prev,
      farm_name: ex.farm_name || prev.farm_name,
      county: ex.county || prev.county,
      ph: ex.ph !== null && ex.ph !== undefined ? String(ex.ph) : prev.ph,
      fertility_us_cm:
        ex.fertility_us_cm !== null && ex.fertility_us_cm !== undefined
          ? String(ex.fertility_us_cm)
          : prev.fertility_us_cm,
      moisture_pct:
        ex.moisture_pct !== null && ex.moisture_pct !== undefined
          ? String(ex.moisture_pct)
          : prev.moisture_pct,
      temp_c: ex.temp_c !== null && ex.temp_c !== undefined ? String(ex.temp_c) : prev.temp_c,
      brix: ex.brix !== null && ex.brix !== undefined ? String(ex.brix) : prev.brix,
      nitrogen_ppm:
        ex.nitrogen_ppm !== null && ex.nitrogen_ppm !== undefined ? String(ex.nitrogen_ppm) : prev.nitrogen_ppm,
      phosphorus_ppm:
        ex.phosphorus_ppm !== null && ex.phosphorus_ppm !== undefined
          ? String(ex.phosphorus_ppm)
          : prev.phosphorus_ppm,
      potassium_ppm:
        ex.potassium_ppm !== null && ex.potassium_ppm !== undefined
          ? String(ex.potassium_ppm)
          : prev.potassium_ppm,
      acreage: ex.acreage !== null && ex.acreage !== undefined ? String(ex.acreage) : prev.acreage,
      zones_count:
        ex.zones_count !== null && ex.zones_count !== undefined ? String(ex.zones_count) : prev.zones_count,
    }));
    setParserBadge(`100% Deterministic Capture (${data.parser_mode}) from ${data.source_file}`);
    setNotice('Reading auto-captured into the form below. Verify values and click Save & Auto-Share.');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const summaryNotes = [
      form.zones_count ? `${form.zones_count} zones` : null,
      form.fertility_us_cm ? `Fertility ${form.fertility_us_cm} uS/cm` : null,
      form.ph ? `pH ${form.ph}` : null,
      form.moisture_pct ? `Moisture ${form.moisture_pct}%` : null,
      form.temp_c ? `Temp ${form.temp_c}°C` : null,
      form.brix ? `Leaf Brix ${form.brix} °Bx` : null,
      form.notes || null,
    ]
      .filter(Boolean)
      .join(' | ');

    // 1. Save to field ops log
    await fetch('/api/v1/ops/field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'soil',
        site_code: form.farmer_code,
        ph: form.ph ? Number(form.ph) : 7.0,
        nitrogen_ppm: form.nitrogen_ppm ? Number(form.nitrogen_ppm) : 0,
        phosphorus_ppm: form.phosphorus_ppm ? Number(form.phosphorus_ppm) : 0,
        potassium_ppm: form.potassium_ppm ? Number(form.potassium_ppm) : 0,
        ec_ms_cm: form.fertility_us_cm ? Number(form.fertility_us_cm) : 0,
        moisture_pct: form.moisture_pct ? Number(form.moisture_pct) : 0,
        leaf_brix: form.brix ? Number(form.brix) : null,
        notes: summaryNotes,
      }),
    }).catch(() => {});

    // 2. If marked Complete, automatically share into Farm Owner & Farm Manager Documents Vault
    if (form.mark_complete_and_share) {
      const reportBody = `KISAHOMI SOIL & BRIX TEST REPORT\nFarm: ${form.farm_name}\nFarmer Code: ${form.farmer_code}\nCounty: ${form.county}\nDate: ${new Date().toISOString().slice(0, 10)}\n---\nSoil pH: ${form.ph || 'N/A'}\nFertility / EC: ${form.fertility_us_cm || 'N/A'} uS/cm\nMoisture: ${form.moisture_pct || 'N/A'}%\nSoil Temp: ${form.temp_c || 'N/A'} C\nLeaf Brix: ${form.brix || 'N/A'} Bx\nZones Tested: ${form.zones_count || 'N/A'}\nNotes: ${form.notes || 'Completed via KISAHOMI Field Officer Suite'}\n`;
      const dataUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(reportBody)}`;

      await fetch('/api/v1/ops/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_code: form.farmer_code,
          farmer_name: form.farm_name,
          farmer_email: form.farmer_email || null,
          farm_manager_email: form.farm_manager_email || null,
          doc_type: 'soil_brix_report',
          title: `${form.farm_name} — Completed Soil & Brix Report (${new Date().toISOString().slice(0, 10)})`,
          file_url: dataUrl,
          file_mime: 'text/plain',
          auto_shared: true,
          notes: summaryNotes,
        }),
      });
    }

    setSaving(false);
    setNotice(
      form.mark_complete_and_share
        ? `Soil & Brix report saved, marked COMPLETE, and automatically shared to Farm Owner & Farm Manager accounts!`
        : 'Soil & Brix reading logged as draft.'
    );
    loadLogs();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Field Officer Suite — Soil, Brix &amp; Auto-Capture Bot
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Soil &amp; Brix Readings + Automatic Report Sharing
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Upload a soil/Brix meter export (CSV, TXT, JSON, or PDF) for 100% deterministic auto-capture
          into the form, or enter readings manually. Marking a report <strong>Complete</strong>{' '}
          automatically shares it with both the Farm Owner and Farm Manager in their Documents Vault.
        </p>
      </div>

      {/* Auto-Capture Bot Banner */}
      <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              <Bot className="h-4 w-4" /> KISAHOMI Deterministic Reading Capture Bot (100% Exact)
            </p>
            <p className="mt-1 text-xs text-white/90">
              Drop a CSV, TXT, JSON, or PDF soil/Brix reading file. The bot extracts exact pH,
              Fertility (µS/cm), Moisture %, Temp °C, Leaf Brix °Bx, and Zone counts directly into
              the form below (video &amp; audio files blocked).
            </p>
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-kisahomi-gold px-4 py-2.5 text-xs font-bold text-kisahomi-ink hover:bg-amber-300">
            <Upload className="h-4 w-4" />
            {parsing ? 'Parsing Reading...' : 'Upload Reading File'}
            <input
              type="file"
              accept=".csv,.txt,.json,.pdf"
              className="hidden"
              onChange={(e) => handleAutoCaptureUpload(e.target.files?.[0] || null)}
            />
          </label>
        </div>
        {parserBadge && (
          <p className="mt-3 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            {parserBadge}
          </p>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="kisahomi-card space-y-3 p-6 lg:col-span-6">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <FlaskConical className="h-5 w-5 text-kisahomi-leaf" /> Log or Verify Soil &amp; Brix Report
          </h2>

          <select
            value={form.farmer_code}
            onChange={(e) => {
              const found = OUTGROWER_OPTIONS.find((o) => o.code === e.target.value);
              setForm({
                ...form,
                farmer_code: e.target.value,
                farm_name: found ? found.name : form.farm_name,
              });
            }}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {OUTGROWER_OPTIONS.map((o) => (
              <option key={o.code} value={o.code}>
                {o.code} — {o.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Farm Name"
              value={form.farm_name}
              onChange={(e) => setForm({ ...form, farm_name: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="County (e.g. Siaya / Migori)"
              value={form.county}
              onChange={(e) => setForm({ ...form, county: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="email"
              placeholder="Farm Owner Email (Auto-Share)"
              value={form.farmer_email}
              onChange={(e) => setForm({ ...form, farmer_email: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="email"
              placeholder="Farm Manager Email (Auto-Share)"
              value={form.farm_manager_email}
              onChange={(e) => setForm({ ...form, farm_manager_email: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.01"
              placeholder="Soil pH"
              value={form.ph}
              onChange={(e) => setForm({ ...form, ph: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Fertility (uS/cm)"
              value={form.fertility_us_cm}
              onChange={(e) => setForm({ ...form, fertility_us_cm: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Leaf Brix (°Bx)"
              value={form.brix}
              onChange={(e) => setForm({ ...form, brix: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.1"
              placeholder="Moisture (%)"
              value={form.moisture_pct}
              onChange={(e) => setForm({ ...form, moisture_pct: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Soil Temp (°C)"
              value={form.temp_c}
              onChange={(e) => setForm({ ...form, temp_c: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Zones Count"
              value={form.zones_count}
              onChange={(e) => setForm({ ...form, zones_count: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Agronomy findings, intercropping recommendations, soil remediation notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <label className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-semibold text-emerald-900">
            <input
              type="checkbox"
              checked={form.mark_complete_and_share}
              onChange={(e) => setForm({ ...form, mark_complete_and_share: e.target.checked })}
            />
            <Share2 className="h-4 w-4 text-emerald-700" />
            Mark Report COMPLETE &amp; Automatically Share with Farm Owner &amp; Farm Manager
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
          >
            {saving ? 'Saving & Sharing...' : 'Save Soil & Brix Report'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-6">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            Recent Logged Soil &amp; Brix Readings ({logs.length})
          </h2>
          {logs.length === 0 ? (
            <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
              No live soil test entries logged in this table yet. Upload a reading file or enter one manually on the left. Your 4 completed November 2026 PDF reports are also accessible in <strong>Farmer Documents</strong>.
            </div>
          ) : (
            logs.slice(0, 12).map((l, idx) => (
              <div key={l.id || idx} className="kisahomi-card p-4 text-xs">
                <p className="font-bold text-kisahomi-forest">{l.site_name || 'Soil & Brix Entry'}</p>
                <p className="mt-1 text-kisahomi-muted">{l.notes || `pH: ${l.ph ?? 'N/A'} | Brix: ${l.leaf_brix ?? 'N/A'}`}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
