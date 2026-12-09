'use client';

import { useEffect, useState } from 'react';
import {
  Eye,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileText,
  AlertTriangle,
  ClipboardCheck,
  Users,
  ShoppingBag,
  MessageSquare,
} from 'lucide-react';

interface DirectoryUser {
  email: string;
  name: string;
  badge: string;
  portal: string;
  isActive: boolean;
}

interface PreviewSnapshot {
  email: string;
  displayName: string;
  landingPortal: string;
  isStaff: boolean;
  isManagement: boolean;
  isMemberFarmer: boolean;
  isPartner: boolean;
  appRole: string | null;
  customerTier: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  canSeeNoticeBoard: boolean;
  allowedOpsRoutes: string[];
  documents: Array<{ id: string; farmer_code: string; title: string; doc_type: string }>;
  farmIssues: Array<{ id: string; site_name: string; title: string; severity: string; status: string }>;
  dailyLogs: Array<{ id: string; site_name: string; log_date: string; worker_name: string; status: string }>;
  farmHands: Array<{ id: string; site_name: string; full_name: string; status: string }>;
  orders: Array<{ id: string; order_number: string; status: string; total_kes: number }>;
  partnerMessages: Array<{ id: string; sender_role: string; subject: string }>;
}

export default function OpsPreviewUserPage() {
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<PreviewSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/ops/preview-user')
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          setError(d.error || 'Restricted to Super Admins and Directors.');
          return;
        }
        setDirectory(d.directory || []);
      })
      .finally(() => setLoading(false));
  }, []);

  async function loadUserPreview(email: string) {
    if (!email) return;
    setSelectedEmail(email);
    setLoadingPreview(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/ops/preview-user?email=${encodeURIComponent(email)}`);
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || 'Could not load preview.');
        return;
      }
      setPreview(d.preview);
    } finally {
      setLoadingPreview(false);
    }
  }

  const filteredDirectory = directory.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.badge.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <Eye className="h-3.5 w-3.5" />
          Super Admin Command Centre Diagnostic
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest sm:text-3xl">
          Preview User Account Perspective
        </h1>
        <p className="mt-1 text-xs text-kisahomi-muted">
          Inspect exactly what any staff member, farm manager, farm hand, outgrower, buyer, or NGO partner sees when they log in—without signing out of your Super Admin account.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900">
          {error}
        </div>
      )}

      {/* User Picker */}
      <div className="kisahomi-card space-y-3 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-kisahomi-forest">Filter Users</label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or role..."
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-kisahomi-forest">
              Select Account to Preview ({filteredDirectory.length})
            </label>
            <select
              value={selectedEmail}
              onChange={(e) => loadUserPreview(e.target.value)}
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest"
            >
              <option value="">-- Choose a user account --</option>
              {filteredDirectory.map((u) => (
                <option key={u.email} value={u.email}>
                  {u.name} ({u.email}) — {u.badge}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading || loadingPreview ? (
        <div className="kisahomi-card p-8 text-center text-xs text-kisahomi-muted">
          Loading account perspective...
        </div>
      ) : preview ? (
        <div className="space-y-5">
          {/* Active Preview Banner */}
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-bold">
                <Eye className="h-4 w-4 text-amber-700" />
                Viewing As: {preview.displayName} ({preview.email})
              </p>
              <span className="rounded-full bg-amber-200 px-3 py-0.5 font-mono text-[11px] font-bold">
                Lands on: {preview.landingPortal}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold">
                {preview.isActive ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-red-600" />
                )}
                Status: {preview.isActive ? 'Active' : 'Deactivated'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold">
                {preview.canSeeNoticeBoard ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-red-600" />
                )}
                Notice Board: {preview.canSeeNoticeBoard ? 'Visible' : 'Blocked (Redirects to Login)'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-kisahomi-leaf" />
                Role/Tier:{' '}
                {preview.appRole
                  ? preview.appRole.replaceAll('_', ' ')
                  : preview.isPartner
                  ? 'NGO Partner'
                  : preview.customerTier || 'Consumer'}
              </span>
              {preview.mustChangePassword && (
                <span className="rounded-full bg-red-100 px-2.5 py-1 font-bold text-red-800">
                  Must Change Password on Next Login
                </span>
              )}
            </div>
          </div>

          {/* Allowed Ops Routes (if staff) */}
          {preview.isStaff && (
            <div className="kisahomi-card p-5 text-xs">
              <h2 className="font-serif text-base font-bold text-kisahomi-forest">
                Visible Ops Hub Pages
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preview.allowedOpsRoutes.map((r) => (
                  <span
                    key={r}
                    className="rounded-full bg-kisahomi-sand px-2.5 py-1 font-mono text-[11px] font-bold text-kisahomi-forest"
                  >
                    {r === '*' ? 'ALL OPS ROUTES (Full Super Admin / Director Access)' : r}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Simulated Account Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="kisahomi-card p-5 text-xs">
              <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                <FileText className="h-4 w-4 text-kisahomi-leaf" />
                Visible Private Documents ({preview.documents.length})
              </h3>
              {preview.documents.length === 0 ? (
                <p className="mt-2 text-kisahomi-muted">No private farmer documents linked to this email.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {preview.documents.map((d) => (
                    <li key={d.id} className="rounded-lg bg-kisahomi-cream px-3 py-2">
                      <span className="font-mono text-[10px] font-bold">{d.farmer_code}</span> —{' '}
                      <span className="font-semibold text-kisahomi-forest">{d.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="kisahomi-card p-5 text-xs">
              <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Visible Farm Issue Alerts ({preview.farmIssues.length})
              </h3>
              {preview.farmIssues.length === 0 ? (
                <p className="mt-2 text-kisahomi-muted">No farm issue alerts visible to this user.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {preview.farmIssues.map((iss) => (
                    <li key={iss.id} className="rounded-lg bg-amber-50 px-3 py-2">
                      <span className="font-bold uppercase text-red-700">[{iss.severity}]</span>{' '}
                      <strong>{iss.title}</strong> ({iss.site_name}) — {iss.status}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="kisahomi-card p-5 text-xs">
              <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                <ClipboardCheck className="h-4 w-4 text-kisahomi-leaf" />
                Visible Daily Activity Logs ({preview.dailyLogs.length})
              </h3>
              {preview.dailyLogs.length === 0 ? (
                <p className="mt-2 text-kisahomi-muted">No daily activity logs visible to this user.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {preview.dailyLogs.map((dl) => (
                    <li key={dl.id} className="rounded-lg bg-kisahomi-cream px-3 py-2">
                      <strong>{dl.log_date}</strong> • {dl.site_name} ({dl.worker_name}) —{' '}
                      <span className="uppercase font-bold">{dl.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="kisahomi-card p-5 text-xs">
              <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                <Users className="h-4 w-4 text-kisahomi-leaf" />
                Visible Farm Hands ({preview.farmHands.length})
              </h3>
              {preview.farmHands.length === 0 ? (
                <p className="mt-2 text-kisahomi-muted">No farm hands listed for this account.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {preview.farmHands.map((fh) => (
                    <li key={fh.id} className="rounded-lg bg-kisahomi-cream px-3 py-2">
                      <strong>{fh.full_name}</strong> ({fh.site_name}) —{' '}
                      <span className="uppercase font-bold">{fh.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="kisahomi-card p-5 text-xs">
              <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                <ShoppingBag className="h-4 w-4 text-kisahomi-leaf" />
                Orders Placed ({preview.orders.length})
              </h3>
              {preview.orders.length === 0 ? (
                <p className="mt-2 text-kisahomi-muted">No shop orders placed under this account.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {preview.orders.map((o) => (
                    <li key={o.id} className="rounded-lg bg-kisahomi-cream px-3 py-2">
                      <strong>{o.order_number}</strong> — KES {Number(o.total_kes).toLocaleString()} ({o.status})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {preview.isPartner && (
              <div className="kisahomi-card p-5 text-xs">
                <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                  <MessageSquare className="h-4 w-4 text-kisahomi-leaf" />
                  Partner Messaging Thread ({preview.partnerMessages.length})
                </h3>
                {preview.partnerMessages.length === 0 ? (
                  <p className="mt-2 text-kisahomi-muted">No partner messages yet.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {preview.partnerMessages.map((m) => (
                      <li key={m.id} className="rounded-lg bg-kisahomi-cream px-3 py-2">
                        <span className="uppercase font-bold">{m.sender_role}:</span> {m.subject}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="kisahomi-card p-8 text-center text-xs text-kisahomi-muted">
          Select any user above to preview their exact dashboard perspective, permissions, and visible records.
        </div>
      )}
    </div>
  );
}
