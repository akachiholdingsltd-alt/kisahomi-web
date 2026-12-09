'use client';

import { useEffect } from 'react';
import { X, Download, ExternalLink, FileText } from 'lucide-react';

interface DocumentViewerModalProps {
  doc: {
    title: string;
    file_url: string;
    file_mime?: string | null;
  } | null;
  onClose: () => void;
}

export default function DocumentViewerModal({ doc, onClose }: DocumentViewerModalProps) {
  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [doc, onClose]);

  if (!doc) return null;

  const url = doc.file_url;
  const lower = url.toLowerCase();
  const mime = (doc.file_mime || '').toLowerCase();
  const isImage =
    mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)(\?|$)/.test(lower);
  const isPdf = mime.includes('pdf') || lower.includes('.pdf');

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      {/* Always-visible Sticky Top Bar with Close & Download */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-kisahomi-forest px-3 py-3 text-white shadow-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4.5 w-4.5 shrink-0 text-kisahomi-gold" />
          <h2 className="truncate font-serif text-sm font-bold sm:text-base">{doc.title}</h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={url}
            download
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-gold px-3.5 py-1.5 text-xs font-bold text-kisahomi-ink shadow-xs hover:brightness-95"
          >
            <X className="h-4 w-4" />
            Close
          </button>
        </div>
      </header>

      {/* Document Content Area */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-neutral-100">
        {isImage ? (
          <div className="flex flex-1 items-center justify-center overflow-auto p-4">
            <img
              src={url}
              alt={doc.title}
              className="max-h-full max-w-full rounded-xl bg-white object-contain shadow-lg"
            />
          </div>
        ) : isPdf ? (
          <iframe
            src={`${url}#toolbar=1&navpanes=0`}
            title={doc.title}
            className="h-full w-full flex-1 border-0 bg-white"
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <FileText className="h-12 w-12 text-kisahomi-forest/60" />
            <p className="max-w-md text-sm font-semibold text-kisahomi-forest">
              This file format is best viewed by downloading it to your device.
            </p>
            <a
              href={url}
              download
              className="inline-flex items-center gap-2 rounded-full bg-kisahomi-forest px-5 py-2.5 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" /> Download File
            </a>
          </div>
        )}

        {/* Mobile-friendly bottom bar for easy one-handed closing or external view */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-kisahomi-forest/15 bg-white px-4 py-2.5 text-xs">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-kisahomi-forest hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open in Browser Tab
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg bg-kisahomi-forest px-4 py-1.5 font-bold text-white"
          >
            <X className="h-3.5 w-3.5" /> Back to App
          </button>
        </div>
      </div>
    </div>
  );
}
