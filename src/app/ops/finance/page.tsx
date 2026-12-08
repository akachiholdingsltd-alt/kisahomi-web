'use client';

import { useEffect, useState } from 'react';
import { Calculator, Receipt, PlusCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { KISAHOMI_ITEM_CODES } from '@/lib/kisahomi-codes';

interface CostSheet {
  id: string;
  item_code: string;
  item_name: string;
  site_label: string;
  batch_units: number;
  unit_label: string;
  monthly_salary_kes: number;
  working_days_per_month: number;
  days_spent: number;
  labour_cost_kes: number;
  total_materials_kes: number;
  total_batch_cost_kes: number;
  cost_per_unit_kes: number;
  selling_price_kes: number;
  gross_profit_per_unit_kes: number;
  margin_pct: number;
}

interface OrderJob {
  id: string;
  job_ref: string;
  item_code: string | null;
  item_name: string;
  quantity: number;
  revenue_kes: number;
  production_cost_kes: number;
  aggregation_transport_kes: number;
  packaging_kes: number;
  delivery_kes: number;
  other_expenses_kes: number;
  gross_profit_kes: number;
  net_profit_kes: number;
  status: string;
}

export default function OpsFinancePage() {
  const [tab, setTab] = useState<'unit_cost' | 'order_jobs'>('unit_cost');
  const [costSheets, setCostSheets] = useState<CostSheet[]>([]);
  const [jobExpenses, setJobExpenses] = useState<OrderJob[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Pre-filled with user's exact real WPF benchmark: KES 11,500/mo, 3 days for 2,000 hibiscus seedlings
  const [costForm, setCostForm] = useState({
    item_code: 'KSH-SDL-HIB',
    item_name: 'Roselle Hibiscus Seedlings',
    site_label: 'WPF Nursery Block',
    batch_units: '2000',
    unit_label: 'seedlings',
    monthly_salary_kes: '11500',
    working_days_per_month: '26',
    days_spent: '3',
    selling_price_kes: '35',
  });

  const [materials, setMaterials] = useState<Array<{ label: string; amount_kes: string }>>([
    { label: 'Potting Bags (2,000 pcs)', amount_kes: '2400' },
    { label: 'Nursery Media / Vermicompost & Soil', amount_kes: '1200' },
    { label: 'Certified Roselle Hibiscus Seeds', amount_kes: '800' },
  ]);

  const [jobForm, setJobForm] = useState({
    job_ref: `JOB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    item_code: 'KSH-SDL-HIB',
    item_name: 'Roselle Hibiscus Seedlings Order',
    quantity: '2000',
    revenue_kes: '70000',
    production_cost_kes: '5727',
    aggregation_transport_kes: '2500',
    packaging_kes: '1000',
    delivery_kes: '3000',
    other_expenses_kes: '0',
    status: 'open',
  });

  async function loadData() {
    const res = await fetch('/api/v1/ops/costing');
    if (!res.ok) return;
    const d = await res.json();
    setCostSheets(d.costSheets || []);
    setJobExpenses(d.jobExpenses || []);
  }

  useEffect(() => {
    loadData();
  }, []);

  // Live preview calculations for Unit Production Cost
  const batchUnits = Math.max(1, Number(costForm.batch_units || 1));
  const dailySalary = Number(costForm.monthly_salary_kes || 0) / Math.max(1, Number(costForm.working_days_per_month || 26));
  const labourCost = dailySalary * Number(costForm.days_spent || 0);
  const labourPerUnit = labourCost / batchUnits;
  const totalMaterials = materials.reduce((sum, m) => sum + Number(m.amount_kes || 0), 0);
  const totalBatchCost = labourCost + totalMaterials;
  const costPerUnit = totalBatchCost / batchUnits;
  const sellingPrice = Number(costForm.selling_price_kes || 0);
  const grossProfitPerUnit = sellingPrice - costPerUnit;
  const marginPct = sellingPrice > 0 ? (grossProfitPerUnit / sellingPrice) * 100 : 0;

  async function handleSaveCostSheet(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/costing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'cost_sheet',
        ...costForm,
        batch_units: Number(costForm.batch_units),
        monthly_salary_kes: Number(costForm.monthly_salary_kes),
        working_days_per_month: Number(costForm.working_days_per_month),
        days_spent: Number(costForm.days_spent),
        selling_price_kes: Number(costForm.selling_price_kes),
        materials_breakdown: materials.map((m) => ({
          label: m.label,
          amount_kes: Number(m.amount_kes || 0),
        })),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Production Cost Sheet saved for ${costForm.item_name}! Exact unit cost: KES ${costPerUnit.toFixed(2)}`);
      loadData();
    }
  }

  async function handleSaveOrderJob(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/costing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'order_job',
        ...jobForm,
        quantity: Number(jobForm.quantity),
        revenue_kes: Number(jobForm.revenue_kes),
        production_cost_kes: Number(jobForm.production_cost_kes),
        aggregation_transport_kes: Number(jobForm.aggregation_transport_kes),
        packaging_kes: Number(jobForm.packaging_kes),
        delivery_kes: Number(jobForm.delivery_kes),
        other_expenses_kes: Number(jobForm.other_expenses_kes),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Order Job ${jobForm.job_ref} saved with live Gross & Net Profit calculation!`);
      setJobForm({
        ...jobForm,
        job_ref: `JOB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      });
      loadData();
    }
  }

  async function handleCloseJob(jobId: string) {
    const res = await fetch('/api/v1/ops/costing', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: jobId, status: 'delivered_closed' }),
    });
    if (res.ok) {
      setNotice('Order job marked Delivered & Closed — final profit locked into financial reporting.');
      loadData();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Enterprise Accounting, Unit Costing &amp; Job Profitability
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Operating Expenses, Production Costing &amp; Profit Margins
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Calculate exact step-by-step production costs (potting bags, media, seeds + daily labour
          derived from monthly salary) and track every order job from open to delivery for accurate
          Gross &amp; Net Profit per item.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('unit_cost')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'unit_cost'
              ? 'bg-kisahomi-forest text-white'
              : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          <Calculator className="h-4 w-4" /> Step-by-Step Unit Production Costing ({costSheets.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('order_jobs')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'order_jobs'
              ? 'bg-kisahomi-forest text-white'
              : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          <Receipt className="h-4 w-4" /> Order Job Expenses &amp; Net Profit ({jobExpenses.length})
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}

      {tab === 'unit_cost' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveCostSheet} className="kisahomi-card space-y-3 p-6 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Crop / Seedling Step-by-Step Cost Calculator
            </h2>

            <select
              value={costForm.item_code}
              onChange={(e) => {
                const found = KISAHOMI_ITEM_CODES.find((c) => c.code === e.target.value);
                setCostForm({
                  ...costForm,
                  item_code: e.target.value,
                  item_name: found ? found.name : costForm.item_name,
                  unit_label: found ? found.defaultUnit : costForm.unit_label,
                });
              }}
              className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              {KISAHOMI_ITEM_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Site / Nursery Block (e.g. WPF)"
                value={costForm.site_label}
                onChange={(e) => setCostForm({ ...costForm, site_label: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Units Produced (e.g. 2000)"
                value={costForm.batch_units}
                onChange={(e) => setCostForm({ ...costForm, batch_units: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/40 p-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-forest">
                Labour Costing Formula (Monthly Salary &divide; Working Days &times; Days Spent)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-kisahomi-muted">Monthly Salary (KES)</label>
                  <input
                    type="number"
                    value={costForm.monthly_salary_kes}
                    onChange={(e) => setCostForm({ ...costForm, monthly_salary_kes: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-kisahomi-muted">Work Days / Mo</label>
                  <input
                    type="number"
                    value={costForm.working_days_per_month}
                    onChange={(e) => setCostForm({ ...costForm, working_days_per_month: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-kisahomi-muted">Days Spent</label>
                  <input
                    type="number"
                    step="0.5"
                    value={costForm.days_spent}
                    onChange={(e) => setCostForm({ ...costForm, days_spent: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <p className="text-xs font-semibold text-kisahomi-forest">
                Daily Rate: KES {dailySalary.toFixed(2)}/day &rarr; Batch Labour: KES {labourCost.toFixed(2)} (KES{' '}
                {labourPerUnit.toFixed(2)} per {costForm.unit_label})
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-kisahomi-forest">Step-by-Step Materials &amp; Inputs</p>
                <button
                  type="button"
                  onClick={() => setMaterials([...materials, { label: '', amount_kes: '0' }])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-kisahomi-leaf hover:underline"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Add Input Line
                </button>
              </div>
              {materials.map((m, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Material (e.g. Potting Bags, Biochar)"
                    value={m.label}
                    onChange={(e) => {
                      const next = [...materials];
                      next[idx].label = e.target.value;
                      setMaterials(next);
                    }}
                    className="flex-1 rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="KES"
                    value={m.amount_kes}
                    onChange={(e) => {
                      const next = [...materials];
                      next[idx].amount_kes = e.target.value;
                      setMaterials(next);
                    }}
                    className="w-28 rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setMaterials(materials.filter((_, i) => i !== idx))}
                    className="rounded-lg border border-red-200 px-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label className="text-xs font-bold text-kisahomi-forest">Selling Price per Unit (KES)</label>
              <input
                type="number"
                step="0.01"
                required
                value={costForm.selling_price_kes}
                onChange={(e) => setCostForm({ ...costForm, selling_price_kes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>

            {/* Live Margin Preview */}
            <div className="rounded-2xl bg-kisahomi-forest p-4 text-white">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] uppercase text-kisahomi-gold">Cost / Unit</p>
                  <p className="font-serif text-lg font-bold">KES {costPerUnit.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-kisahomi-gold">Gross Profit / Unit</p>
                  <p className="font-serif text-lg font-bold">KES {grossProfitPerUnit.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-kisahomi-gold">Profit Margin</p>
                  <p className="font-serif text-lg font-bold">{marginPct.toFixed(1)}%</p>
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] text-white/85">
                Total Batch Cost: KES {totalBatchCost.toFixed(2)} (Labour KES {labourCost.toFixed(2)} + Materials KES{' '}
                {totalMaterials.toFixed(2)}) for {batchUnits.toLocaleString()} {costForm.unit_label}
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-kisahomi-gold py-2.5 text-xs font-bold text-kisahomi-ink hover:bg-amber-300 disabled:opacity-50"
            >
              {saving ? 'Saving Cost Sheet...' : 'Save Official Unit Cost Sheet'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-6">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Saved Plant &amp; Product Cost Sheets ({costSheets.length})
            </h2>
            {costSheets.length === 0 ? (
              <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
                No production cost sheets saved yet. Click <strong>Save Official Unit Cost Sheet</strong> on the left to record your first plant costing benchmark.
              </div>
            ) : (
              costSheets.map((s) => (
                <div key={s.id} className="kisahomi-card p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono font-bold text-kisahomi-forest">
                      {s.item_code}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      {Number(s.margin_pct).toFixed(1)}% Margin
                    </span>
                  </div>
                  <p className="text-sm font-bold text-kisahomi-forest">
                    {s.item_name} ({s.batch_units.toLocaleString()} {s.unit_label} &bull; {s.site_label})
                  </p>
                  <p className="text-kisahomi-muted">
                    Labour: KES {Number(s.labour_cost_kes).toFixed(2)} ({s.days_spent}d @ KES {s.monthly_salary_kes}/mo) &bull; Materials: KES{' '}
                    {Number(s.total_materials_kes).toFixed(2)}
                  </p>
                  <p className="font-semibold text-kisahomi-ink">
                    Unit Cost: KES {Number(s.cost_per_unit_kes).toFixed(2)} &bull; Selling Price: KES{' '}
                    {Number(s.selling_price_kes).toFixed(2)} &bull; Profit/Unit: KES{' '}
                    {Number(s.gross_profit_per_unit_kes).toFixed(2)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveOrderJob} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Open Order Job Expense Ledger
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Job Ref (e.g. JOB-2026-101)"
                value={jobForm.job_ref}
                onChange={(e) => setJobForm({ ...jobForm, job_ref: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
              <input
                type="number"
                required
                placeholder="Quantity"
                value={jobForm.quantity}
                onChange={(e) => setJobForm({ ...jobForm, quantity: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Order Item Name"
              value={jobForm.item_name}
              onChange={(e) => setJobForm({ ...jobForm, item_name: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                placeholder="Order Revenue (KES)"
                value={jobForm.revenue_kes}
                onChange={(e) => setJobForm({ ...jobForm, revenue_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Production Cost (KES)"
                value={jobForm.production_cost_kes}
                onChange={(e) => setJobForm({ ...jobForm, production_cost_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                placeholder="Aggregation/Transport"
                value={jobForm.aggregation_transport_kes}
                onChange={(e) => setJobForm({ ...jobForm, aggregation_transport_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Packaging"
                value={jobForm.packaging_kes}
                onChange={(e) => setJobForm({ ...jobForm, packaging_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Client Delivery"
                value={jobForm.delivery_kes}
                onChange={(e) => setJobForm({ ...jobForm, delivery_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
            >
              {saving ? 'Logging Job...' : 'Open Job & Calculate Profit'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Order Jobs — Gross &amp; Net Profit ({jobExpenses.length})
            </h2>
            {jobExpenses.length === 0 ? (
              <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
                No order job ledgers logged yet. Open a job on the left to track expenses from farm to final delivery.
              </div>
            ) : (
              jobExpenses.map((j) => (
                <div key={j.id} className="kisahomi-card flex flex-col justify-between gap-2 p-4 text-xs sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono font-bold text-kisahomi-forest">
                        {j.job_ref}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          j.status === 'delivered_closed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {j.status.replaceAll('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-kisahomi-forest">
                      {j.item_name} (Qty: {j.quantity})
                    </p>
                    <p className="text-kisahomi-muted">
                      Revenue: KES {Number(j.revenue_kes).toLocaleString()} &bull; Gross Profit: KES{' '}
                      {Number(j.gross_profit_kes).toLocaleString()} &bull;{' '}
                      <strong className="text-kisahomi-forest">
                        Net Profit: KES {Number(j.net_profit_kes).toLocaleString()}
                      </strong>
                    </p>
                  </div>
                  {j.status !== 'delivered_closed' && (
                    <button
                      type="button"
                      onClick={() => handleCloseJob(j.id)}
                      className="rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Mark Delivered &amp; Close Job
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
