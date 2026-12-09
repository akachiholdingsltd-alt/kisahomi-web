'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Download, FileText, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';

interface DocumentViewerModalProps {
  doc: {
    title: string;
    file_url: string;
    file_mime?: string | null;
  } | null;
  onClose: () => void;
}

interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (params: { data: ArrayBuffer }) => {
    promise: Promise<{
      numPages: number;
      getPage: (pageNumber: number) => Promise<{
        getViewport: (opts: { scale: number }) => { width: number; height: number };
        render: (opts: {
          canvasContext: CanvasRenderingContext2D;
          viewport: { width: number; height: number };
        }) => { promise: Promise<void> };
      }>;
    }>;
  };
}

declare global {
  interface Window {
    pdfjsLib?: PdfJsLib;
  }
}

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

function loadPdfJs(): Promise<PdfJsLib> {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
      resolve(window.pdfjsLib);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${PDFJS_CDN}"]`);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF viewer library failed to initialize.'));
        }
      });
      existing.addEventListener('error', () => reject(new Error('Could not load PDF viewer library.')));
      return;
    }
    const script = document.createElement('script');
    script.src = PDFJS_CDN;
    script.async = true;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF viewer library failed to load.'));
      }
    };
    script.onerror = () => reject(new Error('Could not load PDF viewer library.'));
    document.head.appendChild(script);
  });
}

export default function DocumentViewerModal({ doc, onClose }: DocumentViewerModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [downloading, setDownloading] = useState(false);
  const pagesContainerRef = useRef<HTMLDivElement>(null);

  const url = doc?.file_url || '';
  const lower = url.toLowerCase();
  const mime = (doc?.file_mime || '').toLowerCase();
  const isImage = mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)(\?|$)/.test(lower);
  const isPdf = !isImage && (mime.includes('pdf') || lower.includes('.pdf') || lower.startsWith('data:application/pdf'));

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

  useEffect(() => {
    if (!doc || !isPdf) return;
    let cancelled = false;

    async function renderPdf() {
      setLoading(true);
      setError(null);
      setPageCount(0);
      if (pagesContainerRef.current) {
        pagesContainerRef.current.innerHTML = '';
      }

      try {
        const [pdfjs, res] = await Promise.all([loadPdfJs(), fetch(url)]);
        if (!res.ok) {
          throw new Error(`Could not load document (HTTP ${res.status}).`);
        }
        const buffer = await res.arrayBuffer();
        if (cancelled) return;

        const pdf = await pdfjs.getDocument({ data: buffer }).promise;
        if (cancelled) return;
        setPageCount(pdf.numPages);

        const container = pagesContainerRef.current;
        if (!container) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const containerWidth = Math.max(container.clientWidth - 24, 280);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = Math.min(containerWidth / baseViewport.width, 1.8) * (scale / 1.25);
          const renderViewport = page.getViewport({ scale: fitScale * dpr });

          const wrapper = document.createElement('div');
          wrapper.className = 'mx-auto mb-4 overflow-hidden rounded-xl bg-white shadow-md';
          wrapper.style.width = `${Math.round(renderViewport.width / dpr)}px`;

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(renderViewport.width);
          canvas.height = Math.round(renderViewport.height);
          canvas.style.width = `${Math.round(renderViewport.width / dpr)}px`;
          canvas.style.height = `${Math.round(renderViewport.height / dpr)}px`;
          canvas.style.display = 'block';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
          }

          const label = document.createElement('div');
          label.className =
            'border-t border-neutral-200 bg-neutral-50 px-3 py-1 text-center text-[11px] font-medium text-neutral-500';
          label.textContent = `Page ${pageNum} of ${pdf.numPages}`;

          wrapper.appendChild(canvas);
          wrapper.appendChild(label);
          container.appendChild(wrapper);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to preview document.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [doc, isPdf, url, scale]);

  async function handleSafeDownload() {
    if (!doc) return;
    setDownloading(true);
    try {
      const res = await fetch(doc.file_url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const cleanName = doc.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 60);
      a.download = isPdf ? `${cleanName}.pdf` : cleanName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      // ignore
    } finally {
      setDownloading(false);
    }
  }

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-neutral-900/90 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      {/* Always-visible Sticky Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-kisahomi-forest px-3 py-3 text-white shadow-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4.5 w-4.5 shrink-0 text-kisahomi-gold" />
          <div className="min-w-0">
            <h2 className="truncate font-serif text-sm font-bold sm:text-base">{doc.title}</h2>
            {pageCount > 0 && (
              <p className="text-[10px] text-kisahomi-gold">{pageCount} pages</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isPdf && (
            <>
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.2).toFixed(2))))}
                aria-label="Zoom out"
                className="hidden rounded-xl border border-white/25 bg-white/10 p-1.5 text-white hover:bg-white/20 sm:inline-flex"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.2).toFixed(2))))}
                aria-label="Zoom in"
                className="hidden rounded-xl border border-white/25 bg-white/10 p-1.5 text-white hover:bg-white/20 sm:inline-flex"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleSafeDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{downloading ? 'Saving...' : 'Download'}</span>
          </button>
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

      {/* Scrollable In-App Canvas Document Area (Works on iOS, Android, PWA & Desktop) */}
      <div className="relative flex-1 overflow-y-auto bg-neutral-200 p-3 sm:p-5">
        {isImage ? (
          <div className="flex min-h-full items-center justify-center">
            <img
              src={url}
              alt={doc.title}
              className="max-h-[80vh] max-w-full rounded-xl bg-white object-contain shadow-lg"
            />
          </div>
        ) : isPdf ? (
          <>
            {loading && (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-kisahomi-forest">
                <Loader2 className="h-7 w-7 animate-spin" />
                <p className="text-xs font-semibold">Rendering report pages...</p>
              </div>
            )}
            {error && (
              <div className="mx-auto my-10 max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
                <p className="text-sm font-bold text-red-700">{error}</p>
                <p className="mt-1 text-xs text-kisahomi-muted">
                  You can still save the report directly to your device below.
                </p>
                <button
                  type="button"
                  onClick={handleSafeDownload}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-kisahomi-forest px-5 py-2 text-xs font-bold text-white"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </button>
              </div>
            )}
            <div ref={pagesContainerRef} className="mx-auto w-full max-w-4xl" />
          </>
        ) : (
          <div className="mx-auto my-12 max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
            <FileText className="mx-auto h-10 w-10 text-kisahomi-forest/60" />
            <p className="mt-3 text-sm font-semibold text-kisahomi-forest">
              Tap below to download this file to your device.
            </p>
            <button
              type="button"
              onClick={handleSafeDownload}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-kisahomi-forest px-5 py-2.5 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" /> Download File
            </button>
          </div>
        )}
      </div>

      {/* Sticky Bottom Close Bar for One-Handed Mobile/PWA Exit */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-kisahomi-forest/15 bg-white px-4 py-2.5 text-xs">
        <button
          type="button"
          onClick={handleSafeDownload}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 font-semibold text-kisahomi-forest hover:underline"
        >
          <Download className="h-3.5 w-3.5" /> {downloading ? 'Saving...' : 'Save PDF to Device'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-5 py-2 font-bold text-white"
        >
          <X className="h-3.5 w-3.5" /> Back to App
        </button>
      </footer>
    </div>
  );
}
