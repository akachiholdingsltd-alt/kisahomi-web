'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen,
  FileText,
  PlayCircle,
  ExternalLink,
  X,
  Play,
  ArrowLeft,
} from 'lucide-react';
import type { AcademyResource } from '@/lib/fallback-data';
import { ACADEMY_MEDIA, proxiedImage } from '@/lib/shop-media';

interface Props {
  resources: AcademyResource[];
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id && id.length >= 8 ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && v.length >= 8) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

function VideoThumbnail({
  youtubeId,
  fallbackUrl,
  alt,
}: {
  youtubeId: string | null;
  fallbackUrl: string;
  alt: string;
}) {
  const candidates = youtubeId
    ? [
        `https://i.ytimg.com/vi/${youtubeId}/sddefault.jpg`,
        `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        fallbackUrl,
      ]
    : [fallbackUrl];

  const [idx, setIdx] = useState(0);

  return (
    <img
      src={candidates[idx] || fallbackUrl}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (idx < candidates.length - 1) setIdx((prev) => prev + 1);
      }}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
}

export default function AcademyResourceGrid({ resources }: Props) {
  const [filter, setFilter] = useState<'all' | 'video' | 'book' | 'research_paper'>('all');
  const [activeVideo, setActiveVideo] = useState<{
    title: string;
    author_org: string;
    summary: string;
    youtubeId: string;
    externalUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!activeVideo) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveVideo(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeVideo]);

  const counts = {
    all: resources.length,
    video: resources.filter((r) => r.resource_type === 'video').length,
    book: resources.filter((r) => r.resource_type === 'book').length,
    research_paper: resources.filter((r) => r.resource_type === 'research_paper').length,
  };

  const filtered =
    filter === 'all' ? resources : resources.filter((r) => r.resource_type === filter);

  return (
    <>
      {/* Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(
          [
            ['all', `All Resources (${counts.all})`],
            ['video', `Training Videos (${counts.video})`],
            ['book', `Field Manuals & Books (${counts.book})`],
            ['research_paper', `Research Papers (${counts.research_paper})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filter === key
                ? 'bg-kisahomi-forest text-kisahomi-cream shadow-sm'
                : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest hover:bg-kisahomi-cream'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Resource Cards */}
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((res) => {
          const isVideo = res.resource_type === 'video';
          const youtubeId = isVideo ? extractYouTubeId(res.external_url) : null;
          const Icon = isVideo
            ? PlayCircle
            : res.resource_type === 'research_paper'
              ? FileText
              : BookOpen;

          const media = ACADEMY_MEDIA[res.slug];
          const fallbackThumb = media ? proxiedImage(media.url) : '/sections/academy-library.webp';

          if (isVideo && youtubeId) {
            return (
              <div
                key={res.slug}
                className="kisahomi-card group flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveVideo({
                        title: res.title,
                        author_org: res.author_org,
                        summary: res.summary,
                        youtubeId,
                        externalUrl: res.external_url,
                      })
                    }
                    className="relative block aspect-video w-full overflow-hidden bg-[#10251c] text-left"
                    aria-label={`Play video: ${res.title}`}
                  >
                    <VideoThumbnail
                      youtubeId={youtubeId}
                      fallbackUrl={fallbackThumb}
                      alt={res.title}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent transition group-hover:from-black/65" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-kisahomi-forest shadow-sm">
                      <PlayCircle className="h-3.5 w-3.5 text-red-600" />
                      Video
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kisahomi-forest/90 text-white shadow-lg ring-4 ring-white/30 transition-transform duration-200 group-hover:scale-110 group-hover:bg-red-600">
                        <Play className="ml-0.5 h-6 w-6 fill-current" />
                      </span>
                    </span>
                  </button>

                  <div className="p-5 pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                      {res.topic}
                    </span>
                    <h3 className="mt-1 font-serif text-lg font-bold text-kisahomi-forest">
                      {res.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-kisahomi-leaf">{res.author_org}</p>
                    <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{res.summary}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveVideo({
                        title: res.title,
                        author_org: res.author_org,
                        summary: res.summary,
                        youtubeId,
                        externalUrl: res.external_url,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-kisahomi-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-kisahomi-leaf"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Watch Here
                  </button>
                  <a
                    href={res.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-kisahomi-muted hover:text-kisahomi-forest"
                  >
                    YouTube <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          }

          return (
            <div
              key={res.slug}
              className="kisahomi-card group flex flex-col justify-between overflow-hidden"
            >
              <div>
                <a
                  href={res.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#f9f6ef] p-2.5"
                >
                  <img
                    src={fallbackThumb}
                    alt={res.title}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.src.endsWith('/sections/academy-library.webp')) {
                        img.src = '/sections/academy-library.webp';
                      }
                    }}
                    className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-kisahomi-forest shadow-sm">
                    <Icon className="h-3.5 w-3.5" />
                    {res.resource_type === 'book'
                      ? 'Field Manual'
                      : res.resource_type.replace('_', ' ')}
                  </span>
                </a>
                <div className="p-5 pb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    {res.topic}
                  </span>
                  <h3 className="mt-1 font-serif text-lg font-bold text-kisahomi-forest">
                    {res.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-kisahomi-leaf">{res.author_org}</p>
                  <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{res.summary}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3">
                <a
                  href={res.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open(res.external_url, '_blank', 'noopener,noreferrer');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-kisahomi-forest/20 bg-kisahomi-cream px-3 py-1.5 text-xs font-bold text-kisahomi-forest transition hover:bg-kisahomi-forest hover:text-white"
                >
                  Open in New Tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Built-In YouTube Player Modal (keeps user right on kisahomi.com) */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setActiveVideo(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-kisahomi-forest/15 bg-kisahomi-forest px-4 py-3 text-white">
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Academy
              </button>
              <p className="truncate font-serif text-sm font-bold sm:text-base">
                {activeVideo.title}
              </p>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                aria-label="Close video player"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0`}
                title={activeVideo.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-xs font-bold text-kisahomi-leaf">{activeVideo.author_org}</p>
                <p className="mt-0.5 text-xs text-kisahomi-muted">{activeVideo.summary}</p>
              </div>
              <a
                href={activeVideo.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-xs font-bold text-kisahomi-forest hover:bg-kisahomi-cream"
              >
                Watch on YouTube (New Tab) <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
