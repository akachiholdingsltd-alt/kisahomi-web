'use client';

import { useEffect, useState } from 'react';
import { FALLBACK_SITES } from '@/lib/fallback-data';
import { Bug, CheckCircle2 } from 'lucide-react';

interface AnimalRow {
  id: string;
  tag_code: string;
  species: string;
  breed: string | null;
  status: string;
  metadata?: { notes?: string };
  sites?: { name?: string } | null;
}

export default function OpsLivestockPage() {
  const [animals, setAnimals] = useState<AnimalRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    site_code: 'KSH-HQ-OGERO',
    tag_code: `KSH-CIR-${Math.floor(100 + Math.random() * 900)}`,
    species: 'Apiary / Beehive',
    breed: 'Langstroth Hive',
    status: 'active',
    notes: '',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/livestock');
    if (res.ok) {
      const d = await res.json();
      setAnimals(d.animals || []);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/livestock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Registered ${form.species} (${form.tag_code.toUpperCase()}).`);
      setForm({ ...form, tag_code: `KSH-CIR-${Math.floor(100 + Math.random() * 900)}`, notes: '' });
      refresh();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Circular Food System (Lacamo Organics &times; KISAHOMI)
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Livestock, Apiary &amp; Vermicompost Registry
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track beehives, rabbitry units, red-worm vermicompost beds, poultry, and dairy/livestock
          across KISAHOMI HQ and farm sites.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Bug className="h-5 w-5 text-kisahomi-leaf" /> Register Circular / Livestock Unit
          </h2>
          <select
            value={form.site_code}
            onChange={(e) => setForm({ ...form, site_code: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
          >
            {FALLBACK_SITES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Tag / Unit Code"
              value={form.tag_code}
              onChange={(e) => setForm({ ...form, tag_code: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
            />
            <select
              value={form.species}
              onChange={(e) => setForm({ ...form, species: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              <option value="Apiary / Beehive">Apiary / Beehive</option>
              <option value="Rabbitry">Rabbitry</option>
              <option value="Vermicompost Bed (Red-Worms)">Vermicompost Bed (Red-Worms)</option>
              <option value="Indigenous Poultry">Indigenous Poultry</option>
              <option value="Dairy Cattle / Goats">Dairy Cattle / Goats</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Breed / Hive Type (e.g. Langstroth, New Zealand White)"
            value={form.breed}
            onChange={(e) => setForm({ ...form, breed: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Colony strength, breeding notes, or compost yield notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Saving...' : 'Save Unit'}
          </button>
        </form>

        <div className="kisahomi-card p-6 lg:col-span-7">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            Active Units ({animals.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {animals.length === 0 ? (
              <p className="text-xs text-kisahomi-muted">
                No circular or livestock units registered yet.
              </p>
            ) : (
              animals.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl bg-kisahomi-cream px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-kisahomi-forest">
                      {a.species}{' '}
                      <span className="font-mono text-xs text-kisahomi-leaf">({a.tag_code})</span>
                    </p>
                    <p className="text-xs text-kisahomi-muted">
                      {a.breed || 'Standard'} &bull; {a.sites?.name || 'KISAHOMI HQ'}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold capitalize text-kisahomi-forest">
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
