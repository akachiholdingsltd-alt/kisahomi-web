'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
  placement = 'header',
}: {
  theme?: 'light' | 'dark';
  noticeHref?: string;
  placement?: 'header' | 'sidebar';
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reminders, setReminders] = useState<UpcomingReminder[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [marking, setMarking] = useState(false);
  const [canSeeNoticeBoard, setCanSeeNoticeBoard] = useState(false);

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
    setMounted(true);
    loadNotifications();
    const timer = setInterval(loadNotifications, 120_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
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

  const panelPositionClasses =
    placement === 'sidebar'
      ? 'fixed inset-x-3 top-16 z-[100] md:left-[268px] md:right-auto md:top-4 md:w-[440px]'
      : 'fixed inset-x-3 top-16 z-[100] sm:left-auto sm:right-4 sm:top-16 sm:w-[420px]';

  const modalContent = open ? (
    <>
      <div
        className="fixed inset-0 z-[90] bg-black/25 backdrop-blur-[1px]"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Notifications and Reminders"
        className={`${panelPositionClasses} flex max-h-[84vh] flex-col overflow-hidden rounded-2xl border border-kisahomi-forest/20 bg-white text-kisahomi-ink shadow-2xl`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-kisahomi-forest/10 bg-kisahomi-forest px-4 py-3 text-white">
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
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-kisahomi-gold hover:bg-white/25"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="rounded-lg p-1 text-white/85 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-kisahomi-forest/10">
          {reminders.length > 0 && (
            <div className="bg-amber-50/70 p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                <Calendar className="h-3.5 w-3.5 text-amber-700" />
                Upcoming 7-Day Calendar Reminders
              </p>
              <div className="space-y-2">
                {reminders.map((r) => (
                  <Link
                    key={r.id}
                    href={noticeHref}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl border border-amber-200 bg-white p-3 text-xs hover:border-amber-400"
                  >
                    <p className="font-bold leading-snug text-kisahomi-forest">{r.title}</p>
                    <p className="mt-1 text-[11px] text-kisahomi-muted">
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
                className={`flex items-start gap-3 px-4 py-3.5 text-xs transition hover:bg-kisahomi-sand/40 ${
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
                  <div className="flex items-start justify-between gap-2">
                    <p className="break-words font-bold leading-snug text-kisahomi-forest">
                      {n.title}
                    </p>
                    {!n.is_read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-kisahomi-muted">
                    {n.message}
                  </p>
                  <p className="mt-1.5 text-[10px] text-kisahomi-muted/80">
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
          <div className="shrink-0 border-t border-kisahomi-forest/10 bg-kisahomi-cream/70 px-4 py-3 text-center">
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
    </>
  ) : null;

  return (
    <div className="relative">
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

      {mounted && modalContent ? createPortal(modalContent, document.body) : null}
    </div>
  );
}
