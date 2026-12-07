'use client';

import { useEffect, useState } from 'react';
import { Receipt, CalendarClock, CheckCircle2 } from 'lucide-react';

interface ExpenseRow {
  id: string;
  amount_kes: number;
  mpesa_receipt_code: string | null;
  created_at: string;
  raw_callback?: { org_entity?: string; category?: string; description?: string };
}

interface PeriodRow {
  id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  status: 'open' | 'closing' | 'locked';
}

export default function OpsFinancePage() {
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [expForm, setExpForm] = useState({
    org_entity: 'akachi',
    category: 'Field Labour & Transport',
    description: '',
    amount_kes: '',
    mpesa_receipt_code: '',
  });

  const [perForm, setPerForm] = useState({
    name: 'December 2026',
    starts_on: '2026-12-01',
    ends_on: '2026-12-31',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/finance');
    if (res.ok) {
      const d = await res.json();
      setExpenses(d.expenses || []);
      setPeriods(d.periods || []);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function logExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'expense',
        ...expForm,
        amount_kes: Number(expForm.amount_kes),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Operating expense recorded.');
      setExpForm({ ...expForm, description: '', amount_kes: '', mpesa_receipt_code: '' });
      refresh();
    }
  }

  async function createPeriod(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'period', ...perForm }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Accounting period "${perForm.name}" opened.`);
      refresh();
    }
  }

  async function setPeriodStatus(id: string, status: 'open' | 'closing' | 'locked') {
    await fetch('/api/v1/ops/finance', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'period_status', id, status }),
    });
    setPeriods((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  const akachiTotal = expenses
    .filter((e) => e.raw_callback?.org_entity === 'akachi')
    .reduce((s, r) => s + Number(r.amount_kes || 0), 0);
  const lacamoTotal = expenses
    .filter((e) => e.raw_callback?.org_entity === 'lacamo')
    .reduce((s, r) => s + Number(r.amount_kes || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Financial Controls &amp; Role-Based Expense Ledger
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Operating Expenses &amp; Accounting Periods
        </h1>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Akachi Logged Expenses (Deductible)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            KES {akachiTotal.toLocaleString()}
          </p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Lacamo Logged Expenses (Deductible)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            KES {lacamoTotal.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Expense Form */}
        <form onSubmit={logExpense} className="kisahomi-card space-y-3 p-6 lg:col-span-6">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Receipt className="h-5 w-5 text-kisahomi-leaf" /> Log Operating Expense
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={expForm.org_entity}
              onChange={(e) => setExpForm({ ...expForm, org_entity: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
            >
              <option value="akachi">Akachi Ventures Ltd</option>
              <option value="lacamo">Lacamo Organics Ltd</option>
              <option value="joint">Joint KISAHOMI Expense</option>
            </select>
            <input
              type="text"
              required
              placeholder="Category"
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Expense description (e.g. Ruai packaging pouches & courier)"
            value={expForm.description}
            onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min="1"
              placeholder="Amount (KES)"
              value={expForm.amount_kes}
              onChange={(e) => setExpForm({ ...expForm, amount_kes: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="M-Pesa / Receipt Ref"
              value={expForm.mpesa_receipt_code}
              onChange={(e) => setExpForm({ ...expForm, mpesa_receipt_code: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs uppercase"
            />
          </div>
          <button type="submit" disabled={saving} className="kisahomi-btn-primary">
            {saving ? 'Recording...' : 'Record Expense'}
          </button>
        </form>

        {/* Accounting Periods */}
        <div className="kisahomi-card space-y-4 p-6 lg:col-span-6">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <CalendarClock className="h-5 w-5 text-kisahomi-forest" /> Monthly Accounting Periods
          </h2>
          <form onSubmit={createPeriod} className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={perForm.name}
              onChange={(e) => setPerForm({ ...perForm, name: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-1.5 text-xs"
            />
            <input
              type="date"
              required
              value={perForm.starts_on}
              onChange={(e) => setPerForm({ ...perForm, starts_on: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-2 py-1.5 text-xs"
            />
            <button type="submit" disabled={saving} className="kisahomi-btn-primary px-3 py-1.5 text-xs">
              Open Period
            </button>
          </form>

          <div className="space-y-2">
            {periods.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-kisahomi-cream px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-kisahomi-forest">{p.name}</p>
                  <p className="text-kisahomi-muted">
                    {p.starts_on} &rarr; {p.ends_on}
                  </p>
                </div>
                <select
                  value={p.status}
                  onChange={(e) =>
                    setPeriodStatus(p.id, e.target.value as 'open' | 'closing' | 'locked')
                  }
                  className="rounded-lg border border-kisahomi-forest/20 bg-white px-2 py-1 font-semibold capitalize text-kisahomi-forest"
                >
                  <option value="open">Open</option>
                  <option value="closing">Closing</option>
                  <option value="locked">Locked</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expense Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
            <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase text-kisahomi-forest">
              <tr>
                <th className="px-4 py-3">Date &amp; Description</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Amount (KES)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kisahomi-forest/10">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-kisahomi-muted">
                    No operating expenses logged yet.
                  </td>
                </tr>
              ) : (
                expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-kisahomi-forest">
                        {ex.raw_callback?.description}
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        {new Date(ex.created_at).toLocaleDateString()}{' '}
                        {ex.mpesa_receipt_code ? `• Ref ${ex.mpesa_receipt_code}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize">{ex.raw_callback?.org_entity}</td>
                    <td className="px-4 py-3 text-xs text-kisahomi-muted">
                      {ex.raw_callback?.category}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                      KES {Number(ex.amount_kes).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
