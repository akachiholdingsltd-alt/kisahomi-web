'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  PlusCircle,
  Trash2,
  AlertCircle,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import {
  FARMER_STAGES,
  EXPENSE_CATEGORIES,
  getStageServiceFee,
  getCategoryLabel,
} from '@/lib/farmer-journey';

interface FarmJourneyRow {
  id: string;
  site_code: string;
  farmer_name: string;
  farmer_email: string | null;
  acreage: number;
  current_stage: number;
  stage_1_completed_at: string | null;
  stage_2_completed_at: string | null;
  notes: string | null;
}

interface ExpenditureRow {
  id: string;
  site_code: string;
  farmer_email: string | null;
  expense_date: string;
  stage_number: number;
  category: string;
  description: string;
  amount_kes: number;
  paid_to: string | null;
  payment_status: string;
  is_kisahomi_service: boolean;
}

export default function OpsFarmerJourneyPage() {
  const [farms, setFarms] = useState<FarmJourneyRow[]>([]);
  const [expenditures, setExpenditures] = useState<ExpenditureRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [transportInputs, setTransportInputs] = useState<Record<string, string>>({});
  const [stageSelects, setStageSelects] = useState<Record<string, number>>({});
  const [emailInputs, setEmailInputs] = useState<Record<string, string>>({});

  const [expForm, setExpForm] = useState({
    site_code: 'KSH-OUT-REGINA',
    expense_date: new Date().toISOString().slice(0, 10),
    stage_number: '2',
    category: 'transport',
    description: '',
    amount_kes: '',
    paid_to: 'KISAHOMI',
    is_kisahomi_service: true,
  });

  async function refresh() {
    try {
      const res = await fetch('/api/v1/ops/farmer-journey');
      const d = await res.json();
      if (!res.ok) {
        setErrorMsg(d.error || 'Could not load farmer journey data.');
        return;
      }
      if (d.notice) setErrorMsg(d.notice);
      const list: FarmJourneyRow[] = d.farms || [];
      setFarms(list);
      setExpenditures(d.expenditures || []);
      const stageMap: Record<string, number> = {};
      const emailMap: Record<string, string> = {};
      for (const f of list) {
        stageMap[f.id] = f.current_stage;
        emailMap[f.id] = f.farmer_email || '';
      }
      setStageSelects(stageMap);
      setEmailInputs(emailMap);
      if (list.length > 0 && !list.some((f) => f.site_code === expForm.site_code)) {
        setExpForm((prev) => ({ ...prev, site_code: list[0].site_code }));
      }
    } catch {
      setErrorMsg('Failed to connect to farmer journey service.');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleUpdateStage(farm: FarmJourneyRow, targetStage: number, autoLogFee: boolean) {
    setSavingId(farm.id);
    setNotice(null);
    setErrorMsg(null);
    const transportVal = Number(transportInputs[farm.id] || 0);
    const emailVal = (emailInputs[farm.id] || '').trim();

    const res = await fetch('/api/v1/ops/farmer-journey', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: farm.id,
        current_stage: targetStage,
        farmer_email: emailVal || null,
        auto_log_service_fee: autoLogFee,
        transport_kes: transportVal > 0 ? transportVal : undefined,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSavingId(null);

    if (!res.ok) {
      setErrorMsg(d.error || 'Could not update farmer stage.');
      return;
    }

    const stageName = FARMER_STAGES.find((s) => s.stage === targetStage)?.shortTitle || `Stage ${targetStage}`;
    setNotice(`Updated ${farm.farmer_name} to Stage ${targetStage} (${stageName}).`);
    setTransportInputs((prev) => ({ ...prev, [farm.id]: '' }));
    refresh();
  }

  async function handleLogExpense(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    const farm = farms.find((f) => f.site_code === expForm.site_code);

    const res = await fetch('/api/v1/ops/farmer-journey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_expense',
        site_code: expForm.site_code,
        farmer_email: farm?.farmer_email || null,
        expense_date: expForm.expense_date,
        stage_number: Number(expForm.stage_number),
        category: expForm.category,
        description: expForm.description,
        amount_kes: Number(expForm.amount_kes || 0),
        paid_to: expForm.paid_to,
        is_kisahomi_service: expForm.is_kisahomi_service,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(d.error || 'Could not log expense.');
      return;
    }
    setNotice(`Logged KES ${Number(expForm.amount_kes).toLocaleString()} for ${farm?.farmer_name || expForm.site_code}.`);
    setExpForm((prev) => ({ ...prev, description: '', amount_kes: '' }));
    refresh();
  }

  async function handleDeleteExpense(exp: ExpenditureRow) {
    if (!confirm(`Delete expense "${exp.description}" (KES ${Number(exp.amount_kes).toLocaleString()})?`)) return;
    const res = await fetch(`/api/v1/ops/farmer-journey?expense_id=${encodeURIComponent(exp.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotice('Expense deleted.');
      refresh();
    }
  }

  const stage2DoneCount = farms.filter((f) => f.current_stage >= 2).length;
  const totalNetworkSpend = expenditures.reduce((sum, e) => sum + Number(e.amount_kes || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Outgrower Onboarding &amp; Day-1 Expenditure Ledger
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Farmer Stages &amp; Expenditure Tracking
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track every farmer from Stage 1 (Soil &amp; Leaf Test: KES 10,000 ≤1 ac / KES 15,000 &gt;1 ac) to
          Stage 2 (Site Design, Mapping &amp; Pegging: KES 5,000 ≤1 ac / KES 7,500 &gt;1 ac excl. transport) and beyond.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Stage 1 Completed (Soil &amp; Leaf Test)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {farms.filter((f) => f.current_stage >= 1).length} / {farms.length}
          </p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Stage 2 Completed (Design, Mapping &amp; Pegging)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {stage2DoneCount} / {farms.length}
          </p>
        </div>
        <div className="rounded-2xl border border-kisahomi-leaf/40 bg-kisahomi-forest p-5 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-gold">
            Total Recorded Farmer Spend
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-white">
            KES {totalNetworkSpend.toLocaleString()}
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Farmer Stage Cards */}
      <div className="space-y-3">
        {farms.map((f) => {
          const farmExpenses = expenditures.filter((e) => e.site_code === f.site_code);
          const farmTotal = farmExpenses.reduce((s, e) => s + Number(e.amount_kes || 0), 0);
          const stage2Fee = getStageServiceFee(2, f.acreage);
          const currentStageInfo = FARMER_STAGES.find((s) => s.stage === f.current_stage);

          return (
            <div key={f.id} className="kisahomi-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
                      {f.farmer_name}
                    </h2>
                    <span className="rounded-full bg-kisahomi-cream px-2.5 py-0.5 font-mono text-[11px] font-bold text-kisahomi-forest">
                      {f.site_code}
                    </span>
                    <span className="rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 text-xs font-bold text-kisahomi-forest">
                      Stage {f.current_stage}: {currentStageInfo?.shortTitle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-kisahomi-muted">
                    Acreage: <strong>{Number(f.acreage).toFixed(2)} ac</strong> &bull; Total Spend:{' '}
                    <strong>KES {farmTotal.toLocaleString()}</strong> ({farmExpenses.length} entries)
                  </p>
                </div>

                {f.current_stage === 1 && stage2Fee && (
                  <button
                    type="button"
                    disabled={savingId === f.id}
                    onClick={() => handleUpdateStage(f, 2, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-3.5 py-2 text-xs font-bold text-white hover:bg-kisahomi-leaf disabled:opacity-50"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    Mark Design, Mapping &amp; Pegging Done (+KES {stage2Fee.amountKes.toLocaleString()})
                  </button>
                )}
              </div>

              {/* Controls: Stage selector, Email link, Optional Transport */}
              <div className="grid gap-2.5 rounded-xl bg-kisahomi-cream/70 p-3 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-kisahomi-muted">
                    Current Stage
                  </label>
                  <select
                    value={stageSelects[f.id] ?? f.current_stage}
                    onChange={(e) =>
                      setStageSelects((prev) => ({ ...prev, [f.id]: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {FARMER_STAGES.map((st) => (
                      <option key={st.stage} value={st.stage}>
                        Stage {st.stage}: {st.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-kisahomi-muted">
                    Linked Login Email
                  </label>
                  <input
                    type="email"
                    placeholder="farmer@email.com"
                    value={emailInputs[f.id] ?? ''}
                    onChange={(e) =>
                      setEmailInputs((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-kisahomi-muted">
                    Add Transport (KES, opt.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 1500"
                    value={transportInputs[f.id] ?? ''}
                    onChange={(e) =>
                      setTransportInputs((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="button"
                    disabled={savingId === f.id}
                    onClick={() =>
                      handleUpdateStage(
                        f,
                        stageSelects[f.id] ?? f.current_stage,
                        (stageSelects[f.id] ?? f.current_stage) > f.current_stage
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-kisahomi-forest bg-white px-3 py-1.5 text-xs font-bold text-kisahomi-forest hover:bg-kisahomi-forest hover:text-white"
                  >
                    Save <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin Log Expense Form + Full Ledger */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleLogExpense} className="kisahomi-card space-y-3 p-5 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <PlusCircle className="h-5 w-5 text-kisahomi-leaf" /> Log Service Fee or Farm Cost
          </h2>
          <select
            value={expForm.site_code}
            onChange={(e) => setExpForm({ ...expForm, site_code: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {farms.map((f) => (
              <option key={f.site_code} value={f.site_code}>
                {f.farmer_name} ({f.site_code})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              required
              value={expForm.expense_date}
              onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <select
              value={expForm.stage_number}
              onChange={(e) => setExpForm({ ...expForm, stage_number: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              {FARMER_STAGES.map((st) => (
                <option key={st.stage} value={st.stage}>
                  Stage {st.stage}: {st.shortTitle}
                </option>
              ))}
            </select>
          </div>
          <select
            value={expForm.category}
            onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Description (e.g. Transport to Gombe for pegging)"
            value={expForm.description}
            onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              placeholder="Amount (KES)"
              value={expForm.amount_kes}
              onChange={(e) => setExpForm({ ...expForm, amount_kes: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Paid To"
              value={expForm.paid_to}
              onChange={(e) => setExpForm({ ...expForm, paid_to: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-kisahomi-forest">
            <input
              type="checkbox"
              checked={expForm.is_kisahomi_service}
              onChange={(e) => setExpForm({ ...expForm, is_kisahomi_service: e.target.checked })}
            />
            Mark as Verified KISAHOMI Service Fee
          </label>
          <button type="submit" className="kisahomi-btn-primary w-full py-2 text-xs">
            Save Expenditure Entry
          </button>
        </form>

        <div className="kisahomi-card p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Receipt className="h-5 w-5 text-kisahomi-leaf" /> All Farmer Expenditures ({expenditures.length})
          </h2>
          <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
            {expenditures.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-kisahomi-cream px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-kisahomi-forest">
                    {exp.site_code} &bull; {exp.description}
                  </p>
                  <p className="text-[11px] text-kisahomi-muted">
                    {exp.expense_date} &bull; Stage {exp.stage_number} &bull; {getCategoryLabel(exp.category)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-white px-2.5 py-1 font-bold text-kisahomi-forest">
                    KES {Number(exp.amount_kes).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp)}
                    className="rounded-md bg-red-50 p-1 text-red-700 hover:bg-red-100"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
