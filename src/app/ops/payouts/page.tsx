'use client';

import { useEffect, useState } from 'react';
import { Wallet, CheckCircle2, Clock, XCircle, Send, Printer } from 'lucide-react';

interface PayoutTx {
  id: string;
  payout_ref: string;
  outgrower_name: string;
  outgrower_email: string | null;
  outgrower_phone: string | null;
  aggregation_movement_code: string | null;
  crop_or_product: string;
  accepted_weight_kg: number;
  amount_kes: number;
  payment_method: string;
  submitted_tx_code: string;
  farmer_confirmed_tx_code: string | null;
  status: 'open' | 'completed' | 'cancelled';
  cancel_reason: string | null;
  submitted_by_email: string;
  confirmed_at: string | null;
  closed_at: string | null;
  created_at: string;
}

export default function OpsPayoutsPage() {
  const [transactions, setTransactions] = useState<PayoutTx[]>([]);
  const [counts, setCounts] = useState({
    completed: 0,
    open: 0,
    cancelled: 0,
    totalCompletedKes: 0,
    totalOpenKes: 0,
  });
  const [filter, setFilter] = useState<'all' | 'open' | 'completed' | 'cancelled'>('all');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    outgrower_name: '',
    outgrower_email: '',
    outgrower_phone: '',
    aggregation_movement_code: '',
    crop_or_product: 'Organic Dried Hibiscus (Roselle)',
    accepted_weight_kg: '',
    amount_kes: '',
    payment_method: 'M-Pesa',
    submitted_tx_code: '',
    notes: '',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/payout-transactions');
    if (res.ok) {
      const d = await res.json();
      setTransactions(d.transactions || []);
      if (d.counts) setCounts(d.counts);
      if (d.notice) setNotice(d.notice);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleSubmitPayout(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const res = await fetch('/api/v1/ops/payout-transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        accepted_weight_kg: Number(form.accepted_weight_kg || 0),
        amount_kes: Number(form.amount_kes || 0),
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not submit payout.');
      return;
    }
    setNotice(
      `Payment ${d.payoutRef} submitted as OPEN. The farmer can now confirm receipt using transaction code ${form.submitted_tx_code.toUpperCase()} in their account to close it.`
    );
    setForm({
      ...form,
      outgrower_name: '',
      outgrower_email: '',
      outgrower_phone: '',
      aggregation_movement_code: '',
      accepted_weight_kg: '',
      amount_kes: '',
      submitted_tx_code: '',
      notes: '',
    });
    refresh();
  }

  async function handleCancel(tx: PayoutTx) {
    const reason = prompt(`Enter cancellation reason for ${tx.payout_ref} (${tx.outgrower_name}):`);
    if (!reason || reason.trim().length < 4) return;
    const res = await fetch('/api/v1/ops/payout-transactions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tx.id, cancel_reason: reason.trim() }),
    });
    if (res.ok) {
      setNotice(`Transaction ${tx.payout_ref} cancelled and logged.`);
      refresh();
    }
  }

  const visible =
    filter === 'all' ? transactions : transactions.filter((t) => t.status === filter);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Closed-Loop Outgrower Settlement &amp; Verification
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            Outgrower Payouts &amp; Receipt Confirmations
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Submit payment transaction codes after produce is received in good condition &amp;
            weighed. Each payout stays <strong>Open</strong> until the farmer confirms the exact
            transaction code on the app and clicks <strong>Close</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="kisahomi-btn-secondary print:hidden"
        >
          <Printer className="h-4 w-4" /> Print Payout Ledger
        </button>
      </div>

      {/* Live Transaction Counters */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="kisahomi-card p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Completed
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            {counts.completed}
          </p>
          <p className="mt-0.5 text-xs text-kisahomi-muted">
            KES {counts.totalCompletedKes.toLocaleString()} confirmed
          </p>
        </div>

        <div className="kisahomi-card p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-700">
            <Clock className="h-4 w-4" /> Open (Awaiting Farmer)
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">{counts.open}</p>
          <p className="mt-0.5 text-xs text-kisahomi-muted">
            KES {counts.totalOpenKes.toLocaleString()} pending close
          </p>
        </div>

        <div className="kisahomi-card p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-red-700">
            <XCircle className="h-4 w-4" /> Cancelled
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            {counts.cancelled}
          </p>
          <p className="mt-0.5 text-xs text-kisahomi-muted">With logged reasons</p>
        </div>

        <div className="rounded-2xl bg-kisahomi-forest p-5 text-kisahomi-cream shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-kisahomi-gold">
            <Wallet className="h-4 w-4" /> Total Transactions
          </div>
          <p className="mt-2 font-serif text-3xl font-bold">{transactions.length}</p>
          <p className="mt-0.5 text-xs text-kisahomi-cream/80">100% audit-trailed</p>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Submit Payment Form */}
        <form
          onSubmit={handleSubmitPayout}
          className="kisahomi-card space-y-3 p-6 lg:col-span-5 print:hidden"
        >
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Send className="h-5 w-5 text-kisahomi-leaf" /> Submit Outgrower Payment
          </h2>
          <input
            type="text"
            required
            placeholder="Farmer / Outgrower Full Name"
            value={form.outgrower_name}
            onChange={(e) => setForm({ ...form, outgrower_name: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              required
              placeholder="Farmer Account Email"
              value={form.outgrower_email}
              onChange={(e) => setForm({ ...form, outgrower_email: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              placeholder="M-Pesa Phone (+254...)"
              value={form.outgrower_phone}
              onChange={(e) => setForm({ ...form, outgrower_phone: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Crop / Produce Delivered"
              value={form.crop_or_product}
              onChange={(e) => setForm({ ...form, crop_or_product: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Aggregation Receipt # (e.g. AGG-...)"
              value={form.aggregation_movement_code}
              onChange={(e) => setForm({ ...form, aggregation_movement_code: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.1"
              required
              placeholder="Accepted Weight (kg)"
              value={form.accepted_weight_kg}
              onChange={(e) => setForm({ ...form, accepted_weight_kg: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Amount Paid (KES)"
              value={form.amount_kes}
              onChange={(e) => setForm({ ...form, amount_kes: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="M-Pesa">M-Pesa</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
            <input
              type="text"
              required
              placeholder="Transaction Code (e.g. UCD81K9P2L)"
              value={form.submitted_tx_code}
              onChange={(e) =>
                setForm({ ...form, submitted_tx_code: e.target.value.toUpperCase() })
              }
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs uppercase"
            />
          </div>
          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Submitting...' : 'Submit Payment (Open for Farmer Confirmation)'}
          </button>
        </form>

        {/* Transaction Ledger */}
        <div className="kisahomi-card p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Payout Transactions ({visible.length})
            </h2>
            <div className="flex gap-1.5 print:hidden">
              {(['all', 'open', 'completed', 'cancelled'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize ${
                    filter === f
                      ? 'bg-kisahomi-forest text-white'
                      : 'bg-kisahomi-cream text-kisahomi-forest'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {visible.length === 0 ? (
              <p className="rounded-xl bg-kisahomi-cream p-6 text-center text-xs text-kisahomi-muted">
                No transactions in this status.
              </p>
            ) : (
              visible.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-kisahomi-forest/10 bg-kisahomi-cream p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-kisahomi-forest">{t.payout_ref}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        t.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : t.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-kisahomi-forest">
                    {t.outgrower_name} — KES {Number(t.amount_kes).toLocaleString()} ({t.payment_method})
                  </p>
                  <p className="mt-0.5 text-kisahomi-muted">
                    {t.crop_or_product} ({t.accepted_weight_kg} kg) &bull; Tx Code:{' '}
                    <strong className="font-mono text-kisahomi-forest">{t.submitted_tx_code}</strong>
                    {t.aggregation_movement_code ? ` • Receipt: ${t.aggregation_movement_code}` : ''}
                  </p>
                  {t.status === 'completed' && t.confirmed_at && (
                    <p className="mt-1 font-semibold text-emerald-700">
                      Farmer confirmed code {t.farmer_confirmed_tx_code} &amp; closed on{' '}
                      {new Date(t.confirmed_at).toLocaleString()}
                    </p>
                  )}
                  {t.status === 'cancelled' && t.cancel_reason && (
                    <p className="mt-1 font-semibold text-red-700">
                      Cancelled Reason: {t.cancel_reason}
                    </p>
                  )}
                  {t.status === 'open' && (
                    <div className="mt-2 flex items-center justify-between print:hidden">
                      <span className="text-[11px] text-amber-800">
                        Waiting for farmer ({t.outgrower_email || 'no email'}) to confirm code &amp;
                        close
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCancel(t)}
                        className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                      >
                        Cancel with Reason
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
