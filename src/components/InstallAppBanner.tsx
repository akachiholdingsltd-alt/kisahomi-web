'use client';

import { useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { Download, Share, PlusSquare, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<'ios' | 'macos_safari' | 'android' | 'desktop' | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [waitingForPwdChange, setWaitingForPwdChange] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    if (isStandalone) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos =
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /android/.test(ua);
    const isSafari = /safari/.test(ua) && !/chrome|crios|android|edg/.test(ua);
    const isMacSafari = !isIos && isSafari && /macintosh|mac os x/.test(ua);

    if (isIos) setPlatform('ios');
    else if (isMacSafari) setPlatform('macos_safari');
    else if (isAndroid) setPlatform('android');
    else setPlatform('desktop');

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setPlatform(isAndroid ? 'android' : 'desktop');
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    const checkAuthAndShow = async () => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setIsLoggedIn(false);
        return;
      }

      setIsLoggedIn(true);
      const mustChange = Boolean(user.user_metadata?.must_change_password);
      if (mustChange) {
        setWaitingForPwdChange(true);
        setDismissed(true);
        return;
      }

      setWaitingForPwdChange(false);
      const dismissedUntil = Number(localStorage.getItem('kisahomi_install_dismissed_until') || '0');
      if (Date.now() > dismissedUntil) {
        setDismissed(false);
      }
    };

    checkAuthAndShow();

    let unsub: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          checkAuthAndShow();
        } else {
          setIsLoggedIn(false);
          setDismissed(true);
        }
      });
      unsub = () => listener?.subscription?.unsubscribe();
    }

    function onPwdChanged() {
      setWaitingForPwdChange(false);
      setDismissed(false);
    }
    window.addEventListener('kisahomi:password-changed', onPwdChanged);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('kisahomi:password-changed', onPwdChanged);
      if (unsub) unsub();
    };
  }, []);

  if (!isLoggedIn || waitingForPwdChange || dismissed || !platform) return null;

  function dismiss() {
    // Snooze for 7 days if user chooses "Not now"
    localStorage.setItem('kisahomi_install_dismissed_until', String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    setDismissed(true);
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') {
      localStorage.setItem('kisahomi_install_dismissed_until', String(Date.now() + 365 * 24 * 60 * 60 * 1000));
      setDismissed(true);
    } else {
      dismiss();
    }
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl border border-kisahomi-gold/60 bg-kisahomi-forest p-4 text-white shadow-2xl print:hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <img loading="lazy" decoding="async"
            src="/icons/icon-192.png"
            alt="KISAHOMI App"
            className="h-12 w-12 shrink-0 rounded-xl bg-white p-1 object-contain shadow-sm"
          />
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              <Smartphone className="h-3.5 w-3.5" /> Install KISAHOMI App Shortcut
            </p>
            {platform === 'ios' ? (
              <div className="mt-1 space-y-1 text-xs leading-relaxed text-white/95">
                <p>Add KISAHOMI directly to your iPhone or iPad Home Screen:</p>
                <p className="font-medium">
                  1. Tap{' '}
                  <span className="inline-flex items-center gap-0.5 rounded bg-white/15 px-1.5 py-0.5 font-bold text-kisahomi-gold">
                    <Share className="inline h-3 w-3" /> Share
                  </span>{' '}
                  in Safari.
                </p>
                <p className="font-medium">
                  2. Scroll &amp; tap{' '}
                  <span className="inline-flex items-center gap-0.5 rounded bg-white/15 px-1.5 py-0.5 font-bold text-kisahomi-gold">
                    <PlusSquare className="inline h-3 w-3" /> Add to Home Screen
                  </span>{' '}
                  &rarr; <strong>Add</strong>.
                </p>
              </div>
            ) : platform === 'macos_safari' ? (
              <p className="mt-1 text-xs leading-relaxed text-white/95">
                On Apple Mac Safari: click <strong>File</strong> &rarr; <strong>Add to Dock</strong> (or click the{' '}
                <strong>Share</strong> button &rarr; <strong>Add to Dock</strong>) for one-click app access.
              </p>
            ) : deferredPrompt ? (
              <p className="mt-1 text-xs leading-relaxed text-white/95">
                Install the KISAHOMI shortcut on your phone or computer for instant one-tap access to your account, shop, and reports.
              </p>
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-white/95">
                Open your browser menu (<strong>⋮</strong> or <strong>Share</strong>) and select{' '}
                <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close install prompt"
          className="rounded-lg p-1 text-white/75 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10"
        >
          Not Now
        </button>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold px-4 py-1.5 text-xs font-bold text-kisahomi-ink hover:bg-amber-300"
          >
            <Download className="h-3.5 w-3.5" /> Install App Shortcut
          </button>
        )}
      </div>
    </div>
  );
}
