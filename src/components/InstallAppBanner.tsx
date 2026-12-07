'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'desktop' | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    if (isStandalone) return;

    const alreadyDismissed = sessionStorage.getItem('kisahomi_install_dismissed') === '1';
    if (alreadyDismissed) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);

    if (isIos) {
      setPlatform('ios');
      setDismissed(false);
    } else if (isAndroid) {
      setPlatform('android');
      setDismissed(false);
    }

    function handlePrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setPlatform(isAndroid ? 'android' : 'desktop');
      setDismissed(false);
    }

    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  if (dismissed || !platform) return null;

  function dismiss() {
    sessionStorage.setItem('kisahomi_install_dismissed', '1');
    setDismissed(true);
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    dismiss();
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl border border-kisahomi-gold/50 bg-kisahomi-forest px-4 py-3.5 text-kisahomi-cream shadow-2xl print:hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <img
            src="/icons/icon-192.png"
            alt="KISAHOMI App"
            className="h-11 w-11 shrink-0 rounded-xl bg-white object-contain"
          />
          <div>
            <p className="text-xs font-bold text-kisahomi-gold">Install the KISAHOMI App</p>
            {platform === 'ios' ? (
              <p className="mt-0.5 text-[11px] leading-relaxed text-kisahomi-cream/90">
                On iPhone: tap the{' '}
                <span className="inline-flex items-center gap-0.5 font-bold text-white">
                  <Share className="inline h-3 w-3" /> Share
                </span>{' '}
                button in Safari, then tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
              </p>
            ) : deferredPrompt ? (
              <p className="mt-0.5 text-[11px] text-kisahomi-cream/90">
                Add KISAHOMI to your home screen for one-tap access.
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] leading-relaxed text-kisahomi-cream/90">
                On Android: tap the browser menu (<strong>⋮</strong>) and choose{' '}
                <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close install prompt"
          className="rounded-lg p-1 text-kisahomi-cream/75 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {deferredPrompt && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-gold px-4 py-1.5 text-xs font-bold text-kisahomi-ink hover:bg-[#d8aa3e]"
          >
            <Download className="h-3.5 w-3.5" /> Install Now
          </button>
        </div>
      )}
    </div>
  );
}
