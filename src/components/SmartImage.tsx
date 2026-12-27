import { useState } from 'react';

interface SmartImageProps {
  src?: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/**
 * Renders real place/moment photos when reachable, and seamlessly falls back
 * to the local SVG card if campus/offline network blocks external images.
 */
export function SmartImage({
  src,
  fallbackSrc,
  alt,
  className = '',
  eager = false,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const effectiveSrc = !src || failed ? fallbackSrc : src;

  return (
    <div className={`relative overflow-hidden bg-[#2E2A5B]/10 ${className}`}>
      {!loaded && !failed && src && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#2E2A5B]/15 to-[#D9561F]/15" />
      )}
      <img
        src={effectiveSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded || failed || !src ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
