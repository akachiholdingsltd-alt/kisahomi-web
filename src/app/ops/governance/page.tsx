'use client';

import { useEffect, useState } from 'react';
import { Scale, CheckCircle2, Save, Printer, Trash2 } from 'lucide-react';

interface SettlementRow {
  id: string;
  channel_scope: 'kisahomi_network' | 'external_channel';
  title_owner: 'akachi' | 'lacamo' | 'joint';
  gross_revenue_kes: number;
  akachi_deductions_kes: number;
  lacamo_deductions_kes: number;
  net_distributable_profit_kes: number;
  akachi_share_pct: number;
  lacamo_share_pct: number;
  akachi_payout_kes: number;
  lacamo_payout_kes: number;
  deduction_line_items?: { note?: string }[];
  status: 'draft' | 'verified' | 'settled';
  created_at: string;
}

export default function OpsGovernancePage() {
  const [channelScope, setChannelScope] = useState<'kisahomi_network' | 'external_channel'>(
    'kisahomi_network'
  );
  const [titleOwner, setTitleOwner] = useState<'akachi' | 'lacamo'>('akachi');
  const [grossRevenue, setGrossRevenue] = useState(0);
  const [akachiDeductions, setAkachiDeductions] = useState(0);
  const [lacamoDeductions, setLacamoDeductions] = useState(0);
  const [referenceNote, setReferenceNote] = useState('');

  const [settlements, setSettlements] = useState<SettlementRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const netProfit = Math.max(0, grossRevenue - akachiDeductions - lacamoDeductions);

  let akachiPct = 50;
  let lacamoPct = 50;

  if (channelScope === 'external_channel') {
    if (titleOwner === 'akachi') {
      akachiPct = 60;
      lacamoPct = 40;
    } else {
      akachiPct = 40;
      lacamoPct = 60;
    }
  }

  const akachiPayout = Math.round((netProfit * akachiPct) / 100);
  const lacamoPayout = Math.round((netProfit * lacamoPct) / 100);

  async function loadSettlements() {
    try {
      const res = await fetch('/api/v1/ops/settlements');
      if (!res.ok) return;
      const data = await res.json();
      setSettlements(data.settlements || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadSettlements();
  }, []);

  async function saveSettlement() {
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/settlements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel_scope: channelScope,
        title_owner: channelScope === 'kisahomi_network' ? 'joint' : titleOwner,
        gross_revenue_kes: grossRevenue,
        akachi_deductions_kes: akachiDeductions,
        lacamo_deductions_kes: lacamoDeductions,
        reference_note: referenceNote,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Settlement saved to the Joint Steering Committee ledger.');
      setReferenceNote('');
      loadSettlements();
    }
  }

  async function updateStatus(id: string, status: 'draft' | 'verified' | 'settled') {
    const res = await fetch('/api/v1/ops/settlements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setSettlements((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    }
  }

  async function deleteSettlement(id: string) {
    if (!window.confirm('Permanently delete this JSC settlement record?')) return;
    const res = await fetch(`/api/v1/ops/settlements?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSettlements((prev) => prev.filter((s) => s.id !== id));
      setNotice('Settlement record removed from JSC ledger.');
    }
  }

  const totalNet = settlements.reduce((s, r) => s + Number(r.net_distributable_profit_kes || 0), 0);
  const totalAkachi = settlements.reduce((s, r) => s + Number(r.akachi_payout_kes || 0), 0);
  const totalLacamo = settlements.reduce((s, r) => s + Number(r.lacamo_payout_kes || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Joint Steering Committee (JSC) &amp; Commercial Settlements
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            Dual-Mode Profit Sharing &amp; JSC Ledger
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Inside the KISAHOMI network, both Akachi and Lacamo deduct documented role-based
            expenses and split net profit <strong>50/50</strong>. Outside the network, the MOU{' '}
            <strong>60/40</strong> rule applies in favour of the title owner after permitted
            deductions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="kisahomi-btn-secondary print:hidden"
        >
          <Printer className="h-4 w-4" /> Print JSC Report
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      {/* Calculator */}
      <div className="grid gap-6 lg:grid-cols-12 print:hidden">
        <div className="kisahomi-card space-y-5 p-6 lg:col-span-7">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
              Commercial Channel Scope
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setChannelScope('kisahomi_network')}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  channelScope === 'kisahomi_network'
                    ? 'border-kisahomi-forest bg-kisahomi-forest text-kisahomi-cream'
                    : 'border-kisahomi-forest/20 bg-white text-kisahomi-forest'
                }`}
              >
                KISAHOMI Network
                <span className="block text-xs font-normal opacity-80">50% / 50% Net Split</span>
              </button>
              <button
                type="button"
                onClick={() => setChannelScope('external_channel')}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  channelScope === 'external_channel'
                    ? 'border-kisahomi-forest bg-kisahomi-forest text-kisahomi-cream'
                    : 'border-kisahomi-forest/20 bg-white text-kisahomi-forest'
                }`}
              >
                External Channel
                <span className="block text-xs font-normal opacity-80">
                  60% / 40% Title-Owner Rule
                </span>
              </button>
            </div>
          </div>

          {channelScope === 'external_channel' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                Title Owner (External Channel)
              </label>
              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setTitleOwner('akachi')}
                  className={`rounded-xl px-4 py-2 text-xs font-bold ${
                    titleOwner === 'akachi'
                      ? 'bg-kisahomi-leaf text-white'
                      : 'bg-kisahomi-sand text-kisahomi-forest'
                  }`}
                >
                  Akachi Ventures Ltd (60%)
                </button>
                <button
                  type="button"
                  onClick={() => setTitleOwner('lacamo')}
                  className={`rounded-xl px-4 py-2 text-xs font-bold ${
                    titleOwner === 'lacamo'
                      ? 'bg-kisahomi-leaf text-white'
                      : 'bg-kisahomi-sand text-kisahomi-forest'
                  }`}
                >
                  Lacamo Organics Ltd (60%)
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Gross Revenue (KES)
              </label>
              <input
                type="number"
                min="0"
                value={grossRevenue}
                onChange={(e) => setGrossRevenue(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Akachi Expenses (KES)
              </label>
              <input
                type="number"
                min="0"
                value={akachiDeductions}
                onChange={(e) => setAkachiDeductions(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Lacamo Expenses (KES)
              </label>
              <input
                type="number"
                min="0"
                value={lacamoDeductions}
                onChange={(e) => setLacamoDeductions(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-kisahomi-ink">
              Settlement Reference / Batch / Month Note
            </label>
            <input
              type="text"
              placeholder="Enter settlement reference, batch code, or accounting month"
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={saveSettlement}
            className="kisahomi-btn-primary"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settlement to JSC Ledger'}
          </button>
        </div>

        <div className="rounded-3xl bg-kisahomi-forest p-6 text-kisahomi-cream lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
            <Scale className="h-4 w-4" />
            Settlement Preview
          </div>

          <div className="mt-5 space-y-4">
            <div className="flex justify-between border-b border-white/15 pb-3 text-sm">
              <span className="text-kisahomi-cream/80">Net Distributable Profit</span>
              <span className="font-serif text-xl font-bold">
                KES {netProfit.toLocaleString()}
              </span>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-kisahomi-gold">
                Akachi Ventures Ltd ({akachiPct}% Share)
              </p>
              <p className="mt-1 font-serif text-2xl font-bold">
                KES {akachiPayout.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-kisahomi-cream/75">
                + KES {akachiDeductions.toLocaleString()} expense reimbursement
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-kisahomi-gold">
                Lacamo Organics Ltd ({lacamoPct}% Share)
              </p>
              <p className="mt-1 font-serif text-2xl font-bold">
                KES {lacamoPayout.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-kisahomi-cream/75">
                + KES {lacamoDeductions.toLocaleString()} expense reimbursement
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Saved JSC Settlements Ledger */}
      <section className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Cumulative Net Profit Logged
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              KES {totalNet.toLocaleString()}
            </p>
          </div>
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Akachi Cumulative Share
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              KES {totalAkachi.toLocaleString()}
            </p>
          </div>
          <div className="kisahomi-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
              Lacamo Cumulative Share
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              KES {totalLacamo.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Date &amp; Reference</th>
                  <th className="px-4 py-3">Rule</th>
                  <th className="px-4 py-3 text-right">Net Profit</th>
                  <th className="px-4 py-3 text-right">Akachi Share</th>
                  <th className="px-4 py-3 text-right">Lacamo Share</th>
                  <th className="px-4 py-3">JSC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {settlements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-kisahomi-muted">
                      No settlements saved yet. Use the calculator above to log your first JSC
                      settlement.
                    </td>
                  </tr>
                ) : (
                  settlements.map((s) => (
                    <tr key={s.id} className="hover:bg-kisahomi-cream/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-kisahomi-forest">
                          {s.deduction_line_items?.[0]?.note || 'Commercial Settlement'}
                        </p>
                        <p className="text-xs text-kisahomi-muted">
                          {new Date(s.created_at).toLocaleDateString()} &bull; Gross KES{' '}
                          {Number(s.gross_revenue_kes).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-kisahomi-forest">
                        {s.channel_scope === 'kisahomi_network'
                          ? '50/50 Network'
                          : `${s.akachi_share_pct}/${s.lacamo_share_pct} External (${s.title_owner})`}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        KES {Number(s.net_distributable_profit_kes).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-kisahomi-forest">
                        KES {Number(s.akachi_payout_kes).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-kisahomi-forest">
                        KES {Number(s.lacamo_payout_kes).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                        <select
                          value={s.status}
                          onChange={(e) =>
                            updateStatus(
                              s.id,
                              e.target.value as 'draft' | 'verified' | 'settled'
                            )
                          }
                          className="rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1 text-xs font-semibold capitalize text-kisahomi-forest"
                        >
                          <option value="draft">Draft</option>
                          <option value="verified">JSC Verified</option>
                          <option value="settled">Settled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => deleteSettlement(s.id)}
                          title="Delete record"
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
