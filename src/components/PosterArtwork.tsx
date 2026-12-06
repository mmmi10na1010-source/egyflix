import React, { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { MediaItem } from '../types/media';

interface PosterArtworkProps {
  item: MediaItem;
  className?: string;
  alt?: string;
  eager?: boolean;
}

function buildMirrorUrl(url: string): string {
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=450&output=webp`;
}

export const PosterArtwork: React.FC<PosterArtworkProps> = ({
  item,
  className = '',
  alt,
  eager = false,
}) => {
  const [usedMirror, setUsedMirror] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setUsedMirror(false);
    setImgError(false);
  }, [item.posterUrl]);

  const activeSrc =
    item.posterUrl && !imgError
      ? usedMirror
        ? buildMirrorUrl(item.posterUrl)
        : item.posterUrl
      : null;

  const { bgFrom, bgTo, accent, motif } = item.posterTheme;

  return (
    <div
      className={`relative isolate w-full h-full flex flex-col justify-between p-3.5 overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 24%, ${accent}55 0%, ${bgFrom} 52%, ${bgTo} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 240 360"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-40 pointer-events-none"
      >
        <defs>
          <linearGradient id={`grad-${item.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.65" />
            <stop offset="100%" stopColor="#060608" stopOpacity="0" />
          </linearGradient>
        </defs>
        {motif === 'noir' && (
          <>
            <line x1="30" y1="0" x2="130" y2="360" stroke={accent} strokeWidth="1.5" strokeOpacity="0.45" />
            <line x1="90" y1="0" x2="190" y2="360" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.16" />
            <circle cx="120" cy="145" r="56" fill={`url(#grad-${item.id})`} />
          </>
        )}
        {motif === 'crown' && (
          <>
            <polygon points="120,65 170,150 70,150" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.55" />
            <circle cx="120" cy="135" r="68" fill={`url(#grad-${item.id})`} />
          </>
        )}
        {motif === 'storm' && (
          <>
            <path d="M10,210 Q120,140 230,220" fill="none" stroke={accent} strokeWidth="2" strokeOpacity="0.5" />
            <path d="M0,245 Q120,175 240,255" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.18" />
          </>
        )}
        {motif === 'romance' && (
          <>
            <circle cx="95" cy="145" r="46" fill={`url(#grad-${item.id})`} />
            <circle cx="145" cy="145" r="46" fill={`url(#grad-${item.id})`} />
          </>
        )}
        {motif === 'cyber' && (
          <>
            <rect x="40" y="75" width="160" height="160" rx="18" fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity="0.45" />
            <line x1="20" y1="155" x2="220" y2="155" stroke={accent} strokeWidth="1" strokeOpacity="0.35" />
          </>
        )}
        {motif === 'mystery' && (
          <>
            <circle cx="120" cy="140" r="62" fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity="0.5" />
            <circle cx="120" cy="140" r="34" fill={`url(#grad-${item.id})`} />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[10px] font-bold text-zinc-300/80">
        <span className="font-mono">{item.year}</span>
        <Film className="w-3.5 h-3.5 text-rose-300/70" />
      </div>

      <div className="relative z-10 space-y-1 text-center my-auto px-1">
        <p className="text-[10px] tracking-widest uppercase font-egyflix-logo text-rose-300/80 line-clamp-1">
          {item.originalTitle}
        </p>
        <h4 className="text-base sm:text-lg font-black text-white leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {item.title}
        </h4>
        <div className="mx-auto w-10 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#b91c1c] to-transparent" />
      </div>

      <div className="relative z-10 text-center text-[10px] text-zinc-400">
        {item.genres.slice(0, 2).join(' · ')}
      </div>

      {activeSrc && (
        <img
          src={activeSrc}
          alt={alt || item.title}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth === 0) {
              if (!usedMirror && item.posterUrl && !item.posterUrl.includes('wsrv.nl')) {
                setUsedMirror(true);
              } else {
                setImgError(true);
              }
            }
          }}
          onError={() => {
            if (!usedMirror && item.posterUrl && !item.posterUrl.includes('wsrv.nl')) {
              setUsedMirror(true);
            } else {
              setImgError(true);
            }
          }}
          className="absolute inset-0 z-20 w-full h-full object-cover object-[center_14%]"
        />
      )}
    </div>
  );
};


