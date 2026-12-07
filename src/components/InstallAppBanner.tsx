'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function handlePrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-forest px-4 py-3 text-kisahomi-cream shadow-2xl">
      <div className="flex items-center gap-3">
        <img
          src="/icons/icon-192.png"
          alt="KISAHOMI App"
          className="h-10 w-10 rounded-xl bg-white object-contain"
        />
        <div>
          <p className="text-xs font-bold text-kisahomi-gold">Install KISAHOMI App</p>
          <p className="text-[11px] text-kisahomi-cream/85">
            Add to your home screen for instant field &amp; shop access.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1 rounded-xl bg-kisahomi-gold px-3 py-1.5 text-xs font-bold text-kisahomi-ink hover:bg-[#d8aa3e]"
        >
          <Download className="h-3.5 w-3.5" /> Install
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install banner"
          className="rounded-lg p-1 text-kisahomi-cream/70 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
