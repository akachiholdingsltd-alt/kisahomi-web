'use client';

import { useState } from 'react';
import { Scale } from 'lucide-react';

export default function OpsGovernancePage() {
  const [channelScope, setChannelScope] = useState<'kisahomi_network' | 'external_channel'>(
    'kisahomi_network'
  );
  const [titleOwner, setTitleOwner] = useState<'akachi' | 'lacamo'>('akachi');
  const [grossRevenue, setGrossRevenue] = useState(250000);
  const [akachiDeductions, setAkachiDeductions] = useState(45000);
  const [lacamoDeductions, setLacamoDeductions] = useState(35000);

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

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Joint Steering Committee (JSC) &amp; Commercial Settlements
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Dual-Mode Profit Sharing Calculator
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Inside the KISAHOMI network, both Akachi and Lacamo deduct documented role-based
          expenses and split net profit <strong>50/50</strong>. Outside the network, the MOU{' '}
          <strong>60/40</strong> rule applies in favour of the title owner after permitted
          deductions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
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
    </div>
  );
}
