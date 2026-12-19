'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  TrendingUp,
  PlusCircle,
  Trash2,
  Receipt,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  FARMER_STAGES,
  EXPENSE_CATEGORIES,
  getStageServiceFee,
  getCategoryLabel,
} from '@/lib/farmer-journey';

interface JourneyRecord {
  id: string;
  site_code: string;
  farmer_name: string;
  farmer_email: string | null;
  acreage: number;
  current_stage: number;
  stage_1_completed_at: string | null;
  stage_2_completed_at: string | null;
  stage_3_completed_at: string | null;
  stage_4_completed_at: string | null;
  stage_5_completed_at: string | null;
  stage_6_completed_at: string | null;
  notes: string | null;
}

interface ExpenditureRow {
  id: string;
  site_code: string;
  expense_date: string;
  stage_number: number;
  category: string;
  description: string;
  amount_kes: number;
  paid_to: string | null;
  payment_status: 'paid' | 'pending' | 'partial';
  is_kisahomi_service: boolean;
}

interface NetworkBenchmark {
  totalFarms: number;
  stageCounts: Record<number, number>;
  farmsBehind: number;
  farmsSameStage: number;
  farmsAhead: number;
  aheadPercent: number;
}

export default function FarmerJourneyExpenseSection() {
  const [journey, setJourney] = useState<JourneyRecord | null>(null);
  const [expenditures, setExpenditures] = useState<ExpenditureRow[]>([]);
  const [benchmark, setBenchmark] = useState<NetworkBenchmark | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    expense_date: new Date().toISOString().slice(0, 10),
    stage_number: '2',
    category: 'land_prep_labor',
    description: '',
    amount_kes: '',
    paid_to: '',
    payment_status: 'paid',
  });

  async function loadData() {
    try {
      const res = await fetch('/api/v1/account/farmer-journey');
      if (!res.ok) {
        setLoaded(true);
        return;
      }
      const d = await res.json();
      setJourney(d.journey || null);
      setExpenditures(d.expenditures || []);
      setBenchmark(d.benchmark || null);
      if (d.journey?.current_stage) {
        setForm((prev) => ({ ...prev, stage_number: String(d.journey.current_stage) }));
      }
    } catch {
      // ignore
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  if (!loaded || !journey) return null;

  const currentStageDef =
    FARMER_STAGES.find((s) => s.stage === journey.current_stage) || FARMER_STAGES[0];
  const nextStageDef = FARMER_STAGES.find((s) => s.stage === journey.current_stage + 1) || null;
  const nextStageFee = nextStageDef ? getStageServiceFee(nextStageDef.stage, journey.acreage) : null;

  const totalSpent = expenditures.reduce((sum, e) => sum + Number(e.amount_kes || 0), 0);
  const kisahomiSpent = expenditures
    .filter((e) => e.is_kisahomi_service)
    .reduce((sum, e) => sum + Number(e.amount_kes || 0), 0);
  const ownFarmSpent = totalSpent - kisahomiSpent;

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);

    const res = await fetch('/api/v1/account/farmer-journey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expense_date: form.expense_date,
        stage_number: Number(form.stage_number),
        category: form.category,
        description: form.description,
        amount_kes: Number(form.amount_kes || 0),
        paid_to: form.paid_to,
        payment_status: form.payment_status,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setErr(d.error || 'Could not save expense.');
      return;
    }

    setMsg('Farm expenditure logged from Day 1 ledger.');
    setForm((prev) => ({
      ...prev,
      description: '',
      amount_kes: '',
      paid_to: '',
    }));
    setShowAddForm(false);
    loadData();
  }

  async function handleDeleteExpense(exp: ExpenditureRow) {
    if (!confirm(`Remove "${exp.description}" (KES ${Number(exp.amount_kes).toLocaleString()})?`)) return;
    setMsg(null);
    setErr(null);
    const res = await fetch(`/api/v1/account/farmer-journey?id=${encodeURIComponent(exp.id)}`, {
      method: 'DELETE',
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(d.error || 'Could not delete expense.');
      return;
    }
    setMsg('Expense removed.');
    loadData();
  }

  return (
    <section className="mt-10 space-y-6">
      {/* Farm Progress & Network Peer Benchmark */}
      <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/20 bg-white shadow-sm">
        <div className="bg-kisahomi-forest p-6 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
                Farm Readiness &amp; KISAHOMI Network Benchmark
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-white">
                Stage {journey.current_stage} of 6: {currentStageDef.shortTitle}
              </h2>
              <p className="mt-1 text-xs text-white/90">
                Farm Code: <span className="font-mono font-semibold">{journey.site_code}</span> &bull;{' '}
                {Number(journey.acreage).toFixed(2)} acres
              </p>
            </div>

            {benchmark && (
              <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs backdrop-blur-sm">
                <p className="flex items-center gap-1.5 font-bold text-kisahomi-gold">
                  <TrendingUp className="h-4 w-4" /> Your Standing vs. KISAHOMI Farmers
                </p>
                <p className="mt-1 text-white">
                  {benchmark.farmsAhead === 0 && benchmark.farmsBehind > 0 ? (
                    <>
                      You are <strong>leading the network</strong> — ahead of{' '}
                      <strong>{benchmark.aheadPercent}%</strong> of KISAHOMI outgrowers (
                      {benchmark.stageCounts[journey.current_stage]} of {benchmark.totalFarms} farms
                      have reached Stage {journey.current_stage}).
                    </>
                  ) : benchmark.farmsAhead > 0 ? (
                    <>
                      <strong>{benchmark.stageCounts[1]} of {benchmark.totalFarms}</strong> farms
                      completed Stage 1; <strong>{benchmark.stageCounts[journey.current_stage + 1] || 0} of {benchmark.totalFarms}</strong>{' '}
                      have moved ahead to Stage {journey.current_stage + 1}.
                    </>
                  ) : (
                    <>
                      You are on pace with <strong>{benchmark.totalFarms} active KISAHOMI farms</strong>{' '}
                      at Stage {journey.current_stage}.
                    </>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* 6-Stage Visual Stepper */}
          <div className="mt-6 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {FARMER_STAGES.map((st) => {
              const isDone = journey.current_stage >= st.stage;
              const isNext = journey.current_stage + 1 === st.stage;
              const networkCount = benchmark?.stageCounts[st.stage] ?? 0;
              return (
                <div
                  key={st.stage}
                  className={`rounded-xl border p-3 text-xs transition ${
                    isDone
                      ? 'border-emerald-300/60 bg-emerald-500/20 text-white'
                      : isNext
                        ? 'border-kisahomi-gold bg-kisahomi-gold/15 text-white'
                        : 'border-white/15 bg-white/5 text-white/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                      Stage {st.stage}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <Circle className={`h-4 w-4 ${isNext ? 'text-kisahomi-gold' : 'text-white/40'}`} />
                    )}
                  </div>
                  <p className="mt-1.5 font-bold leading-snug">{st.shortTitle}</p>
                  {benchmark && (
                    <p className="mt-1 text-[10px] text-white/80">
                      {networkCount}/{benchmark.totalFarms} farms done
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Next Recommended Stage & Rate Banner */}
        {nextStageDef && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-kisahomi-forest/10 bg-kisahomi-cream/80 px-6 py-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                <Sparkles className="h-3.5 w-3.5" /> Next Milestone: Stage {nextStageDef.stage}
              </p>
              <p className="mt-0.5 text-sm font-bold text-kisahomi-forest">{nextStageDef.title}</p>
              <p className="text-xs text-kisahomi-muted">{nextStageDef.description}</p>
            </div>
            {nextStageFee && (
              <div className="rounded-xl border border-kisahomi-forest/15 bg-white px-4 py-2.5 text-right">
                <p className="text-[11px] font-semibold text-kisahomi-muted">
                  Applicable Fee ({Number(journey.acreage).toFixed(2)} ac)
                </p>
                <p className="font-serif text-lg font-bold text-kisahomi-forest">
                  KES {nextStageFee.amountKes.toLocaleString()}
                </p>
                <p className="text-[10px] font-medium text-kisahomi-muted">
                  {nextStageFee.excludesTransport ? 'Excludes transport' : 'Standard service rate'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Day-1 Expenditure Summary & Add Expense */}
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-kisahomi-forest">
                <Receipt className="h-5 w-5 text-kisahomi-leaf" /> Day-1 Farm Expenditure Tracker
              </h3>
              <p className="text-xs text-kisahomi-muted">
                Track every shilling invested in your farm from Day 1 (Site Visit) through harvest so you know your exact ROI.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="kisahomi-btn-primary px-4 py-2 text-xs"
            >
              <PlusCircle className="h-4 w-4" />
              {showAddForm ? 'Close Form' : 'Log Farm Expense'}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Total Farm Spend (Day 1 → Now)
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                KES {totalSpent.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-kisahomi-forest/15 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
                KISAHOMI Services Paid
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                KES {kisahomiSpent.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-kisahomi-forest/15 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Own Farm / Field Costs
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                KES {ownFarmSpent.toLocaleString()}
              </p>
            </div>
          </div>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{msg}</span>
            </div>
          )}

          {err && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{err}</span>
            </div>
          )}

          {showAddForm && (
            <form
              onSubmit={handleAddExpense}
              className="space-y-3 rounded-xl border border-kisahomi-forest/20 bg-kisahomi-cream/60 p-4"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
                Add New Farm Expense
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="date"
                  required
                  value={form.expense_date}
                  onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={form.stage_number}
                  onChange={(e) => setForm({ ...form, stage_number: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {FARMER_STAGES.map((st) => (
                    <option key={st.stage} value={st.stage}>
                      Stage {st.stage}: {st.shortTitle}
                    </option>
                  ))}
                </select>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="What did you pay for? (e.g. Casual labor, transport, manure)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  placeholder="Amount (KES)"
                  value={form.amount_kes}
                  onChange={(e) => setForm({ ...form, amount_kes: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  placeholder="Paid To (optional, e.g. Local Agrovet / Transport)"
                  value={form.paid_to}
                  onChange={(e) => setForm({ ...form, paid_to: e.target.value })}
                  className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs sm:w-72"
                />
                <button type="submit" disabled={saving} className="kisahomi-btn-primary px-5 py-2 text-xs">
                  {saving ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          )}

          {/* Expenditure Table */}
          <div className="overflow-hidden rounded-xl border border-kisahomi-forest/15">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-xs">
                <thead className="bg-kisahomi-sand/70 font-semibold uppercase text-kisahomi-forest">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Stage</th>
                    <th className="px-4 py-2.5">Category &amp; Description</th>
                    <th className="px-4 py-2.5">Paid To</th>
                    <th className="px-4 py-2.5 text-right">Amount (KES)</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kisahomi-forest/10 bg-white">
                  {expenditures.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-kisahomi-muted">
                        No expenditures recorded yet. Click &ldquo;Log Farm Expense&rdquo; above to add one.
                      </td>
                    </tr>
                  ) : (
                    expenditures.map((exp) => (
                      <tr key={exp.id} className="hover:bg-kisahomi-cream/40">
                        <td className="whitespace-nowrap px-4 py-2.5 text-kisahomi-muted">
                          {exp.expense_date}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <span className="rounded-full bg-kisahomi-leaf/15 px-2 py-0.5 text-[10px] font-bold text-kisahomi-forest">
                            Stage {exp.stage_number}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-kisahomi-forest">{exp.description}</p>
                          <p className="text-[11px] text-kisahomi-muted">
                            {getCategoryLabel(exp.category)}
                            {exp.is_kisahomi_service ? ' · Verified KISAHOMI Service' : ''}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-kisahomi-muted">
                          {exp.paid_to || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold text-kisahomi-forest">
                          KES {Number(exp.amount_kes).toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right">
                          {!exp.is_kisahomi_service ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp)}
                              className="rounded-md bg-red-50 p-1 text-red-700 hover:bg-red-100"
                              title="Remove expense"
                              aria-label="Remove expense"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-emerald-700">Verified</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
