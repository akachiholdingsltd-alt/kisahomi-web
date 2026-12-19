'use client';

import FarmHandOversightPanel from '@/components/FarmHandOversightPanel';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { performFullSignOut } from '@/lib/signout';
import {
  ShoppingBag,
  LogOut,
  LayoutDashboard,
  Printer,
  User,
  FileText,
  Eye,
  Download,
  UserPlus,
  X,
} from 'lucide-react';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import NoticeBoardCalendar from '@/components/NoticeBoardCalendar';
import FarmerJourneyExpenseSection from '@/components/FarmerJourneyExpenseSection';

interface BuyerOrder {
  id: string;
  order_number: string;
  status: string;
  total_kes: number;
  buyer_tier_snapshot: string;
  payment_method: string;
  created_at: string;
}

interface CustomerProfile {
  contact_name: string;
  tier: string;
  business_name: string | null;
  phone: string;
  delivery_county: string | null;
}

function formatTierLabel(tier?: string | null) {
  if (!tier) return 'Consumer';
  if (tier === 'outgrower') return 'KISAHOMI Member Farmer';
  if (tier === 'outgrower_supply') return 'KISAHOMI Outgrower';
  return tier.replace(/_/g, ' ');
}

export default function BuyerAccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string>('');
  const [isStaff, setIsStaff] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [payouts, setPayouts] = useState<Array<{
    id: string;
    payout_ref: string;
    crop_or_product: string;
    accepted_weight_kg: number;
    amount_kes: number;
    payment_method: string;
    status: string;
    cancel_reason: string | null;
    farmer_confirmed_tx_code: string | null;
    confirmed_at: string | null;
  }>>([]);
  const [txInputs, setTxInputs] = useState<Record<string, string>>({});
  const [payoutMsg, setPayoutMsg] = useState<string | null>(null);
  const [payoutErr, setPayoutErr] = useState<string | null>(null);
  const [farmAlerts, setFarmAlerts] = useState<Array<{
    id: string;
    site_name: string;
    category: string;
    severity: string;
    title: string;
    description: string;
    status: string;
    reported_by_email: string;
    created_at: string;
  }>>([]);
  const [myFarmHands, setMyFarmHands] = useState<Array<{
    id: string;
    site_name: string;
    full_name: string;
    phone: string | null;
    email: string | null;
    role_title: string;
    status: 'active' | 'deactivated';
  }>>([]);
  const [ownedSites, setOwnedSites] = useState<string[]>([]);
  const [ownedSiteDetails, setOwnedSiteDetails] = useState<Array<{ code: string; name: string }>>([]);
  const [showAddHandForm, setShowAddHandForm] = useState(false);
  const [savingHand, setSavingHand] = useState(false);
  const [handNotice, setHandNotice] = useState<string | null>(null);
  const [handErr, setHandErr] = useState<string | null>(null);
  const [newHandForm, setNewHandForm] = useState({
    site_code: '',
    full_name: '',
    phone: '',
    email: '',
    role_title: 'Farm Hand',
    provision_login: false,
  });
  const [farmDailyLogs, setFarmDailyLogs] = useState<Array<{
    id: string;
    site_name: string;
    log_date: string;
    worker_name: string;
    activities_summary: string;
    status: string;
    evidence_image_url: string | null;
    evidence_caption: string | null;
  }>>([]);
  const [activeDoc, setActiveDoc] = useState<{ title: string; file_url: string } | null>(null);
  const [farmerDocs, setFarmerDocs] = useState<Array<{
    id: string;
    farmer_code: string;
    title: string;
    doc_type: string;
    file_url: string;
    notes: string | null;
    auto_shared: boolean;
    created_at: string;
  }>>([]);

  async function refreshFarmHands() {
    try {
      const r = await fetch('/api/v1/ops/farm-hands');
      if (!r.ok) return;
      const d = await r.json();
      if (d?.farmHands) setMyFarmHands(d.farmHands);
      if (Array.isArray(d?.ownedSites)) {
        setOwnedSites(d.ownedSites);
        setNewHandForm((prev) => ({
          ...prev,
          site_code: prev.site_code || d.ownedSites[0] || '',
        }));
      }
      if (Array.isArray(d?.ownedSiteDetails)) {
        setOwnedSiteDetails(d.ownedSiteDetails);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    async function loadAccount() {
      if (!isSupabaseConfigured()) {
        fetch('/api/v1/account/confirm-payout')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (d?.payouts) setPayouts(d.payouts); })
          .catch(() => {});
        fetch('/api/v1/ops/documents?scope=mine')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (d?.documents) setFarmerDocs(d.documents); })
          .catch(() => {});
        fetch('/api/v1/account/farm-alerts')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.issues) setFarmAlerts(d.issues);
            if (d?.dailyLogs) setFarmDailyLogs(d.dailyLogs);
          })
          .catch(() => {});
        refreshFarmHands();
        setLoading(false);
        return;
      }
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login?next=/account');
        return;
      }

      setEmail(user.email || '');

      const [profRes, custRes] = await Promise.all([
        supabase.from('profiles').select('app_role').eq('id', user.id).maybeSingle(),
        supabase.from('customer_accounts').select('*').eq('user_id', user.id).maybeSingle(),
      ]);

      if (profRes.data?.app_role) setIsStaff(true);
      if (custRes.data) {
        setCustomer(custRes.data as CustomerProfile);
        const { data: ordData } = await supabase
          .from('orders')
          .select('id, order_number, status, total_kes, buyer_tier_snapshot, payment_method, created_at')
          .eq('customer_id', custRes.data.id)
          .order('created_at', { ascending: false })
          .limit(30);
        setOrders((ordData as BuyerOrder[]) || []);
      }

      fetch('/api/v1/account/confirm-payout')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.payouts) setPayouts(d.payouts); })
        .catch(() => {});
      fetch('/api/v1/ops/documents?scope=mine')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.documents) setFarmerDocs(d.documents); })
        .catch(() => {});
      fetch('/api/v1/account/farm-alerts')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.issues) setFarmAlerts(d.issues);
          if (d?.dailyLogs) setFarmDailyLogs(d.dailyLogs);
        })
        .catch(() => {});
      refreshFarmHands();
      setLoading(false);
    }

    loadAccount();
  }, [router]);

  async function handleConfirmPayout(payoutId: string) {
    setPayoutMsg(null);
    setPayoutErr(null);
    const code = (txInputs[payoutId] || '').trim();
    if (code.length < 4) {
      setPayoutErr('Please enter the exact M-Pesa or Bank transaction code you received.');
      return;
    }
    const res = await fetch('/api/v1/account/confirm-payout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payout_id: payoutId, tx_code: code }),
    });
    const d = await res.json();
    if (!res.ok) {
      setPayoutErr(d.error || 'Verification failed.');
      return;
    }
    setPayoutMsg(d.message || 'Receipt confirmed and transaction closed.');
    const reload = await fetch('/api/v1/account/confirm-payout');
    if (reload.ok) {
      const rd = await reload.json();
      setPayouts(rd.payouts || []);
    }
  }

  async function handleOwnerAddFarmHand(e: React.FormEvent) {
    e.preventDefault();
    setHandNotice(null);
    setHandErr(null);
    const targetCode = newHandForm.site_code || ownedSites[0] || '';
    if (!targetCode) {
      setHandErr('Your farm site is not yet linked to your account. Contact KISAHOMI Admin.');
      return;
    }
    if (!newHandForm.full_name.trim()) {
      setHandErr('Please enter the farm hand full name.');
      return;
    }

    setSavingHand(true);
    const matchedSite = ownedSiteDetails.find((s) => s.code === targetCode);
    const res = await fetch('/api/v1/ops/farm-hands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_code: targetCode,
        site_name: matchedSite?.name || targetCode,
        full_name: newHandForm.full_name.trim(),
        phone: newHandForm.phone.trim() || null,
        email: newHandForm.email.trim() || null,
        role_title: newHandForm.role_title.trim() || 'Farm Hand',
        provision_login: newHandForm.provision_login && Boolean(newHandForm.email.trim()),
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSavingHand(false);

    if (!res.ok) {
      setHandErr(d.error || 'Could not add farm hand.');
      return;
    }

    const pwdNote = d.provisionedPassword
      ? ` — App Login created: ${newHandForm.email.trim()} / Temp Password: ${d.provisionedPassword}`
      : '';
    setHandNotice(`Added farm hand "${newHandForm.full_name.trim()}" to your farm.${pwdNote}`);
    setNewHandForm({
      site_code: targetCode,
      full_name: '',
      phone: '',
      email: '',
      role_title: 'Farm Hand',
      provision_login: false,
    });
    setShowAddHandForm(false);
    refreshFarmHands();
  }

  async function handleOwnerToggleFarmHand(id: string, currentStatus: 'active' | 'deactivated') {
    setHandNotice(null);
    setHandErr(null);
    const nextStatus = currentStatus === 'active' ? 'deactivated' : 'active';
    const res = await fetch('/api/v1/ops/farm-hands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    if (res.ok) {
      setMyFarmHands((prev) => prev.map((fh) => (fh.id === id ? { ...fh, status: nextStatus } : fh)));
    }
  }

  async function handleOwnerRemoveFarmHand(id: string, name: string) {
    if (!confirm(`Remove farm hand ${name} from your farm?`)) return;
    setHandNotice(null);
    setHandErr(null);
    const res = await fetch(`/api/v1/ops/farm-hands?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setMyFarmHands((prev) => prev.filter((fh) => fh.id !== id));
      setHandNotice(`Removed farm hand ${name} from your farm.`);
    }
  }

  async function handleSignOut() {
    await performFullSignOut('/login?signed_out=1');
  }

  const isFarmerPortalUser =
    ownedSites.length > 0 ||
    myFarmHands.length > 0 ||
    customer?.tier === 'outgrower' ||
    customer?.tier === 'outgrower_supply';

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-kisahomi-muted">
        Loading your KISAHOMI account...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            My KISAHOMI Account
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            Welcome, {customer?.contact_name || email.split('@')[0] || 'Member'}
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">{email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {isStaff && (
            <Link href="/ops" className="kisahomi-btn-primary">
              <LayoutDashboard className="h-4 w-4" /> Open Operations Hub
            </Link>
          )}
          <Link href="/shop" className="kisahomi-btn-secondary">
            <ShoppingBag className="h-4 w-4" /> Browse Shop
          </Link>
          <button type="button" onClick={handleSignOut} className="kisahomi-btn-secondary">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Account Summary Card */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="kisahomi-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            <User className="h-4 w-4 text-kisahomi-leaf" /> Account Tier
          </div>
          <p className="mt-2 font-serif text-2xl font-bold capitalize text-kisahomi-forest">
            {formatTierLabel(customer?.tier)}
          </p>
          {customer?.business_name && (
            <p className="mt-1 text-xs text-kisahomi-muted">{customer.business_name}</p>
          )}
        </div>

        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Delivery Region &amp; Phone
          </p>
          <p className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
            {customer?.delivery_county || 'Kenya'}
          </p>
          <p className="mt-1 text-xs text-kisahomi-muted">{customer?.phone || 'Add phone at checkout'}</p>
        </div>

        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Orders Placed
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            {orders.length}
          </p>
        </div>
      </div>

      {/* Common Notice Board & Internal Calendar (STRICTLY Member Farmers, Outgrowers & Staff Only) */}
      {(isStaff || customer?.tier === 'outgrower' || customer?.tier === 'outgrower_supply') && (
        <NoticeBoardCalendar compact />
      )}

      {/* Private Farm Owner Alerts & Daily Activity Photo Logs (Specific Farm Owner & Management Only) */}
      {(farmAlerts.length > 0 || farmDailyLogs.length > 0) && (
        <section id="farm-alerts" className="mt-10 space-y-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
              My Farm Alerts &amp; Daily Activity Logs
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Private farm manager issue alerts and photo-verified daily farm activity logs visible only to you and KISAHOMI Management.
            </p>
          </div>

          {farmAlerts.length > 0 && (
            <div className="space-y-2.5">
              {farmAlerts.map((al) => (
                <div key={al.id} className="kisahomi-card border-amber-300 bg-amber-50/40 p-4 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-800">
                      {al.severity}
                    </span>
                    <span className="rounded-full bg-kisahomi-sand px-2 py-0.5 text-[10px] font-bold uppercase text-kisahomi-forest">
                      {al.status.replace('_', ' ')}
                    </span>
                    <span className="font-semibold text-kisahomi-forest">{al.site_name}</span>
                  </div>
                  <p className="mt-1.5 font-serif text-base font-bold text-kisahomi-forest">{al.title}</p>
                  <p className="mt-1 text-kisahomi-ink/90">{al.description}</p>
                  <p className="mt-1.5 text-[11px] text-kisahomi-muted">
                    Reported by {al.reported_by_email} • {new Date(al.created_at).toLocaleString('en-KE')}
                  </p>
                </div>
              ))}
            </div>
          )}

          {farmDailyLogs.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {farmDailyLogs.map((dl) => (
                <div key={dl.id} className="kisahomi-card space-y-2 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-kisahomi-forest">{dl.log_date} • {dl.worker_name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${dl.status === 'closed' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                      {dl.status === 'closed' ? 'Photo Verified' : 'Open'}
                    </span>
                  </div>
                  <p className="text-[11px] text-kisahomi-muted">{dl.site_name}</p>
                  <p className="text-kisahomi-ink/90">{dl.activities_summary}</p>
                  {dl.evidence_image_url && (
                    <img
                      src={dl.evidence_image_url}
                      alt={dl.evidence_caption || 'Farm status evidence'}
                      loading="lazy"
                      decoding="async"
                      className="mt-2 h-36 w-full rounded-xl border border-kisahomi-forest/15 object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* My Farm Hands (Farm Owner can add, deactivate, or remove anytime) */}
      {isFarmerPortalUser && (
        <section className="mt-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
                My Farm Hands
              </h2>
              <p className="mt-1 text-xs text-kisahomi-muted">
                Add, deactivate, or remove farm hands assigned to your farm at any time.
              </p>
            </div>
            {ownedSites.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHandNotice(null);
                  setHandErr(null);
                  setShowAddHandForm((v) => !v);
                }}
                className="kisahomi-btn-primary text-xs"
              >
                {showAddHandForm ? (
                  <>
                    <X className="h-3.5 w-3.5" /> Close Form
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" /> + Add Farm Hand
                  </>
                )}
              </button>
            )}
          </div>

          {handNotice && (
            <div className="rounded-xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-3 text-xs font-semibold text-kisahomi-forest">
              {handNotice}
            </div>
          )}
          {handErr && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {handErr}
            </div>
          )}

          {showAddHandForm && (
            <form
              onSubmit={handleOwnerAddFarmHand}
              className="kisahomi-card space-y-3 border-kisahomi-leaf/30 bg-kisahomi-cream/40 p-5 text-xs"
            >
              <p className="font-serif text-base font-bold text-kisahomi-forest">
                Add a New Farm Hand to Your Farm
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ownedSites.length > 1 && (
                  <select
                    value={newHandForm.site_code}
                    onChange={(e) => setNewHandForm({ ...newHandForm, site_code: e.target.value })}
                    className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  >
                    {ownedSites.map((code) => {
                      const matched = ownedSiteDetails.find((s) => s.code === code);
                      return (
                        <option key={code} value={code}>
                          {matched ? `${matched.name} (${code})` : code}
                        </option>
                      );
                    })}
                  </select>
                )}
                <input
                  type="text"
                  required
                  placeholder="Farm Hand Full Name *"
                  value={newHandForm.full_name}
                  onChange={(e) => setNewHandForm({ ...newHandForm, full_name: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="tel"
                  placeholder="Phone (+254...)"
                  value={newHandForm.phone}
                  onChange={(e) => setNewHandForm({ ...newHandForm, phone: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  placeholder="Email (optional — for app login)"
                  value={newHandForm.email}
                  onChange={(e) => setNewHandForm({ ...newHandForm, email: e.target.value })}
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-kisahomi-forest">
                  <input
                    type="checkbox"
                    checked={newHandForm.provision_login}
                    onChange={(e) => setNewHandForm({ ...newHandForm, provision_login: e.target.checked })}
                    className="accent-kisahomi-forest"
                  />
                  Create App Login for this farm hand (Temp Password: FarmHand2027@)
                </label>
                <button type="submit" disabled={savingHand} className="kisahomi-btn-primary text-xs">
                  {savingHand ? 'Saving...' : 'Save Farm Hand'}
                </button>
              </div>
            </form>
          )}

          {myFarmHands.length === 0 ? (
            <div className="kisahomi-card p-5 text-xs text-kisahomi-muted">
              No farm hands added yet. Click <strong>+ Add Farm Hand</strong> above to register your farm worker or supervisor.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {myFarmHands.map((fh) => (
                <div key={fh.id} className="kisahomi-card flex items-center justify-between gap-3 p-4 text-xs">
                  <div>
                    <p className="font-serif text-base font-bold text-kisahomi-forest">{fh.full_name}</p>
                    <p className="text-kisahomi-muted">
                      {fh.site_name} • {fh.role_title}
                      {fh.phone ? ` • ${fh.phone}` : ''}
                      {fh.email ? ` • ${fh.email}` : ''}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        fh.status === 'active' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {fh.status}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOwnerToggleFarmHand(fh.id, fh.status)}
                      className="rounded-lg bg-amber-100 px-3 py-1 font-bold text-amber-900"
                    >
                      {fh.status === 'active' ? 'Deactivate' : 'Reactivate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOwnerRemoveFarmHand(fh.id, fh.full_name)}
                      className="rounded-lg bg-red-50 px-3 py-1 font-bold text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Private Farm Reports & Documents Section */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
              My Farm Reports &amp; Documents
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Soil &amp; Brix test reports, farm development plans, and official KISAHOMI documents shared with your account.
            </p>
          </div>
          {isStaff && (
            <Link href="/ops/documents" className="text-xs font-bold text-kisahomi-leaf hover:underline">
              Manage All Farmer Documents &rarr;
            </Link>
          )}
        </div>
        {farmerDocs.length === 0 ? (
          <div className="kisahomi-card mt-4 p-5 text-xs text-kisahomi-muted">
            No private documents have been linked to your email yet. Completed Soil &amp; Brix tests and farm development reports will automatically appear here.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {farmerDocs.map((doc) => (
              <div key={doc.id} className="kisahomi-card flex flex-col justify-between gap-3 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono text-[10px] font-bold text-kisahomi-forest">
                      {doc.farmer_code}
                    </span>
                    {doc.auto_shared && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Auto-Shared
                      </span>
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 font-serif text-base font-bold text-kisahomi-forest">
                    <FileText className="h-4 w-4 text-kisahomi-leaf" /> {doc.title}
                  </p>
                  {doc.notes && <p className="mt-1 text-xs text-kisahomi-muted">{doc.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveDoc({ title: doc.title, file_url: doc.file_url })}
                    className="inline-flex w-fit items-center gap-1.5 rounded-full bg-kisahomi-forest px-4 py-2 text-xs font-bold text-white hover:bg-kisahomi-forest-light"
                  >
                    <Eye className="h-3.5 w-3.5" /> Open Report
                  </button>
                  <a
                    href={doc.file_url}
                    download
                    className="inline-flex w-fit items-center gap-1.5 rounded-full border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-xs font-semibold text-kisahomi-forest hover:bg-kisahomi-cream"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Outgrower Payment Confirmation Section */}
      {payouts.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
            Outgrower Payment Confirmations
          </h2>
          <p className="mt-1 text-xs text-kisahomi-muted">
            After receiving your M-Pesa or Bank payout for delivered produce, enter the exact
            transaction code you received and click <strong>Confirm &amp; Close</strong>.
          </p>
          {payoutMsg && (
            <div className="mt-3 rounded-xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-3 text-xs font-semibold text-kisahomi-forest">
              {payoutMsg}
            </div>
          )}
          {payoutErr && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {payoutErr}
            </div>
          )}
          <div className="mt-4 space-y-3">
            {payouts.map((p) => (
              <div key={p.id} className="kisahomi-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-kisahomi-leaf">{p.payout_ref}</p>
                    <p className="font-serif text-lg font-bold text-kisahomi-forest">
                      KES {Number(p.amount_kes).toLocaleString()} ({p.payment_method})
                    </p>
                    <p className="text-xs text-kisahomi-muted">
                      {p.crop_or_product} &bull; {p.accepted_weight_kg} kg accepted
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                      p.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                {p.status === 'open' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-kisahomi-forest/10 pt-3">
                    <input
                      type="text"
                      placeholder="Enter M-Pesa / Bank Tx Code received"
                      value={txInputs[p.id] || ''}
                      onChange={(e) =>
                        setTxInputs((prev) => ({ ...prev, [p.id]: e.target.value.toUpperCase() }))
                      }
                      className="flex-1 rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirmPayout(p.id)}
                      className="kisahomi-btn-primary"
                    >
                      Confirm Receipt &amp; Close
                    </button>
                  </div>
                )}
                {p.status === 'completed' && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    Confirmed &amp; Closed (Code: {p.farmer_confirmed_tx_code})
                  </p>
                )}
                {p.status === 'cancelled' && p.cancel_reason && (
                  <p className="mt-2 text-xs font-semibold text-red-700">
                    Cancelled: {p.cancel_reason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Farm Readiness Stage & Day-1 Expenditure Tracker */}
      <FarmerJourneyExpenseSection />

      {/* Order History */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
            Order History &amp; Live Status
          </h2>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="kisahomi-btn-secondary px-3 py-1.5 text-xs print:hidden"
            >
              <Printer className="h-3.5 w-3.5" /> Print Summary
            </button>
          )}
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Total (KES)</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-kisahomi-muted">
                      You haven&apos;t placed an order while signed in yet.{' '}
                      <Link href="/shop" className="font-bold text-kisahomi-forest underline">
                        Visit the KISAHOMI Shop
                      </Link>
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-kisahomi-cream/40">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-kisahomi-forest">
                        {o.order_number}
                      </td>
                      <td className="px-4 py-3 text-xs text-kisahomi-muted">
                        {new Date(o.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 capitalize">{formatTierLabel(o.buyer_tier_snapshot)}</td>
                      <td className="px-4 py-3 text-xs uppercase text-kisahomi-muted">
                        {o.payment_method.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                        KES {Number(o.total_kes).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                          {o.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <DocumentViewerModal doc={activeDoc} onClose={() => setActiveDoc(null)} />

      <div className="mt-8">
        <FarmHandOversightPanel />
      </div>
    </div>
  );
}