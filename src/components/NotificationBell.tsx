'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Bell, Calendar, AlertTriangle, Megaphone, CheckCheck, X } from 'lucide-react';

interface AppNotification {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  link_href: string | null;
  created_at: string;
  is_read: boolean;
}

interface UpcomingReminder {
  id: string;
  title: string;
  event_date: string;
  event_location: string | null;
}

export default function NotificationBell({
  theme = 'light',
  noticeHref = '/account#notice-board',
}: {
  theme?: 'light' | 'dark';
  noticeHref?: string;
}) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reminders, setReminders] = useState<UpcomingReminder[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [marking, setMarking] = useState(false);
  const [canSeeNoticeBoard, setCanSeeNoticeBoard] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  async function loadNotifications() {
    try {
      const res = await fetch('/api/v1/notifications');
      if (!res.ok) return;
      const d = await res.json();
      setNotifications(d.notifications || []);
      setReminders(d.upcomingReminders || []);
      setUnreadCount(Number(d.unreadCount || 0));
      setCanSeeNoticeBoard(Boolean(d.canSeeNoticeBoard));
    } catch {
      // ignore network error
    }
  }

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 120_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  async function markAllRead() {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setMarking(true);
    try {
      await fetch('/api/v1/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_ids: unreadIds }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } finally {
      setMarking(false);
    }
  }

  const totalBadge = unreadCount + reminders.length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        aria-label="Open notifications and calendar reminders"
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          theme === 'dark'
            ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            : 'border-kisahomi-forest/20 bg-white text-kisahomi-forest hover:bg-kisahomi-sand/60'
        }`}
      >
        <Bell className="h-4.5 w-4.5" />
        {totalBadge > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow-sm">
            {totalBadge > 9 ? '9+' : totalBadge}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 z-50 max-h-[80vh] overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white text-kisahomi-ink shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-kisahomi-forest/10 bg-kisahomi-forest px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-kisahomi-gold" />
              <span className="text-sm font-bold">Notifications &amp; Reminders</span>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={marking}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-[11px] font-semibold text-kisahomi-gold hover:bg-white/25"
                >
                  <CheckCheck className="h-3 w-3" />
                  Mark read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-kisahomi-forest/10">
            {reminders.length > 0 && (
              <div className="bg-amber-50/70 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                  <Calendar className="h-3.5 w-3.5 text-amber-700" />
                  Upcoming 7-Day Calendar Reminders
                </p>
                <div className="space-y-1.5">
                  {reminders.map((r) => (
                    <Link
                      key={r.id}
                      href={noticeHref}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl border border-amber-200 bg-white p-2.5 text-xs hover:border-amber-400"
                    >
                      <p className="font-bold text-kisahomi-forest">{r.title}</p>
                      <p className="mt-0.5 text-[11px] text-kisahomi-muted">
                        {new Date(r.event_date).toLocaleString('en-KE', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                        {r.event_location ? ` • ${r.event_location}` : ''}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-kisahomi-muted">
                No notifications yet. Notice board posts, training reminders, and inbox alerts will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.link_href || noticeHref}
                  onClick={() => setOpen(false)}
                  className={`flex items-start gap-2.5 px-4 py-3 text-xs transition hover:bg-kisahomi-sand/40 ${
                    n.is_read ? 'bg-white' : 'bg-emerald-50/60'
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {n.notification_type === 'farm_issue' ? (
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                    ) : n.notification_type === 'calendar_reminder' ? (
                      <Calendar className="h-4 w-4 text-amber-700" />
                    ) : (
                      <Megaphone className="h-4 w-4 text-kisahomi-leaf" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-bold text-kisahomi-forest">{n.title}</p>
                      {!n.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-kisahomi-muted">{n.message}</p>
                    <p className="mt-1 text-[10px] text-kisahomi-muted/80">
                      {new Date(n.created_at).toLocaleString('en-KE', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>

          {canSeeNoticeBoard && (
            <div className="border-t border-kisahomi-forest/10 bg-kisahomi-cream/70 px-4 py-2.5 text-center">
              <Link
                href={noticeHref}
                onClick={() => setOpen(false)}
                className="text-xs font-bold text-kisahomi-forest hover:text-kisahomi-leaf hover:underline"
              >
                View Common Notice Board &amp; Calendar &rarr;
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
