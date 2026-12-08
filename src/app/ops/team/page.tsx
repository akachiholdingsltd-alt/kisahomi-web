'use client';

import { useEffect, useState } from 'react';
import PasswordInput from '@/components/PasswordInput';
import { ROLE_RESTRICTIONS, STAFF_PRESET_TEMPLATES } from '@/lib/rbac';
import { Shield, UserPlus, CheckCircle2, Lock } from 'lucide-react';

interface StaffMember {
  id: string;
  email: string;
  display_name: string;
  phone: string | null;
  org_entity: string;
  app_role: string;
  department: string;
  must_change_password: boolean;
  is_active: boolean;
  pause_reason?: string | null;
}

const ALL_ROLES = [
  'super_admin',
  'director',
  'operations_manager',
  'field_officer',
  'processing_manager',
  'aggregation_admin',
  'storekeeper',
  'sales_marketing',
  'site_supervisor',
  'livestock_officer',
  'finance_reviewer',
  'auditor',
  'read_only',
];

export default function OpsTeamPage() {
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [saving, setSaving] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    display_name: '',
    email: '',
    phone: '',
    org_entity: 'joint',
    app_role: 'operations_manager',
    department: 'operations_sales',
    temp_password: '',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/team');
    if (res.ok) {
      const d = await res.json();
      setMembers(d.members || []);
    } else if (res.status === 403) {
      setError('Restricted: Only Super Admins and Directors can manage team accounts and roles.');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleProvisionCoreAccounts() {
    setProvisioning(true);
    setNotice(null);
    setError(null);
    const res = await fetch('/api/v1/ops/team/provision-accounts', { method: 'POST' });
    const data = await res.json();
    setProvisioning(false);
    if (!res.ok) {
      setError(data.error || 'Batch provisioning failed.');
      return;
    }
    const summary = (data.results || [])
      .map((r: { email: string; status: string }) => `${r.email} (${r.status})`)
      .join(', ');
    setNotice(`All 6 accounts provisioned with first-login password change enforced: ${summary}`);
    refresh();
  }

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const res = await fetch('/api/v1/ops/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || 'Could not create staff account.');
      return;
    }
    setNotice(
      `Staff account created for ${form.display_name} (${form.email}) as ${form.app_role.replaceAll('_', ' ')}. Action logged in Security Audit Trail.`
    );
    setForm({ ...form, display_name: '', email: '', phone: '', temp_password: '' });
    refresh();
  }

  async function handleRoleChange(member: StaffMember, newRole: string) {
    const res = await fetch('/api/v1/ops/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: member.id,
        app_role: newRole,
        department: member.department || 'operations_sales',
        is_active: member.is_active,
      }),
    });
    if (res.ok) {
      setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, app_role: newRole } : m)));
      setNotice(`Updated ${member.display_name} to ${newRole.replaceAll('_', ' ')} (logged in audit trail).`);
    }
  }


  async function handleTogglePause(member: StaffMember) {
    let reason: string | null = null;
    if (member.is_active) {
      reason = prompt(`Enter reason for pausing ${member.display_name}:`);
      if (!reason || reason.trim().length < 3) return;
    }
    const res = await fetch('/api/v1/ops/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: member.id,
        app_role: member.app_role || 'read_only',
        department: member.department || 'operations_sales',
        is_active: !member.is_active,
        pause_reason: reason,
      }),
    });
    if (res.ok) {
      setNotice(member.is_active ? `Paused ${member.display_name} (${reason}).` : `Resumed ${member.display_name}.`);
      refresh();
    }
  }

  async function handleRemoveUser(member: StaffMember) {
    const reason = prompt(`Type a reason to permanently REMOVE ${member.display_name} (${member.email}):`);
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch(`/api/v1/ops/team?id=${member.id}&reason=${encodeURIComponent(reason)}`, {
      method: 'DELETE',
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Could not remove user.');
      return;
    }
    setNotice(`Removed ${member.display_name} and logged in Security Audit Trail.`);
    refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Super Admin Access Control (13-Role Least-Privilege RBAC)
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Team, Department Roles &amp; Access Restrictions
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Provision logins for department heads, Nairobi hub dispatch, sales, county aggregation
          centre admins, and farm managers. Non-executive roles are automatically restricted from
          private farm/manager identities, financial ledgers, and audit logs.
        </p>
      </div>

      <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-white shadow-sm flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
            1-Click Core Account Provisioning (First-Login Password Change Enforced)
          </p>
          <p className="mt-1 text-xs text-white/90">
            Creates/activates Management (Maria, Ben, Churchill) and Outgrowers (Regina, Kentice, Dorothy) in Supabase Auth, links their Soil Reports, and requires a password change on first login.
          </p>
        </div>
        <button
          type="button"
          disabled={provisioning}
          onClick={handleProvisionCoreAccounts}
          className="shrink-0 rounded-full bg-kisahomi-gold px-4 py-2.5 text-xs font-bold text-kisahomi-ink hover:bg-amber-300 disabled:opacity-50"
        >
          {provisioning ? 'Provisioning...' : 'Provision All 6 Accounts'}
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          <Lock className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* One-Click Department Role Presets */}
      <div className="kisahomi-card p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
          Quick-Fill Pre-Configured KISAHOMI Staff Templates
        </p>
        <p className="mt-0.5 text-xs text-kisahomi-muted">
          Click any staff role below to pre-fill their exact department &amp; access rights, then
          enter their email and temporary password:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {STAFF_PRESET_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  display_name: tpl.display_name,
                  app_role: tpl.app_role,
                  department: tpl.department,
                  org_entity: tpl.org_entity,
                }))
              }
              className="rounded-full border border-kisahomi-forest/20 bg-kisahomi-cream px-3 py-1.5 text-xs font-semibold text-kisahomi-forest transition hover:bg-kisahomi-forest hover:text-kisahomi-cream"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreateStaff} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <UserPlus className="h-5 w-5 text-kisahomi-leaf" /> Onboard Staff Member
          </h2>
          <input
            type="text"
            required
            placeholder="Full Name (e.g. Ms. Otieno / Mr. Walgwe)"
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <input
            type="tel"
            placeholder="Phone (+254...)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.app_role}
              onChange={(e) => setForm({ ...form, app_role: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="executive">Executive</option>
              <option value="operations_sales">Operations &amp; Sales (Ms. Otieno)</option>
              <option value="production">Production &amp; Farms (Mr. Walgwe)</option>
              <option value="processing_analytics">Processing &amp; Analytics (Mr. Audi)</option>
            </select>
          </div>
          <select
            value={form.org_entity}
            onChange={(e) => setForm({ ...form, org_entity: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="joint">KISAHOMI Unified Team</option>
            <option value="akachi">Akachi Ventures Ltd</option>
            <option value="lacamo">Lacamo Organics Ltd</option>
          </select>

          <PasswordInput
            id="staff-temp-pass"
            name="tempPassword"
            label="Temporary First-Login Password (min 8 chars)"
            value={form.temp_password}
            onChange={(v) => setForm({ ...form, temp_password: v })}
            autoComplete="new-password"
          />

          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Provisioning...' : 'Create Staff Account'}
          </button>
        </form>

        <div className="kisahomi-card p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Shield className="h-5 w-5 text-kisahomi-forest" /> Active KISAHOMI Team ({members.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-kisahomi-cream px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-kisahomi-forest">
                    {m.display_name}{' '}
                    {!m.is_active && (
                      <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                        Paused
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-kisahomi-muted">
                    {m.email} &bull; {m.department?.replaceAll('_', ' ') || 'team'}
                  </p>
                  {!m.is_active && m.pause_reason && (
                    <p className="mt-0.5 text-[11px] font-medium text-amber-800">
                      Pause reason: {m.pause_reason}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={m.app_role || 'read_only'}
                  onChange={(e) => handleRoleChange(m, e.target.value)}
                  className="rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1 text-xs font-semibold text-kisahomi-forest"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleTogglePause(m)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                    m.is_active ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {m.is_active ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveUser(m)}
                  className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                >
                  Remove
                </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Role Permissions & Restrictions Matrix */}
      <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
        <div className="border-b border-kisahomi-forest/10 px-5 py-4">
          <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
            Role Access Rights &amp; Data Protection Restrictions
          </h2>
          <p className="mt-0.5 text-xs text-kisahomi-muted">
            Every role is enforced across both navigation and server APIs to protect farmer privacy
            and prevent internal fraud.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-xs">
            <thead className="bg-kisahomi-sand/70 font-semibold uppercase tracking-wider text-kisahomi-forest">
              <tr>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Allowed Actions (Can Do)</th>
                <th className="px-4 py-3">Hard Restrictions (Cannot Do)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kisahomi-forest/10">
              {ROLE_RESTRICTIONS.map((r) => (
                <tr key={r.role} className="hover:bg-kisahomi-cream/40">
                  <td className="px-4 py-3 font-semibold text-kisahomi-forest">
                    {r.label}
                    <span className="block font-mono text-[10px] font-normal text-kisahomi-muted">
                      {r.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-kisahomi-ink">{r.canDo}</td>
                  <td className="px-4 py-3 text-red-800">{r.cannotDo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
