'use client';

import { useState } from 'react';

interface SafeMediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}

export default function SafeMediaImage({
  src,
  alt,
  className = '',
  fallbackSrc = '/brand/kisahomi-logo.webp',
}: SafeMediaImageProps) {
  const [errored, setErrored] = useState(false);
  const resolvedSrc = !src || errored ? fallbackSrc : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => {
        if (!errored) setErrored(true);
      }}
    />
  );
}
