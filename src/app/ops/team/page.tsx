'use client';

import { useEffect, useState } from 'react';
import PasswordInput from '@/components/PasswordInput';
import { Shield, UserPlus, CheckCircle2 } from 'lucide-react';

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
}

const ALL_ROLES = [
  'super_admin',
  'director',
  'operations_manager',
  'field_officer',
  'site_supervisor',
  'storekeeper',
  'livestock_officer',
  'processing_manager',
  'finance_reviewer',
  'auditor',
  'read_only',
];

export default function OpsTeamPage() {
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [saving, setSaving] = useState(false);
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
    }
  }

  useEffect(() => {
    refresh();
  }, []);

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
      `Staff account created for ${form.display_name} (${form.email}). They will be prompted to set a personal password on first login.`
    );
    setForm({ ...form, display_name: '', email: '', phone: '', temp_password: '' });
    refresh();
  }

  async function handleRoleChange(member: StaffMember, newRole: string) {
    await fetch('/api/v1/ops/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: member.id,
        app_role: newRole,
        department: member.department || 'operations_sales',
        is_active: member.is_active,
      }),
    });
    setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, app_role: newRole } : m)));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Super Admin Access Control (11-Role RBAC)
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Team &amp; Role Management
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Create logins for Ms. Otieno, Mr. Walgwe, Mr. Audi, Brenda, Nympha, Ettah, and all farm
          managers directly inside KISAHOMI. Every new account enforces a personal password change
          on first login.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreateStaff} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <UserPlus className="h-5 w-5 text-kisahomi-leaf" /> Onboard New Staff Member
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
                  <p className="font-semibold text-kisahomi-forest">{m.display_name}</p>
                  <p className="text-xs text-kisahomi-muted">
                    {m.email} &bull; {m.department?.replaceAll('_', ' ') || 'team'}
                  </p>
                </div>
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
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
