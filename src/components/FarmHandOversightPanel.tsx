'use client';

import { useEffect, useState } from 'react';
import {
  Camera,
  Send,
  ShieldBan,
  ShieldCheck,
  RefreshCw,
  MessageSquare,
  Clock,
  MapPin,
  Wrench,
  CheckSquare,
  Plus,
} from 'lucide-react';

interface ManagedFarmHand {
  id: string;
  site_code: string;
  site_name: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role_title: string | null;
  status: string;
  owner_email: string | null;
}

interface FarmHandActivityRow {
  id: string;
  farm_hand_id: string;
  farm_hand_name: string;
  site_code: string;
  site_name: string;
  activity_date: string;
  activity_type: string;
  title: string;
  notes: string | null;
  weather_note: string | null;
  photo_data_url: string | null;
  photo_size_kb: number | null;
  created_at: string;
}

interface ManagedShiftRow {
  id: string;
  farm_hand_name: string;
  site_name: string;
  shift_date: string;
  check_in_at: string;
  check_in_lat: number | null;
  check_in_lng: number | null;
  check_out_at: string | null;
  check_out_lat: number | null;
  check_out_lng: number | null;
}

interface ManagedSupplyRow {
  id: string;
  farm_hand_name: string;
  site_name: string;
  item_name: string;
  quantity_needed: string | null;
  urgency: 'normal' | 'urgent';
  notes: string | null;
  status: 'pending' | 'approved' | 'fulfilled' | 'declined';
  created_at: string;
}

interface ManagedTaskRow {
  id: string;
  farm_hand_id: string;
  site_name: string;
  task_title: string;
  scheduled_time: string | null;
  due_date: string;
  is_completed: boolean;
  completed_at: string | null;
}

export default function FarmHandOversightPanel({ siteCode }: { siteCode?: string }) {
  const [loading, setLoading] = useState(true);
  const [farmHands, setFarmHands] = useState<ManagedFarmHand[]>([]);
  const [activities, setActivities] = useState<FarmHandActivityRow[]>([]);
  const [shifts, setShifts] = useState<ManagedShiftRow[]>([]);
  const [supplyRequests, setSupplyRequests] = useState<ManagedSupplyRow[]>([]);
  const [tasks, setTasks] = useState<ManagedTaskRow[]>([]);
  const [selectedHandId, setSelectedHandId] = useState<string>('');

  // Notification form
  const [subject, setSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [sending, setSending] = useState(false);

  // Assign crop care task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTime, setTaskTime] = useState('07:00 AM');
  const [addingTask, setAddingTask] = useState(false);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const qs = siteCode
        ? `/api/v1/farm-hand/portal?mode=manage&site_code=${encodeURIComponent(siteCode)}`
        : '/api/v1/farm-hand/portal?mode=manage';
      const res = await fetch(qs, { cache: 'no-store' });
      if (!res.ok) return;
      const d = await res.json();
      setFarmHands(d.farmHands || []);
      setActivities(d.activities || []);
      setShifts(d.shifts || []);
      setSupplyRequests(d.supplyRequests || []);
      setTasks(d.tasks || []);
      if (!selectedHandId && d.farmHands?.length > 0) {
        setSelectedHandId(d.farmHands[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteCode]);

  async function toggleSuspend(hand: ManagedFarmHand) {
    const nextStatus = hand.status === 'active' ? 'deactivated' : 'active';
    const res = await fetch('/api/v1/ops/farm-hands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: hand.id, status: nextStatus }),
    });
    if (res.ok) {
      setFarmHands((prev) =>
        prev.map((h) => (h.id === hand.id ? { ...h, status: nextStatus } : h))
      );
      setStatusMsg(
        nextStatus === 'deactivated'
          ? `${hand.full_name} has been suspended and blocked from logging in.`
          : `${hand.full_name} has been reactivated.`
      );
    }
  }

  async function handleSendNotification(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedHandId || !subject.trim() || !msgBody.trim()) return;
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/v1/farm-hand/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_message',
          farm_hand_id: selectedHandId,
          subject: subject.trim(),
          body: msgBody.trim(),
          priority,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send notification.');
      setSubject('');
      setMsgBody('');
      setPriority('normal');
      setStatusMsg('Notification sent directly to the farm hand’s portal.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error sending message.');
    } finally {
      setSending(false);
    }
  }

  async function handleAssignTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedHandId || !taskTitle.trim()) return;
    setAddingTask(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/v1/farm-hand/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_task',
          farm_hand_id: selectedHandId,
          task_title: taskTitle.trim(),
          scheduled_time: taskTime.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not assign task.');
      setTasks((prev) => [data.task, ...prev]);
      setTaskTitle('');
      setStatusMsg('Crop care task added to the farm hand’s checklist.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error assigning task.');
    } finally {
      setAddingTask(false);
    }
  }

  async function updateSupplyStatus(requestId: string, status: 'approved' | 'fulfilled' | 'declined') {
    const res = await fetch('/api/v1/farm-hand/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_supply_status', request_id: requestId, status }),
    });
    if (res.ok) {
      setSupplyRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );
      setStatusMsg(`Supply request marked as ${status}.`);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-5 text-xs text-kisahomi-muted">
        Loading farm hand oversight, attendance &amp; daily photos...
      </div>
    );
  }

  if (farmHands.length === 0 && activities.length === 0) return null;

  return (
    <section className="space-y-6 rounded-3xl border border-kisahomi-forest/15 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
            <Camera className="h-4 w-4" /> Farm Hand Oversight &amp; Daily Progress
          </p>
          <h2 className="mt-0.5 font-serif text-xl font-bold text-kisahomi-forest">
            Attendance, Checklist, Supply Requests &amp; Field Photos
          </h2>
          <p className="text-xs text-kisahomi-muted">
            Visible only to the assigned farm owner and KISAHOMI management.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-kisahomi-forest/20 px-3 py-1.5 text-xs font-semibold text-kisahomi-forest hover:bg-kisahomi-cream"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-3.5 py-2.5 text-xs font-semibold text-kisahomi-forest">
          {statusMsg}
        </div>
      )}

      {/* 1. Farm Hand Roster with Quick Suspend / Reactivate */}
      {farmHands.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {farmHands.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream/50 p-3.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-kisahomi-forest">{h.full_name}</p>
                <p className="truncate text-xs text-kisahomi-muted">
                  {h.site_name} &bull; {h.role_title || 'Farm Hand'}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    h.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {h.status === 'active' ? 'Active' : 'Suspended'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleSuspend(h)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  h.status === 'active'
                    ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                    : 'bg-kisahomi-forest text-white hover:bg-kisahomi-leaf'
                }`}
              >
                {h.status === 'active' ? (
                  <>
                    <ShieldBan className="h-3.5 w-3.5" /> Suspend
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" /> Reactivate
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 2. Owner Actions: Assign Daily Crop Care Task & Send Notification */}
      {farmHands.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Assign Crop Care Checklist Task */}
          <form
            onSubmit={handleAssignTask}
            className="space-y-2.5 rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream/40 p-4"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-kisahomi-forest">
              <CheckSquare className="h-3.5 w-3.5 text-kisahomi-leaf" /> Assign Daily Crop Care Task
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={selectedHandId}
                onChange={(e) => setSelectedHandId(e.target.value)}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
              >
                {farmHands.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.full_name} ({h.site_name})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Time (e.g., 07:00 AM)"
                value={taskTime}
                onChange={(e) => setTaskTime(e.target.value)}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              required
              placeholder="e.g., Water moringa & hibiscus nursery beds"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={addingTask}
              className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-xs font-bold text-white hover:bg-kisahomi-leaf disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> {addingTask ? 'Adding...' : 'Add to Checklist'}
            </button>

            {tasks.length > 0 && (
              <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pt-1">
                {tasks.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px]"
                  >
                    <span className={t.is_completed ? 'text-kisahomi-muted line-through' : 'font-medium text-kisahomi-forest'}>
                      {t.scheduled_time ? `[${t.scheduled_time}] ` : ''}
                      {t.task_title}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                        t.is_completed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.is_completed ? 'Done' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Send Direct Notification / Instruction */}
          <form
            onSubmit={handleSendNotification}
            className="space-y-2.5 rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-sand/35 p-4"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-kisahomi-forest">
              <MessageSquare className="h-3.5 w-3.5 text-kisahomi-leaf" /> Send Notification to Farm Hand
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Subject..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'normal' | 'urgent')}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                <option value="normal">Normal Priority</option>
                <option value="urgent">Urgent Alert</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              placeholder="Write instructions or feedback for the farm hand..."
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-xs font-bold text-white hover:bg-kisahomi-leaf disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> {sending ? 'Sending...' : 'Send Notification'}
            </button>
          </form>
        </div>
      )}

      {/* 3. Shift Attendance & Input/Tool Requests */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Daily Shift Attendance */}
        <div className="rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream/30 p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
            <Clock className="h-3.5 w-3.5 text-kisahomi-leaf" /> Shift Attendance ({shifts.length})
          </h3>
          {shifts.length === 0 ? (
            <p className="mt-2 text-xs text-kisahomi-muted">No shift check-ins recorded yet.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {shifts.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-kisahomi-forest">
                      {s.farm_hand_name} <span className="font-normal text-kisahomi-muted">({s.site_name})</span>
                    </p>
                    <p className="text-[11px] text-kisahomi-muted">
                      {s.shift_date}: In{' '}
                      {new Date(s.check_in_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {s.check_out_at
                        ? ` • Out ${new Date(s.check_out_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : ' • On Shift'}
                    </p>
                  </div>
                  {s.check_in_lat && s.check_in_lng && (
                    <a
                      href={`https://maps.google.com/?q=${s.check_in_lat},${s.check_in_lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-kisahomi-leaf/15 px-2.5 py-0.5 text-[10px] font-bold text-kisahomi-forest hover:bg-kisahomi-leaf/25"
                    >
                      <MapPin className="h-3 w-3" /> GPS Pin
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input / Tool Supply Requests */}
        <div className="rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream/30 p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
            <Wrench className="h-3.5 w-3.5 text-kisahomi-leaf" /> Input &amp; Tool Requests ({supplyRequests.length})
          </h3>
          {supplyRequests.length === 0 ? (
            <p className="mt-2 text-xs text-kisahomi-muted">No supply or tool requests yet.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {supplyRequests.slice(0, 8).map((r) => (
                <div key={r.id} className="rounded-xl bg-white p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-kisahomi-forest">
                        {r.urgency === 'urgent' && (
                          <span className="mr-1 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                            Urgent
                          </span>
                        )}
                        {r.item_name}
                        {r.quantity_needed ? ` (${r.quantity_needed})` : ''}
                      </p>
                      <p className="text-[11px] text-kisahomi-muted">
                        {r.farm_hand_name} &bull; {r.site_name}
                      </p>
                      {r.notes && <p className="mt-0.5 text-[11px] text-kisahomi-ink">{r.notes}</p>}
                    </div>
                    <span className="rounded-full bg-kisahomi-sand px-2 py-0.5 text-[10px] font-bold uppercase text-kisahomi-forest">
                      {r.status}
                    </span>
                  </div>
                  {r.status === 'pending' && (
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateSupplyStatus(r.id, 'approved')}
                        className="rounded-lg bg-kisahomi-forest px-2.5 py-1 text-[10px] font-bold text-white hover:bg-kisahomi-leaf"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSupplyStatus(r.id, 'fulfilled')}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-700"
                      >
                        Mark Fulfilled
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSupplyStatus(r.id, 'declined')}
                        className="rounded-lg border border-red-200 px-2.5 py-1 text-[10px] font-bold text-red-700 hover:bg-red-50"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Daily Progress Photos & Activity Feed */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
          Recent Farm Hand Updates &amp; Photos ({activities.length})
        </h3>
        {activities.length === 0 ? (
          <p className="mt-2 text-xs text-kisahomi-muted">
            No daily farm hand updates or photos logged yet.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activities.map((a) => (
              <article
                key={a.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-kisahomi-cream/35"
              >
                {a.photo_data_url && (
                  <img
                    src={a.photo_data_url}
                    alt={a.title}
                    loading="lazy"
                    decoding="async"
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-kisahomi-muted">
                    <span className="font-bold uppercase text-kisahomi-leaf">
                      {a.farm_hand_name} &bull; {a.site_name}
                    </span>
                    <span>{a.activity_date}</span>
                  </div>
                  <h4 className="mt-1 font-serif text-sm font-bold text-kisahomi-forest">
                    {a.title}
                  </h4>
                  {a.notes && (
                    <p className="mt-1 line-clamp-3 text-xs text-kisahomi-ink">{a.notes}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
