'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Megaphone,
  Calendar,
  MapPin,
  Pin,
  Plus,
  Trash2,
  Download,
  BellRing,
  X,
} from 'lucide-react';

interface NoticePost {
  id: string;
  title: string;
  body: string;
  category: string;
  audience: string;
  is_pinned: boolean;
  event_date: string | null;
  event_location: string | null;
  reminder_enabled: boolean;
  posted_by_name: string | null;
  posted_by_email: string;
  created_at: string;
}

function downloadIcsEvent(post: NoticePost) {
  if (!post.event_date) return;
  const start = new Date(post.event_date);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const safe = (s: string) => s.replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KISAHOMI//Internal Calendar//EN',
    'BEGIN:VEVENT',
    `UID:kisahomi-${post.id}@kisahomi.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${safe(post.title)}`,
    `DESCRIPTION:${safe(post.body)}`,
    post.event_location ? `LOCATION:${safe(post.event_location)}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT24H',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${safe(post.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kisahomi-${post.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function NoticeBoardCalendar({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [posts, setPosts] = useState<NoticePost[]>([]);
  const [canPost, setCanPost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('training');
  const [audience, setAudience] = useState('all');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(true);

  async function loadNotices() {
    try {
      const res = await fetch('/api/v1/notices');
      if (res.status === 401 || res.status === 403) {
        setAuthorized(false);
        if (!compact) {
          router.replace('/login?next=/ops/notices');
        }
        return;
      }
      if (!res.ok) return;
      const d = await res.json();
      setAuthorized(d.canSeeNoticeBoard !== false);
      setPosts(d.posts || []);
      setCanPost(Boolean(d.canPost));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotices();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          body,
          category,
          audience,
          is_pinned: isPinned,
          event_date: eventDate || null,
          event_location: eventLocation || null,
          reminder_enabled: reminderEnabled,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || 'Could not publish notice.');
        return;
      }
      setTitle('');
      setBody('');
      setEventDate('');
      setEventLocation('');
      setIsPinned(false);
      setShowForm(false);
      setFeedback('Notice published and in-app notification sent to matching users.');
      await loadNotices();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this notice from the board?')) return;
    const res = await fetch(`/api/v1/notices?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  const upcomingEvents = posts
    .filter((p) => p.event_date && new Date(p.event_date).getTime() >= Date.now() - 24 * 60 * 60 * 1000)
    .sort((a, b) => new Date(a.event_date!).getTime() - new Date(b.event_date!).getTime());

  if (!loading && !authorized) return null;

  return (
    <section id="notice-board" className={compact ? 'mt-8' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            <Megaphone className="h-3.5 w-3.5" />
            KISAHOMI Common Notice Board &amp; Internal Calendar
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
            Notices, Trainings &amp; Upcoming Schedule
          </h2>
          <p className="mt-0.5 text-xs text-kisahomi-muted">
            Private announcements, field trainings, aggregation schedules, and calendar reminders for KISAHOMI member farmers and staff only.
          </p>
        </div>

        {canPost && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="kisahomi-btn-primary text-xs"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Close Form' : 'Post Notice / Training Event'}
          </button>
        )}
      </div>

      {feedback && (
        <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900">
          {error}
        </div>
      )}

      {canPost && showForm && (
        <form onSubmit={handlePublish} className="kisahomi-card mt-4 space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Syntropic Agroforestry & Nursery Training — WPF"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="training">Training / Field Day</option>
                  <option value="aggregation">Aggregation / Dispatch</option>
                  <option value="market_alert">Market Alert</option>
                  <option value="general">General Notice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Member Farmers &amp; Staff</option>
                  <option value="outgrowers">Member Farmers (Outgrowers) &amp; Staff</option>
                  <option value="staff">Staff &amp; Farm Managers Only</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-kisahomi-forest">Notice Details *</label>
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full announcement, agenda, or instructions..."
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">
                Calendar Event Date &amp; Time (Optional — adds to Internal Calendar)
              </label>
              <input
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">
                Event Location (Optional)
              </label>
              <input
                type="text"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                placeholder="e.g., WPF Centre, Mutumbu / KISAHOMI HQ Siaya"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-xs text-kisahomi-forest">
              <label className="inline-flex items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                Pin to top of Notice Board
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                />
                Enable 7-day in-app reminder
              </label>
            </div>
            <button type="submit" disabled={saving} className="kisahomi-btn-primary text-xs">
              {saving ? 'Publishing...' : 'Publish Notice & Notify Users'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="kisahomi-card mt-4 p-6 text-center text-xs text-kisahomi-muted">
          Loading Notice Board &amp; Calendar...
        </div>
      ) : (
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          {/* Notice Board Feed (2 cols) */}
          <div className="space-y-3 lg:col-span-2">
            {posts.length === 0 ? (
              <div className="kisahomi-card p-6 text-xs text-kisahomi-muted">
                No notices have been posted yet. Official trainings, aggregation schedules, and KISAHOMI announcements will appear here.
              </div>
            ) : (
              posts.map((post) => (
                <article
                  key={post.id}
                  className={`kisahomi-card p-5 ${
                    post.is_pinned ? 'border-kisahomi-gold/70 bg-amber-50/30' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {post.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-kisahomi-gold px-2 py-0.5 text-[10px] font-bold uppercase text-kisahomi-ink">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                      <span className="rounded-full bg-kisahomi-forest/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kisahomi-forest">
                        {post.category}
                      </span>
                      <span className="rounded-full bg-kisahomi-sand px-2 py-0.5 text-[10px] font-semibold capitalize text-kisahomi-muted">
                        Audience: {post.audience}
                      </span>
                    </div>
                    {canPost && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        aria-label="Delete notice"
                        className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="mt-2 font-serif text-lg font-bold text-kisahomi-forest">
                    {post.title}
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-sm text-kisahomi-ink/90">
                    {post.body}
                  </p>

                  {post.event_date && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/70 px-3 py-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-kisahomi-forest">
                        <span className="inline-flex items-center gap-1 font-bold">
                          <Calendar className="h-3.5 w-3.5 text-kisahomi-leaf" />
                          {new Date(post.event_date).toLocaleString('en-KE', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                        {post.event_location && (
                          <span className="inline-flex items-center gap-1 text-kisahomi-muted">
                            <MapPin className="h-3.5 w-3.5" />
                            {post.event_location}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadIcsEvent(post)}
                        className="inline-flex items-center gap-1 rounded-lg bg-kisahomi-forest px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-kisahomi-leaf"
                      >
                        <Download className="h-3 w-3" /> Add to Calendar (.ics)
                      </button>
                    </div>
                  )}

                  <p className="mt-3 text-[11px] text-kisahomi-muted">
                    Posted by {post.posted_by_name || post.posted_by_email} •{' '}
                    {new Date(post.created_at).toLocaleString('en-KE', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </article>
              ))
            )}
          </div>

          {/* Internal Calendar Sidebar (1 col) */}
          <aside className="kisahomi-card h-fit p-5">
            <div className="flex items-center gap-2 border-b border-kisahomi-forest/10 pb-3">
              <Calendar className="h-4.5 w-4.5 text-kisahomi-leaf" />
              <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
                Internal Calendar
              </h3>
            </div>
            <p className="mt-2 text-xs text-kisahomi-muted">
              Upcoming trainings, field days, and scheduled KISAHOMI events with automatic 7-day bell reminders.
            </p>

            {upcomingEvents.length === 0 ? (
              <p className="mt-4 rounded-xl bg-kisahomi-cream/70 p-4 text-xs text-kisahomi-muted">
                No upcoming calendar events scheduled yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-kisahomi-leaf">
                        {new Date(ev.event_date!).toLocaleDateString('en-KE', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      {ev.reminder_enabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          <BellRing className="h-2.5 w-2.5" /> Reminder On
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-bold text-kisahomi-forest">{ev.title}</p>
                    <p className="mt-0.5 text-[11px] text-kisahomi-muted">
                      {new Date(ev.event_date!).toLocaleTimeString('en-KE', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {ev.event_location ? ` • ${ev.event_location}` : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadIcsEvent(ev)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-kisahomi-forest hover:text-kisahomi-leaf hover:underline"
                    >
                      <Download className="h-3 w-3" /> Save to Phone / Apple Calendar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
