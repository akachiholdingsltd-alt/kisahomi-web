'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Globe,
  ShieldCheck,
  Sprout,
  Truck,
  Leaf,
  GraduationCap,
  Send,
  MessageSquare,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { performFullSignOut } from '@/lib/signout';

interface PartnerProfile {
  id: string;
  organization_name: string;
  website_url: string | null;
  contact_name: string | null;
  contact_email: string | null;
  focus_areas: string | null;
  status: string;
  can_view_aggregation: boolean;
  can_view_seedlings: boolean;
  can_view_soil_impact: boolean;
  can_view_community_trainings: boolean;
}

interface ImpactMetrics {
  counties_covered: string[];
  aggregation_centres_active: number;
  seed_and_seedling_centres: number;
  participating_farms_count: number;
  outgrower_farms_count: number;
  total_cultivated_acres: number;
  seedlings_currently_tracked: number;
  diversified_crops_tracked_count: number;
  community_trainings_logged: number;
  organic_compliance_pct: number;
}

interface PartnerMessage {
  id: string;
  sender_role: 'partner' | 'management';
  sender_name: string;
  subject: string;
  body: string;
  created_at: string;
}

export default function NgoPartnerPortalPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [isPreview, setIsPreview] = useState(false);
  const [impact, setImpact] = useState<ImpactMetrics | null>(null);
  const [messages, setMessages] = useState<PartnerMessage[]>([]);

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  async function loadPortal() {
    try {
      const res = await fetch('/api/v1/partner/portal');
      const d = await res.json().catch(() => ({}));
      if (res.status === 401) {
        window.location.href = '/login?next=/partner';
        return;
      }
      if (!res.ok) {
        setError(d.error || 'Partner portal access is not enabled for this account.');
        return;
      }
      setPartner(d.partner);
      setIsPreview(Boolean(d.isManagementPreview));
      setImpact(d.impact);
      setMessages(d.messages || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPortal();
  }, []);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setSentNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/partner/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, body }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || 'Could not send message.');
        return;
      }
      setSubject('');
      setBody('');
      setSentNotice('Message delivered to KISAHOMI Partner Centre (Management & Super Admins notified).');
      await loadPortal();
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-kisahomi-muted">
        Loading KISAHOMI Partner Impact Portal...
      </div>
    );
  }

  if (error && !partner) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="kisahomi-card space-y-4 p-8">
          <h1 className="font-serif text-2xl font-bold text-kisahomi-forest">
            Partner Portal Access Required
          </h1>
          <p className="text-sm text-kisahomi-muted">{error}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/login" className="kisahomi-btn-primary text-xs">
              Sign In with Partner Account
            </Link>
            <Link href="/" className="kisahomi-btn-secondary text-xs">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-kisahomi-forest/15 pb-6">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            <Globe className="h-3.5 w-3.5" />
            KISAHOMI NGO &amp; Community Impact Portal
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {partner?.organization_name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-kisahomi-muted">
            {partner?.focus_areas && <span>{partner.focus_areas}</span>}
            {partner?.website_url && (
              <a
                href={partner.website_url.startsWith('http') ? partner.website_url : `https://${partner.website_url}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-kisahomi-forest hover:underline"
              >
                {partner.website_url.replace(/^https?:\/\//, '')} <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPreview && (
            <Link href="/ops/partners" className="kisahomi-btn-primary text-xs">
              Back to Ops Partner Centre
            </Link>
          )}
          <button
            type="button"
            onClick={() => performFullSignOut('/login?signed_out=1')}
            className="kisahomi-btn-secondary text-xs"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Privacy Assurance Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p>
          <strong>Anonymized Program Impact View:</strong> This portal displays live, aggregated KISAHOMI community impact metrics across four Western Kenya counties while keeping individual farmer identities, exact farm locations, and internal financial records private.
        </p>
      </div>

      {/* Aggregated Impact Metrics */}
      {impact && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
            Live KISAHOMI Program Impact
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {partner?.can_view_aggregation && (
              <>
                <div className="kisahomi-card p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                    <Truck className="h-4 w-4 text-kisahomi-leaf" /> Aggregation Footprint
                  </div>
                  <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
                    {impact.aggregation_centres_active} Hubs
                  </p>
                  <p className="mt-1 text-xs text-kisahomi-muted">
                    Counties: {impact.counties_covered.join(', ')}
                  </p>
                </div>

                <div className="kisahomi-card p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                    <Globe className="h-4 w-4 text-kisahomi-leaf" /> Participating Network
                  </div>
                  <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
                    {impact.participating_farms_count} Farms
                  </p>
                  <p className="mt-1 text-xs text-kisahomi-muted">
                    {impact.total_cultivated_acres > 0
                      ? `${impact.total_cultivated_acres} total cultivated acres`
                      : `${impact.outgrower_farms_count} active outgrower partner farms`}
                  </p>
                </div>
              </>
            )}

            {partner?.can_view_seedlings && (
              <div className="kisahomi-card p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                  <Sprout className="h-4 w-4 text-kisahomi-leaf" /> Seed &amp; Seedling Centres
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
                  {impact.seed_and_seedling_centres} Centres
                </p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  {impact.seedlings_currently_tracked.toLocaleString()} seedlings tracked •{' '}
                  {impact.diversified_crops_tracked_count} diversified crops
                </p>
              </div>
            )}

            {partner?.can_view_soil_impact && (
              <div className="kisahomi-card p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                  <Leaf className="h-4 w-4 text-kisahomi-leaf" /> Regenerative Compliance
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
                  {impact.organic_compliance_pct}% Organic
                </p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Syntropic agroforestry, soil &amp; Brix monitoring across network
                </p>
              </div>
            )}

            {partner?.can_view_community_trainings && (
              <div className="kisahomi-card p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
                  <GraduationCap className="h-4 w-4 text-kisahomi-leaf" /> Trainings &amp; Field Days
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
                  {impact.community_trainings_logged} Logged
                </p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  Farmer capacity building, Buzzing Safari &amp; syntropic workshops
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Partner Messaging Centre */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form onSubmit={handleSendMessage} className="kisahomi-card space-y-4 p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-kisahomi-leaf" />
              <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
                Partner Messaging Centre
              </h2>
            </div>
            <p className="text-xs text-kisahomi-muted">
              Send project updates, community aggregation proposals, or coordination requests directly to KISAHOMI Management.
            </p>

            {sentNotice && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                {sentNotice}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-900">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Siaya Community Aggregation Co-Funding Proposal"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Message *</label>
              <textarea
                required
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your communication to KISAHOMI Management..."
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={sending || isPreview}
              className="kisahomi-btn-primary w-full text-xs disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {isPreview
                ? 'Preview Mode (Use Ops Partner Centre to Reply)'
                : sending
                ? 'Sending...'
                : 'Send to KISAHOMI Partner Centre'}
            </button>
          </form>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <h3 className="font-serif text-xl font-bold text-kisahomi-forest">
            Communication History ({messages.length})
          </h3>
          {messages.length === 0 ? (
            <div className="kisahomi-card p-6 text-xs text-kisahomi-muted">
              No messages exchanged yet. Send your first message using the Partner Messaging Centre form.
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`kisahomi-card p-4 text-xs ${
                    m.sender_role === 'management'
                      ? 'border-kisahomi-forest/30 bg-emerald-50/40'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-[10px] font-bold uppercase text-kisahomi-forest">
                      {m.sender_role === 'management' ? 'KISAHOMI Management' : partner?.organization_name}
                    </span>
                    <span className="text-[10px] text-kisahomi-muted">
                      {new Date(m.created_at).toLocaleString('en-KE', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-sm font-bold text-kisahomi-forest">{m.subject}</p>
                  <p className="mt-1 whitespace-pre-line text-kisahomi-ink/90">{m.body}</p>
                  <p className="mt-2 text-[10px] text-kisahomi-muted">Sent by {m.sender_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
