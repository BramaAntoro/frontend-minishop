'use client';

import { useState } from 'react';

interface ProductThumbnailProps {
  src: string | null | undefined;
  alt: string;
  sizeClass?: string;
}

export function ProductThumbnail({
  src,
  alt,
  sizeClass = 'h-11 w-11',
}: ProductThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && src !== failedSrc);

  if (!showImage) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-[6px] border border-line bg-mist text-slate ${sizeClass}`}
        aria-label={alt}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l5.5-7 4 5 3-3.5L21 17H3z" />
          <circle cx="8.5" cy="7.5" r="1.5" />
        </svg>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src!}
      alt={alt}
      onError={() => setFailedSrc(src!)}
      className={`shrink-0 rounded-[6px] border border-line bg-mist object-cover ${sizeClass}`}
    />
  );
}
