'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { compressImageToWebP } from '@/lib/compress-image';
import { performFullSignOut } from '@/lib/signout';
import {
  Camera,
  CheckCircle2,
  Bell,
  ClipboardList,
  LogOut,
  ExternalLink,
  Sprout,
  AlertTriangle,
  Sun,
  Send,
  ShieldAlert,
  Clock,
  MapPin,
  Wrench,
  CheckSquare,
  Square,
} from 'lucide-react';

interface FarmHandProfile {
  id: string;
  full_name: string;
  role_title: string;
  site_code: string;
  site_name: string;
  owner_email: string | null;
  status: string;
}

interface FarmHandActivity {
  id: string;
  activity_date: string;
  activity_type: string;
  title: string;
  notes: string | null;
  weather_note: string | null;
  photo_data_url: string | null;
  photo_size_kb: number | null;
  created_at: string;
}

interface FarmHandMessage {
  id: string;
  sender_name: string;
  sender_role: string;
  subject: string;
  body: string;
  priority: 'normal' | 'urgent';
  is_read: boolean;
  created_at: string;
}

interface FarmHandShift {
  id: string;
  shift_date: string;
  check_in_at: string;
  check_in_lat: number | null;
  check_in_lng: number | null;
  check_out_at: string | null;
  check_out_lat: number | null;
  check_out_lng: number | null;
}

interface SupplyRequest {
  id: string;
  item_name: string;
  quantity_needed: string | null;
  urgency: 'normal' | 'urgent';
  notes: string | null;
  status: 'pending' | 'approved' | 'fulfilled' | 'declined';
  created_at: string;
}

interface CropCareTask {
  id: string;
  assigned_by_name: string;
  task_title: string;
  scheduled_time: string | null;
  due_date: string;
  is_completed: boolean;
  completed_at: string | null;
}

const ACTIVITY_TYPES = [
  { value: 'daily_photo_update', label: 'Daily Farm Photo' },
  { value: 'watering_irrigation', label: 'Watering & Irrigation' },
  { value: 'weeding_mulching', label: 'Weeding & Mulching' },
  { value: 'planting_transplanting', label: 'Planting / Nursery' },
  { value: 'fertilizer_compost', label: 'Compost / Organic Inputs' },
  { value: 'pest_disease_check', label: 'Pest / Disease Check' },
  { value: 'harvesting', label: 'Harvesting' },
  { value: 'issue_alert', label: 'Urgent Farm Issue' },
];

const QUICK_SUPPLIES = [
  'Neem Biopesticide Spray',
  'Vermicompost Bags',
  'Nursery Potting Bags',
  'Foliar Spray',
  'Watering Can / Hose',
  'Jembe / Secateurs',
];

const WEATHER_OPTIONS = ['Sunny', 'Partly Cloudy', 'Light Rain', 'Heavy Rain', 'Windy / Dry'];

function getOptionalGps(): Promise<{ lat: number | null; lng: number | null }> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ lat: null, lng: null });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: null, lng: null }),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  });
}

export default function FarmHandPortalPage() {
  const [loading, setLoading] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<FarmHandProfile | null>(null);
  const [activities, setActivities] = useState<FarmHandActivity[]>([]);
  const [messages, setMessages] = useState<FarmHandMessage[]>([]);
  const [shifts, setShifts] = useState<FarmHandShift[]>([]);
  const [supplyRequests, setSupplyRequests] = useState<SupplyRequest[]>([]);
  const [tasks, setTasks] = useState<CropCareTask[]>([]);
  const [activeTab, setActiveTab] = useState<'log' | 'tasks' | 'supplies' | 'history' | 'messages'>('log');

  // Shift check-in/out state
  const [includeGps, setIncludeGps] = useState(true);
  const [shiftBusy, setShiftBusy] = useState(false);

  // Activity form state
  const [activityType, setActivityType] = useState('daily_photo_update');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [weatherNote, setWeatherNote] = useState('Sunny');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Supply request form state
  const [supplyItem, setSupplyItem] = useState('');
  const [supplyQty, setSupplyQty] = useState('');
  const [supplyUrgency, setSupplyUrgency] = useState<'normal' | 'urgent'>('normal');
  const [supplyNotes, setSupplyNotes] = useState('');
  const [submittingSupply, setSubmittingSupply] = useState(false);
  const [supplyFeedback, setSupplyFeedback] = useState<string | null>(null);

  async function loadPortal() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/farm-hand/portal', { cache: 'no-store' });
      const data = await res.json();
      if (res.status === 403 && data.suspended) {
        setSuspended(true);
        setError(data.error);
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Unable to load farm hand portal.');
        return;
      }
      setProfile(data.profile);
      setActivities(data.activities || []);
      setMessages(data.messages || []);
      setShifts(data.shifts || []);
      setSupplyRequests(data.supplyRequests || []);
      setTasks(data.tasks || []);
    } catch {
      setError('Network error loading your farm portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPortal();
  }, []);

  const todayIso = new Date().toISOString().slice(0, 10);
  const activeOpenShift = shifts.find((s) => s.shift_date === todayIso && !s.check_out_at);
  const todayCompletedShift = shifts.find((s) => s.shift_date === todayIso && Boolean(s.check_out_at));

  async function handleShiftAction() {
    setShiftBusy(true);
    try {
      const coords = includeGps ? await getOptionalGps() : { lat: null, lng: null };
      const payload = activeOpenShift
        ? { action: 'check_out', shift_id: activeOpenShift.id, lat: coords.lat, lng: coords.lng }
        : { action: 'check_in', lat: coords.lat, lng: coords.lng };

      const res = await fetch('/api/v1/farm-hand/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.shift) {
        setShifts((prev) => {
          const exists = prev.some((s) => s.id === data.shift.id);
          return exists
            ? prev.map((s) => (s.id === data.shift.id ? data.shift : s))
            : [data.shift, ...prev];
        });
      }
    } finally {
      setShiftBusy(false);
    }
  }

  async function handleToggleTask(task: CropCareTask) {
    const nextVal = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, is_completed: nextVal, completed_at: nextVal ? new Date().toISOString() : null }
          : t
      )
    );
    await fetch('/api/v1/farm-hand/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_task', task_id: task.id, is_completed: nextVal }),
    }).catch(() => {});
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setFeedback(null);
    try {
      const { dataUrl, sizeKb } = await compressImageToWebP(file, 960, 0.68);
      setPhotoDataUrl(dataUrl);
      setPhotoSizeKb(sizeKb);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmitUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/farm-hand/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'log_activity',
          activity_type: activityType,
          title: title.trim(),
          notes: notes.trim(),
          weather_note: weatherNote,
          photo_data_url: photoDataUrl,
          photo_size_kb: photoSizeKb,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send update.');

      setActivities((prev) => [data.activity, ...prev]);
      setTitle('');
      setNotes('');
      setPhotoDataUrl(null);
      setPhotoSizeKb(null);
      setFeedback('Daily farm update sent to your farm owner and KISAHOMI admins.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not submit update.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitSupply(e: React.FormEvent) {
    e.preventDefault();
    if (!supplyItem.trim()) return;
    setSubmittingSupply(true);
    setSupplyFeedback(null);
    try {
      const res = await fetch('/api/v1/farm-hand/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_supply',
          item_name: supplyItem.trim(),
          quantity_needed: supplyQty.trim(),
          urgency: supplyUrgency,
          notes: supplyNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send supply request.');

      setSupplyRequests((prev) => [data.supplyRequest, ...prev]);
      setSupplyItem('');
      setSupplyQty('');
      setSupplyUrgency('normal');
      setSupplyNotes('');
      setSupplyFeedback('Supply / tool request sent to your farm owner.');
    } catch (err) {
      setSupplyFeedback(err instanceof Error ? err.message : 'Could not submit request.');
    } finally {
      setSubmittingSupply(false);
    }
  }

  async function markMessageRead(messageId: string) {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, is_read: true } : m))
    );
    await fetch('/api/v1/farm-hand/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_read', message_id: messageId }),
    }).catch(() => {});
  }

  const unreadCount = messages.filter((m) => !m.is_read).length;
  const openTasksCount = tasks.filter((t) => !t.is_completed).length;

  return (
    <div className="min-h-screen bg-kisahomi-cream pb-16">
      {/* Clean Isolated Top Bar — ZERO internal /ops links or company data */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-kisahomi-forest px-4 py-3 text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1.5">
              <img
                src="/brand/kisahomi-logo.webp?v=19"
                alt="KISAHOMI"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-serif text-sm font-bold text-white">
                {profile ? profile.site_name : 'Farm Hand Portal'}
              </p>
              <p className="truncate text-[11px] text-kisahomi-gold">
                {profile ? `${profile.full_name} • ${profile.role_title}` : 'Daily Farm Updates'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-kisahomi-gold/40 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-kisahomi-gold hover:bg-white/20"
            >
              <ExternalLink className="h-3 w-3" /> Public Site
            </Link>
            <button
              type="button"
              onClick={() => performFullSignOut('/login?signed_out=1')}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
            >
              <LogOut className="h-3 w-3" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-5">
        {loading ? (
          <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-8 text-center text-sm text-kisahomi-muted">
            Loading your farm updates portal...
          </div>
        ) : suspended ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
            <h1 className="mt-3 font-serif text-xl font-bold text-red-900">Account Suspended</h1>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => performFullSignOut('/login')}
              className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-800"
            >
              Sign Out
            </button>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" />
            <p className="mt-2 text-sm font-semibold text-amber-900">{error}</p>
          </div>
        ) : (
          <>
            {/* DAILY SHIFT CHECK-IN / CHECK-OUT CARD */}
            <section className="mb-4 rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                    <Clock className="h-3.5 w-3.5" /> Daily Shift Attendance
                  </p>
                  {activeOpenShift ? (
                    <p className="mt-0.5 text-xs font-semibold text-kisahomi-forest">
                      Checked in at{' '}
                      {new Date(activeOpenShift.check_in_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {activeOpenShift.check_in_lat ? ' • GPS pinned' : ''}
                    </p>
                  ) : todayCompletedShift ? (
                    <p className="mt-0.5 text-xs text-kisahomi-muted">
                      Last shift today:{' '}
                      {new Date(todayCompletedShift.check_in_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      &ndash;{' '}
                      {todayCompletedShift.check_out_at
                        ? new Date(todayCompletedShift.check_out_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-kisahomi-muted">
                      Tap Check In when you arrive at {profile?.site_name}.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-kisahomi-muted">
                    <input
                      type="checkbox"
                      checked={includeGps}
                      onChange={(e) => setIncludeGps(e.target.checked)}
                      className="accent-kisahomi-forest"
                    />
                    <MapPin className="h-3 w-3 text-kisahomi-leaf" /> GPS Pin
                  </label>
                  <button
                    type="button"
                    disabled={shiftBusy}
                    onClick={handleShiftAction}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${
                      activeOpenShift
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : 'bg-kisahomi-forest text-white hover:bg-kisahomi-leaf'
                    }`}
                  >
                    {shiftBusy
                      ? 'Saving...'
                      : activeOpenShift
                        ? 'Check Out (End Shift)'
                        : 'Check In (Start Shift)'}
                  </button>
                </div>
              </div>
            </section>

            {/* Navigation Tabs */}
            <div className="grid grid-cols-5 gap-1 rounded-2xl border border-kisahomi-forest/15 bg-white p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab('log')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                  activeTab === 'log'
                    ? 'bg-kisahomi-forest text-white'
                    : 'text-kisahomi-forest hover:bg-kisahomi-cream'
                }`}
              >
                <Camera className="h-3.5 w-3.5" /> Update
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tasks')}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                  activeTab === 'tasks'
                    ? 'bg-kisahomi-forest text-white'
                    : 'text-kisahomi-forest hover:bg-kisahomi-cream'
                }`}
              >
                <CheckSquare className="h-3.5 w-3.5" /> Checklist
                {openTasksCount > 0 && (
                  <span className="absolute right-1.5 top-1 rounded-full bg-kisahomi-gold px-1.5 text-[9px] font-bold text-kisahomi-ink">
                    {openTasksCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('supplies')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                  activeTab === 'supplies'
                    ? 'bg-kisahomi-forest text-white'
                    : 'text-kisahomi-forest hover:bg-kisahomi-cream'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" /> Supplies
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                  activeTab === 'history'
                    ? 'bg-kisahomi-forest text-white'
                    : 'text-kisahomi-forest hover:bg-kisahomi-cream'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" /> Logs
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('messages')}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                  activeTab === 'messages'
                    ? 'bg-kisahomi-forest text-white'
                    : 'text-kisahomi-forest hover:bg-kisahomi-cream'
                }`}
              >
                <Bell className="h-3.5 w-3.5" /> Alerts
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1 rounded-full bg-red-600 px-1.5 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* TAB 1: LOG DAILY ACTIVITY & PROGRESS PHOTO */}
            {activeTab === 'log' && (
              <form
                onSubmit={handleSubmitUpdate}
                className="mt-4 space-y-4 rounded-3xl border border-kisahomi-forest/15 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                  <Sprout className="h-4 w-4" /> Daily Progress &amp; Activity Report
                </div>

                {feedback && (
                  <div className="flex items-center gap-2 rounded-xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-3 text-xs font-semibold text-kisahomi-forest">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-kisahomi-leaf" />
                    {feedback}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">
                    Activity Type
                  </label>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ACTIVITY_TYPES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setActivityType(t.value)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          activityType === t.value
                            ? 'bg-kisahomi-forest text-white'
                            : 'bg-kisahomi-cream text-kisahomi-forest hover:bg-kisahomi-sand'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="fh-title" className="block text-xs font-bold text-kisahomi-forest">
                    Short Summary Title *
                  </label>
                  <input
                    id="fh-title"
                    type="text"
                    required
                    placeholder="e.g., Morning watering of hibiscus & moringa nursery beds"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">
                    Daily Farm Progress Photo (Auto-Compressed)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-kisahomi-forest/25 bg-kisahomi-cream/60 p-5 text-center transition hover:border-kisahomi-forest">
                    <Camera className="h-7 w-7 text-kisahomi-leaf" />
                    <span className="mt-1.5 text-xs font-bold text-kisahomi-forest">
                      {compressing
                        ? 'Optimizing photo for fast upload...'
                        : photoDataUrl
                          ? `Photo Ready (${photoSizeKb} KB) — Tap to replace`
                          : 'Tap to take or choose today’s farm photo'}
                    </span>
                    <span className="mt-0.5 text-[11px] text-kisahomi-muted">
                      Automatically resized to lightweight WebP (&lt; 120 KB)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {photoDataUrl && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-kisahomi-forest/15">
                      <img
                        src={photoDataUrl}
                        alt="Daily farm progress preview"
                        className="max-h-56 w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="fh-weather" className="flex items-center gap-1 text-xs font-bold text-kisahomi-forest">
                    <Sun className="h-3.5 w-3.5 text-kisahomi-gold" /> Today’s Weather
                  </label>
                  <select
                    id="fh-weather"
                    value={weatherNote}
                    onChange={(e) => setWeatherNote(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm sm:w-56"
                  >
                    {WEATHER_OPTIONS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fh-notes" className="block text-xs font-bold text-kisahomi-forest">
                    Field Notes / Observations (Optional)
                  </label>
                  <textarea
                    id="fh-notes"
                    rows={3}
                    placeholder="Share seedling progress, pests noticed, water levels, or observations..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2.5 text-sm outline-none focus:border-kisahomi-forest"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || compressing}
                  className="kisahomi-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-bold disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending Update...' : 'Send Farm Update to Owner & Admins'}
                </button>
              </form>
            )}

            {/* TAB 2: CROP CARE CHECKLIST (OWNER-ASSIGNED DAILY TASKS) */}
            {activeTab === 'tasks' && (
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-xs">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    <CheckSquare className="h-4 w-4" /> Crop Care Checklist
                  </p>
                  <p className="mt-0.5 text-xs text-kisahomi-muted">
                    Tap a task assigned by your farm owner or admin to tick it off as done.
                  </p>

                  {tasks.length === 0 ? (
                    <p className="py-6 text-center text-xs text-kisahomi-muted">
                      No daily tasks assigned yet.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                            task.is_completed
                              ? 'border-emerald-200 bg-emerald-50/60'
                              : 'border-kisahomi-forest/15 bg-kisahomi-cream/40 hover:border-kisahomi-forest'
                          }`}
                        >
                          {task.is_completed ? (
                            <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                          ) : (
                            <Square className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-forest/50" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold ${
                                task.is_completed
                                  ? 'text-kisahomi-muted line-through'
                                  : 'text-kisahomi-forest'
                              }`}
                            >
                              {task.task_title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-kisahomi-muted">
                              {task.scheduled_time ? `${task.scheduled_time} • ` : ''}
                              Due {task.due_date} &bull; Assigned by {task.assigned_by_name}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: INPUT / TOOL REQUEST FORM */}
            {activeTab === 'supplies' && (
              <div className="mt-4 space-y-4">
                <form
                  onSubmit={handleSubmitSupply}
                  className="space-y-3.5 rounded-3xl border border-kisahomi-forest/15 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    <Wrench className="h-4 w-4" /> Request Farm Inputs or Tools
                  </div>
                  <p className="text-xs text-kisahomi-muted">
                    Flag low supplies or broken tools straight to your farm owner.
                  </p>

                  {supplyFeedback && (
                    <div className="flex items-center gap-2 rounded-xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-3 text-xs font-semibold text-kisahomi-forest">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-kisahomi-leaf" />
                      {supplyFeedback}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SUPPLIES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setSupplyItem(q)}
                        className="rounded-full bg-kisahomi-cream px-2.5 py-1 text-[11px] font-semibold text-kisahomi-forest hover:bg-kisahomi-sand"
                      >
                        + {q}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Item needed (e.g., Neem spray, potting bags, hose pipe)"
                    value={supplyItem}
                    onChange={(e) => setSupplyItem(e.target.value)}
                    className="w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2.5 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Quantity (e.g., 2 litres, 500 bags)"
                      value={supplyQty}
                      onChange={(e) => setSupplyQty(e.target.value)}
                      className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                    />
                    <select
                      value={supplyUrgency}
                      onChange={(e) => setSupplyUrgency(e.target.value as 'normal' | 'urgent')}
                      className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                    >
                      <option value="normal">Normal Priority</option>
                      <option value="urgent">Urgent — Running Out</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Optional note (e.g., needed for the new moringa nursery bed)..."
                    value={supplyNotes}
                    onChange={(e) => setSupplyNotes(e.target.value)}
                    className="w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submittingSupply}
                    className="kisahomi-btn-primary w-full py-2.5 text-xs font-bold disabled:opacity-50"
                  >
                    {submittingSupply ? 'Sending Request...' : 'Send Request to Farm Owner'}
                  </button>
                </form>

                {supplyRequests.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
                      My Recent Requests
                    </p>
                    {supplyRequests.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-kisahomi-forest/15 bg-white p-3.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-kisahomi-forest">
                            {r.item_name}
                            {r.quantity_needed ? ` (${r.quantity_needed})` : ''}
                          </p>
                          {r.notes && <p className="text-xs text-kisahomi-muted">{r.notes}</p>}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            r.status === 'fulfilled'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'approved'
                                ? 'bg-blue-100 text-blue-800'
                                : r.status === 'declined'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: MY SUBMITTED UPDATES */}
            {activeTab === 'history' && (
              <div className="mt-4 space-y-3">
                {activities.length === 0 ? (
                  <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-8 text-center text-sm text-kisahomi-muted">
                    You have not logged any farm updates yet.
                  </div>
                ) : (
                  activities.map((a) => (
                    <article
                      key={a.id}
                      className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-kisahomi-muted">
                        <span className="rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 font-bold uppercase text-kisahomi-forest">
                          {a.activity_type.replaceAll('_', ' ')}
                        </span>
                        <span>
                          {a.activity_date} {a.weather_note ? `• ${a.weather_note}` : ''}
                        </span>
                      </div>
                      <h3 className="mt-2 font-serif text-base font-bold text-kisahomi-forest">
                        {a.title}
                      </h3>
                      {a.notes && (
                        <p className="mt-1 text-xs leading-relaxed text-kisahomi-ink">{a.notes}</p>
                      )}
                      {a.photo_data_url && (
                        <img
                          src={a.photo_data_url}
                          alt={a.title}
                          loading="lazy"
                          decoding="async"
                          className="mt-3 max-h-64 w-full rounded-xl object-cover"
                        />
                      )}
                    </article>
                  ))
                )}
              </div>
            )}

            {/* TAB 5: MESSAGES FROM FARM OWNER & ADMINS */}
            {activeTab === 'messages' && (
              <div className="mt-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-8 text-center text-sm text-kisahomi-muted">
                    No messages from your farm owner or KISAHOMI admins yet.
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-4 shadow-xs ${
                        m.is_read
                          ? 'border-kisahomi-forest/10 bg-white'
                          : 'border-kisahomi-gold bg-kisahomi-gold/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                          {m.sender_name} ({m.sender_role})
                        </span>
                        <span className="text-[11px] text-kisahomi-muted">
                          {new Date(m.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="mt-1 font-serif text-base font-bold text-kisahomi-forest">
                        {m.priority === 'urgent' && (
                          <span className="mr-1.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            Urgent
                          </span>
                        )}
                        {m.subject}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-kisahomi-ink">
                        {m.body}
                      </p>
                      {!m.is_read && (
                        <button
                          type="button"
                          onClick={() => markMessageRead(m.id)}
                          className="mt-3 rounded-lg bg-kisahomi-forest px-3 py-1.5 text-[11px] font-bold text-white hover:bg-kisahomi-leaf"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
