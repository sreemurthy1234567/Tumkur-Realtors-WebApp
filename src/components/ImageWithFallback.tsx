import { useState, useEffect } from 'react';
import { Building2 } from 'lucide-react';
import { isCloudMediaRef, resolveMediaUrl } from '../lib/mediaResolver.ts';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
}

export function ImageWithFallback({
  src,
  alt,
  fallbackSrc,
  className = '',
  loading,
  decoding = 'async',
}: ImageWithFallbackProps) {
  const [activeSrc, setActiveSrc] = useState(() => (isCloudMediaRef(src) ? '' : src));
  const [resolving, setResolving] = useState(() => isCloudMediaRef(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    if (!src) {
      setActiveSrc('');
      setResolving(false);
      return;
    }

    if (!isCloudMediaRef(src)) {
      setActiveSrc(src);
      setResolving(false);
      return;
    }

    setResolving(true);
    resolveMediaUrl(src).then((resolved) => {
      if (cancelled) return;
      if (resolved) {
        setActiveSrc(resolved);
      } else if (fallbackSrc) {
        setActiveSrc(fallbackSrc);
      } else {
        setFailed(true);
      }
      setResolving(false);
    });

    return () => {
      cancelled = true;
    };
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (fallbackSrc && activeSrc !== fallbackSrc) {
      setActiveSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  if (resolving) {
    return (
      <div
        className={`animate-pulse bg-[#EAE8E4] ${className}`}
        role="img"
        aria-label={alt}
      />
    );
  }

  if (failed || !activeSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFECE6] via-[#E4DFD5] to-[#D6D0C4] text-[#45474B] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 mb-2 text-[#AC2A5E]" />
        <span className="text-xs font-medium line-clamp-2 max-w-[200px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
