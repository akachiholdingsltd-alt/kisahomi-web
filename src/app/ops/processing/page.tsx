'use client';

import { useEffect, useState } from 'react';
import { Factory, CheckCircle2, Clock, PlusCircle } from 'lucide-react';
import { KISAHOMI_ITEM_CODES, VALUE_ADDITION_UNITS } from '@/lib/kisahomi-codes';

interface ProcessingTicket {
  id: string;
  ticket_code: string;
  crop_code: string;
  product_name: string;
  value_addition_type: string;
  source_location: string;
  input_qty: number;
  input_unit: string;
  output_qty: number | null;
  output_unit: string;
  status: string;
  notes: string | null;
  created_at: string;
  closed_at: string | null;
}

const VALUE_ADDITION_OPTIONS = [
  'Steam Distillation (Essential Oils — ml / L)',
  'Cold-Press Oil Extraction (ml / L)',
  'Solar / Shade Drying (Flowers, Leaves & AIVs — g / kg)',
  'Fine Milling & Sieving (Powders & Flours — g / kg)',
  'Raw Honey Extraction & Jarring (jars / kg)',
  'Bio-Input Formulation (Vermicompost / Vermitea / Biochar — kg / L)',
  'Grading, Cleaning & Export Packaging (kg / packs)',
];

export default function OpsProcessingPage() {
  const [tickets, setTickets] = useState<ProcessingTicket[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [closeOutputs, setCloseOutputs] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    crop_code: 'KSH-CRP-LEM',
    product_name: 'Steam-Distilled Lemongrass Essential Oil',
    value_addition_type: VALUE_ADDITION_OPTIONS[0],
    source_location: 'KISAHOMI HQ & Siaya County Aggregation Centre',
    input_qty: '',
    input_unit: 'kg',
    output_unit: 'ml',
    output_qty: '',
    notes: '',
  });

  async function loadTickets() {
    const res = await fetch('/api/v1/ops/processing');
    if (!res.ok) return;
    const d = await res.json();
    setTickets(d.tickets || []);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function handleOpenTicket(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/processing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        input_qty: Number(form.input_qty),
        output_qty: form.output_qty ? Number(form.output_qty) : null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) {
      setNotice(
        form.output_qty
          ? `Ticket ${d.ticket?.ticket_code || ''} logged and CLOSED with final output.`
          : `Open processing ticket ${d.ticket?.ticket_code || ''} created — log final output when processing completes.`
      );
      setForm({ ...form, input_qty: '', output_qty: '', notes: '' });
      loadTickets();
    }
  }

  async function handleCloseTicket(ticket: ProcessingTicket) {
    const val = Number(closeOutputs[ticket.id]);
    if (Number.isNaN(val) || val <= 0) return;
    const res = await fetch('/api/v1/ops/processing', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: ticket.id, output_qty: val, output_unit: ticket.output_unit }),
    });
    if (res.ok) {
      setNotice(`Ticket ${ticket.ticket_code} CLOSED with final output ${val} ${ticket.output_unit}!`);
      loadTickets();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          KISAHOMI HQ Multi-Unit Value Addition
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Processing &amp; Value-Addition Runs
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Open a ticket when raw produce arrives, then close it once final output is measured in the
          exact unit for that product: <strong>ml / L</strong> for oils, <strong>g / kg</strong> for
          powders &amp; dried flowers, or <strong>jars / packs / bottles</strong> for packaged goods.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleOpenTicket} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <PlusCircle className="h-5 w-5 text-kisahomi-leaf" /> Open Processing Ticket
          </h2>

          <select
            value={form.crop_code}
            onChange={(e) => {
              const found = KISAHOMI_ITEM_CODES.find((c) => c.code === e.target.value);
              setForm({
                ...form,
                crop_code: e.target.value,
                product_name: found ? found.name : form.product_name,
              });
            }}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {KISAHOMI_ITEM_CODES.filter((c) => ['crop', 'processed', 'bio_input'].includes(c.category)).map(
              (c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              )
            )}
          </select>

          <input
            type="text"
            required
            placeholder="Finished Product Name"
            value={form.product_name}
            onChange={(e) => setForm({ ...form, product_name: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <select
            value={form.value_addition_type}
            onChange={(e) => setForm({ ...form, value_addition_type: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {VALUE_ADDITION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            placeholder="Received From (e.g. KISAHOMI HQ & Siaya Hub)"
            value={form.source_location}
            onChange={(e) => setForm({ ...form, source_location: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              required
              placeholder="Received Raw Qty"
              value={form.input_qty}
              onChange={(e) => setForm({ ...form, input_qty: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Input Unit (kg, L)"
              value={form.input_unit}
              onChange={(e) => setForm({ ...form, input_unit: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.output_unit}
              onChange={(e) => setForm({ ...form, output_unit: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              {VALUE_ADDITION_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Final Output (leave blank to keep OPEN)"
              value={form.output_qty}
              onChange={(e) => setForm({ ...form, output_qty: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Processing notes (drying temperature, moisture %, oil yield notes)..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Open Processing Ticket'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Factory className="h-5 w-5 text-kisahomi-leaf" /> Live Processing Tickets ({tickets.length})
          </h2>

          {tickets.length === 0 ? (
            <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
              No processing runs logged yet. Open a ticket on the left when raw produce arrives — all sample data has been removed.
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="kisahomi-card space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono text-[11px] font-bold text-kisahomi-forest">
                      {t.ticket_code}
                    </span>
                    <span className="font-mono text-[11px] text-kisahomi-muted">{t.crop_code}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      t.status === 'closed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.status === 'closed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {t.status}
                  </span>
                </div>

                <p className="text-sm font-bold text-kisahomi-forest">{t.product_name}</p>
                <p className="text-xs text-kisahomi-muted">
                  {t.value_addition_type} &bull; Source: {t.source_location}
                </p>
                <p className="text-xs font-semibold text-kisahomi-ink">
                  Received Input: {t.input_qty} {t.input_unit} &rarr; Final Output:{' '}
                  {t.output_qty !== null ? `${t.output_qty} ${t.output_unit}` : `Pending (${t.output_unit})`}
                </p>

                {t.status !== 'closed' && (
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder={`Enter final output (${t.output_unit})`}
                      value={closeOutputs[t.id] || ''}
                      onChange={(e) => setCloseOutputs({ ...closeOutputs, [t.id]: e.target.value })}
                      className="rounded-xl border border-kisahomi-forest/20 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleCloseTicket(t)}
                      className="rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Log Final Output &amp; Close Ticket
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
