'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Handshake,
  Plus,
  Send,
  KeyRound,
  Trash2,
  Edit3,
  ExternalLink,
  CheckCircle2,
  PauseCircle,
  MessageSquare,
  X,
} from 'lucide-react';

interface NgoPartner {
  id: string;
  organization_name: string;
  website_url: string | null;
  contact_name: string | null;
  contact_email: string | null;
  user_id: string | null;
  focus_areas: string | null;
  status: 'active' | 'paused' | 'revoked';
  can_view_aggregation: boolean;
  can_view_seedlings: boolean;
  can_view_soil_impact: boolean;
  can_view_community_trainings: boolean;
  created_at: string;
}

interface PartnerMessage {
  id: string;
  partner_id: string;
  organization_name: string;
  sender_role: 'partner' | 'management';
  sender_name: string;
  sender_email: string;
  subject: string;
  body: string;
  is_read_by_management: boolean;
  created_at: string;
}

export default function OpsPartnerCentrePage() {
  const [partners, setPartners] = useState<NgoPartner[]>([]);
  const [messages, setMessages] = useState<PartnerMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Add / Edit Partner Form
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  const [website, setWebsite] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [focusAreas, setFocusAreas] = useState('Community Aggregation & Regenerative Agriculture');
  const [provisionLogin, setProvisionLogin] = useState(true);
  const [tempPassword, setTempPassword] = useState('Partner2027@');
  const [permAgg, setPermAgg] = useState(true);
  const [permSeed, setPermSeed] = useState(true);
  const [permSoil, setPermSoil] = useState(true);
  const [permTrain, setPermTrain] = useState(true);

  // Messaging Centre
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('ALL');
  const [replyPartnerId, setReplyPartnerId] = useState<string>('');
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');

  async function loadAll() {
    try {
      const res = await fetch('/api/v1/ops/partners');
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || 'Partner Centre is restricted to Super Admins and Management.');
        return;
      }
      const d = await res.json();
      setPartners(d.partners || []);
      setMessages(d.messages || []);
      if ((d.partners || []).length > 0 && !replyPartnerId) {
        setReplyPartnerId(d.partners[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function resetForm() {
    setEditingId(null);
    setOrgName('');
    setWebsite('');
    setContactName('');
    setContactEmail('');
    setFocusAreas('Community Aggregation & Regenerative Agriculture');
    setProvisionLogin(true);
    setTempPassword('Partner2027@');
    setPermAgg(true);
    setPermSeed(true);
    setPermSoil(true);
    setPermTrain(true);
    setShowAdd(false);
  }

  function startEdit(p: NgoPartner) {
    setEditingId(p.id);
    setOrgName(p.organization_name);
    setWebsite(p.website_url || '');
    setContactName(p.contact_name || '');
    setContactEmail(p.contact_email || '');
    setFocusAreas(p.focus_areas || '');
    setProvisionLogin(!p.user_id);
    setPermAgg(p.can_view_aggregation);
    setPermSeed(p.can_view_seedlings);
    setPermSoil(p.can_view_soil_impact);
    setPermTrain(p.can_view_community_trainings);
    setShowAdd(true);
  }

  async function handleSavePartner(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const isEdit = Boolean(editingId);
      const res = await fetch('/api/v1/ops/partners', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingId } : { kind: 'create_partner' }),
          organization_name: orgName,
          website_url: website || null,
          contact_name: contactName || null,
          contact_email: contactEmail || null,
          focus_areas: focusAreas || null,
          provision_login: Boolean(provisionLogin && contactEmail.trim()),
          temp_password: tempPassword,
          can_view_aggregation: permAgg,
          can_view_seedlings: permSeed,
          can_view_soil_impact: permSoil,
          can_view_community_trainings: permTrain,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not save partner.');
        return;
      }
      const pwdNote = d.provisionedPassword
        ? ` Login ready: ${contactEmail} / Temp Password: ${d.provisionedPassword} (prompted to change on first login).`
        : '';
      setMsg(`${isEdit ? 'Updated' : 'Added'} partner "${orgName}".${pwdNote}`);
      resetForm();
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(p: NgoPartner, status: 'active' | 'paused' | 'revoked') {
    const res = await fetch('/api/v1/ops/partners', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, status }),
    });
    if (res.ok) {
      setMsg(`${p.organization_name} status changed to ${status}.`);
      await loadAll();
    }
  }

  async function handleDeletePartner(p: NgoPartner) {
    if (!confirm(`Remove ${p.organization_name} and all its partner messages?`)) return;
    const res = await fetch(`/api/v1/ops/partners?id=${encodeURIComponent(p.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMsg(`Removed partner "${p.organization_name}".`);
      await loadAll();
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyPartnerId) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'reply_message',
          partner_id: replyPartnerId,
          subject: replySubject || 'Re: KISAHOMI Community Partnership',
          body: replyBody,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not send reply.');
        return;
      }
      setReplySubject('');
      setReplyBody('');
      setMsg('Reply sent to NGO Partner Portal.');
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  const filteredMessages =
    selectedPartnerId === 'ALL'
      ? messages
      : messages.filter((m) => m.partner_id === selectedPartnerId);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            <Handshake className="h-3.5 w-3.5" />
            Management &amp; Super Admin Only
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest sm:text-3xl">
            Partner Centre &amp; Messaging Hub
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Add, edit, or revoke NGO partners (starting with Umande Trust), control which anonymized impact cards they see, and manage incoming partner messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/partner" className="kisahomi-btn-secondary text-xs">
            <ExternalLink className="h-3.5 w-3.5" /> Preview Impact Portal
          </Link>
          <button
            type="button"
            onClick={() => (showAdd ? resetForm() : setShowAdd(true))}
            className="kisahomi-btn-primary text-xs"
          >
            {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showAdd ? 'Close Form' : 'Add NGO Partner'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900">
          {err}
        </div>
      )}

      {/* Add / Edit Partner Form */}
      {showAdd && (
        <form onSubmit={handleSavePartner} className="kisahomi-card space-y-4 p-5">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            {editingId ? `Edit Partner — ${orgName}` : 'Add New NGO / Community Partner'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Organization Name *</label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g., Umande Trust"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Website URL</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://umande.org"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Contact Person</label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Partnership Coordinator Name"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">
                Partner Login Email (for /partner)
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="partnerships@umande.org"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-kisahomi-forest">Focus Areas</label>
              <input
                type="text"
                value={focusAreas}
                onChange={(e) => setFocusAreas(e.target.value)}
                placeholder="Community Aggregation, WASH, Agroecology..."
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/60 p-3 space-y-2">
            <p className="text-xs font-bold text-kisahomi-forest">
              Anonymized Impact Cards Visible to This Partner (Zero Farmer PII / Zero Financials)
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-kisahomi-forest">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={permAgg} onChange={(e) => setPermAgg(e.target.checked)} />
                Aggregation &amp; Acreage Footprint
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={permSeed} onChange={(e) => setPermSeed(e.target.checked)} />
                Seed &amp; Seedling Centres
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={permSoil} onChange={(e) => setPermSoil(e.target.checked)} />
                Regenerative &amp; Organic Compliance
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={permTrain} onChange={(e) => setPermTrain(e.target.checked)} />
                Community Trainings &amp; Field Days
              </label>
            </div>
          </div>

          {contactEmail.trim() && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
              <label className="inline-flex items-center gap-1.5 font-bold text-amber-950">
                <input
                  type="checkbox"
                  checked={provisionLogin}
                  onChange={(e) => setProvisionLogin(e.target.checked)}
                />
                <KeyRound className="h-3.5 w-3.5" /> Create / Reset Partner Login Account
              </label>
              {provisionLogin && (
                <input
                  type="text"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs"
                  placeholder="Temp Password"
                />
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
              {busy ? 'Saving...' : editingId ? 'Save Partner Changes' : 'Save & Activate Partner'}
            </button>
            <button type="button" onClick={resetForm} className="kisahomi-btn-secondary text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="kisahomi-card p-8 text-center text-xs text-kisahomi-muted">
          Loading Partner Centre...
        </div>
      ) : (
        <>
          {/* Partner Cards */}
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
              Registered NGO &amp; Community Partners ({partners.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {partners.map((p) => {
                const unread = messages.filter(
                  (m) => m.partner_id === p.id && m.sender_role === 'partner' && !m.is_read_by_management
                ).length;
                return (
                  <div key={p.id} className="kisahomi-card flex flex-col justify-between gap-3 p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === 'active'
                              ? 'bg-emerald-100 text-emerald-900'
                              : p.status === 'paused'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {p.status}
                        </span>
                        {unread > 0 && (
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {unread} new message{unread === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-lg font-bold text-kisahomi-forest">
                        {p.organization_name}
                      </h3>
                      {p.website_url && (
                        <a
                          href={p.website_url.startsWith('http') ? p.website_url : `https://${p.website_url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-kisahomi-leaf hover:underline"
                        >
                          {p.website_url.replace(/^https?:\/\//, '')} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {p.focus_areas && (
                        <p className="mt-1 text-xs text-kisahomi-muted">{p.focus_areas}</p>
                      )}
                      <p className="mt-2 text-xs text-kisahomi-ink">
                        Login Email: <strong>{p.contact_email || 'Not assigned yet (click Edit)'}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-kisahomi-forest/10 pt-3">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-kisahomi-sand px-2.5 py-1.5 text-[11px] font-bold text-kisahomi-forest hover:bg-kisahomi-gold/40"
                      >
                        <Edit3 className="h-3 w-3" /> Edit / Set Login
                      </button>
                      {p.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(p, 'paused')}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-900"
                        >
                          <PauseCircle className="h-3 w-3" /> Pause
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(p, 'active')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Activate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePartner(p)}
                        className="ml-auto rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                        aria-label="Delete partner"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Partner Messaging Centre */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-kisahomi-forest">
                  <MessageSquare className="h-5 w-5 text-kisahomi-leaf" />
                  Partner Messaging Centre ({filteredMessages.length})
                </h2>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-kisahomi-forest"
                >
                  <option value="ALL">All Partners</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.organization_name}
                    </option>
                  ))}
                </select>
              </div>

              {filteredMessages.length === 0 ? (
                <div className="kisahomi-card p-6 text-xs text-kisahomi-muted">
                  No messages from NGO partners yet. When Umande Trust or another partner sends a message from their portal, it appears here and rings the Notification Bell.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`kisahomi-card p-4 text-xs ${
                        m.sender_role === 'partner' ? 'border-amber-300 bg-amber-50/30' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-kisahomi-forest/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-kisahomi-forest">
                          {m.sender_role === 'partner' ? m.organization_name : `Reply → ${m.organization_name}`}
                        </span>
                        <span className="text-[10px] text-kisahomi-muted">
                          {new Date(m.created_at).toLocaleString('en-KE', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      <p className="mt-1.5 font-serif text-sm font-bold text-kisahomi-forest">{m.subject}</p>
                      <p className="mt-1 whitespace-pre-line text-kisahomi-ink/90">{m.body}</p>
                      <p className="mt-1.5 text-[10px] text-kisahomi-muted">
                        From: {m.sender_name} ({m.sender_email})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <form onSubmit={handleReply} className="kisahomi-card space-y-3 p-5">
                <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
                  Send Message / Reply to Partner
                </h3>
                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">Select Partner *</label>
                  <select
                    required
                    value={replyPartnerId}
                    onChange={(e) => setReplyPartnerId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  >
                    {partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.organization_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">Subject *</label>
                  <input
                    type="text"
                    required
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    placeholder="e.g., Re: Siaya Community Aggregation Partnership"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">Message *</label>
                  <textarea
                    required
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write your reply to the NGO partner..."
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <button type="submit" disabled={busy || partners.length === 0} className="kisahomi-btn-primary w-full text-xs">
                  <Send className="h-4 w-4" /> {busy ? 'Sending...' : 'Send Reply to Partner'}
                </button>
              </form>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
