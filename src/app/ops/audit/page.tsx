'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Lock, EyeOff } from 'lucide-react';

interface AuditRow {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  severity: string;
  ip_address: string | null;
  created_at: string;
}

const SECURITY_CONTROLS = [
  {
    title: 'Farm & Manager Privacy Masking',
    detail:
      'Private farm names, manager names, and HQ town names are masked to KISAHOMI OUTGROWER / KISAHOMI HQ for the public and all non-executive staff.',
  },
  {
    title: '13-Role Least-Privilege RBAC',
    detail:
      'Every internal account is restricted to its exact department modules. Non-executives are blocked at both UI and API layers from finance, team, and audit routes.',
  },
  {
    title: 'Append-Only Immutable Audit Trail',
    detail:
      'Every role change, site write, aggregation intake, and blocked unauthorized attempt is permanently recorded in audit_logs with zero UPDATE or DELETE permissions.',
  },
  {
    title: 'Anti-Bot CAPTCHA + IP Rate Limiting + HSTS',
    detail:
      'Interactive human verification + hidden honeypot traps protect signup, checkout, contact, and service forms, backed by server-side rate limits and strict HTTP headers.',
  },
];

export default function OpsAuditPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/ops/audit')
      .then(async (res) => {
        const d = await res.json();
        if (!res.ok) {
          setError(d.error || 'Access denied.');
        } else {
          setLogs(d.logs || []);
          if (d.notice) setNotice(d.notice);
        }
      })
      .catch(() => setError('Could not load audit trail.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Anti-Fraud &amp; Breach Prevention Console
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Security Controls &amp; Immutable Audit Trail
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Executive forensic ledger tracing every sensitive action and blocked unauthorized attempt
          across KISAHOMI. Entries are append-only and cannot be edited or deleted.
        </p>
      </div>

      {/* Active Security Posture */}
      <div className="grid gap-4 md:grid-cols-2">
        {SECURITY_CONTROLS.map((ctrl) => (
          <div key={ctrl.title} className="kisahomi-card flex items-start gap-3 p-5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
            <div>
              <h2 className="font-serif text-base font-bold text-kisahomi-forest">{ctrl.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-kisahomi-muted">{ctrl.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          <Lock className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-gold/10 p-4 text-xs font-medium text-kisahomi-forest">
          {notice}
        </div>
      )}

      {!error && (
        <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-kisahomi-forest/10 px-5 py-3.5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <ShieldAlert className="h-5 w-5 text-kisahomi-forest" /> Forensic Activity Log ({logs.length})
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-kisahomi-sand px-3 py-1 text-[11px] font-semibold text-kisahomi-forest">
              <EyeOff className="h-3 w-3" /> Super Admin / Director / Auditor Only
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-xs">
              <thead className="bg-kisahomi-sand/70 font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User &amp; Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Resource</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-kisahomi-muted">
                      Loading audit trail...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-kisahomi-muted">
                      No audit events recorded yet. Actions on Team, Sites, and Aggregation Centres
                      will appear here automatically.
                    </td>
                  </tr>
                ) : (
                  logs.map((row) => (
                    <tr key={row.id} className="hover:bg-kisahomi-cream/40">
                      <td className="whitespace-nowrap px-4 py-3 text-kisahomi-muted">
                        {new Date(row.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-kisahomi-forest">{row.actor_email}</p>
                        <p className="text-[11px] capitalize text-kisahomi-muted">
                          {row.actor_role.replaceAll('_', ' ')}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-kisahomi-ink">
                        {row.action}
                      </td>
                      <td className="px-4 py-3 text-kisahomi-muted">
                        {row.resource_type}
                        {row.resource_id ? ` (${row.resource_id})` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            row.severity === 'critical'
                              ? 'bg-red-100 text-red-700'
                              : row.severity === 'warning'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                          }`}
                        >
                          {row.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-kisahomi-muted">
                        {row.ip_address || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
