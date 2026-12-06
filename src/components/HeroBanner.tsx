import React, { useEffect, useState } from 'react';
import { Check, Info, Play, Plus, Star } from 'lucide-react';
import { MediaItem } from '../types/media';
import { splitDualTitle } from '../utils/seo';

interface HeroBannerProps {
  items: MediaItem[];
  onPlay: (item: MediaItem) => void;
  onMoreInfo: (item: MediaItem) => void;
  isSavedInList: (id: string) => boolean;
  onToggleList: (id: string) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  items,
  onPlay,
  onMoreInfo,
  isSavedInList,
  onToggleList,
}) => {
  const featured = items.filter((i) => i.isFeatured);
  const slides = featured.length > 0 ? featured : items.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPortraitBackdrop, setIsPortraitBackdrop] = useState(false);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const item = slides[activeIndex % Math.max(slides.length, 1)];

  useEffect(() => {
    setIsPortraitBackdrop(false);
  }, [item?.backdropUrl, item?.posterUrl]);

  if (!item) return null;

  const saved = isSavedInList(item.id);
  const backdrop = item.backdropUrl || item.posterUrl;
  const { english, arabic, combined } = splitDualTitle(item);

  return (
    <section className="relative w-full h-[500px] sm:h-[540px] md:h-[580px] overflow-hidden border-b border-zinc-800/70 select-none">
      {backdrop ? (
        <div className="absolute inset-0 z-0 bg-[#060608]">
          <img
            src={backdrop}
            alt={combined}
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              const img = e.currentTarget;
              setIsPortraitBackdrop(img.naturalHeight > img.naturalWidth);
            }}
            className={`w-full h-full object-cover object-[center_20%] transition-all duration-500 ${
              isPortraitBackdrop
                ? 'scale-105 blur-[3px] opacity-75 brightness-[0.85]'
                : 'filter brightness-[0.82] contrast-[1.05]'
            }`}
          />
        </div>
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 30% 40%, ${item.posterTheme.accent}55, #060608 75%)`,
          }}
        />
      )}

      {/* B3 Scrim Layers */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/60 to-black/20 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-l from-[#060608] via-[#060608]/75 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 md:px-8 flex items-end justify-between gap-8 pb-12 md:pb-14">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-[#b91c1c]" />
            <span>
              {item.isExclusive ? 'حصري على ايجي فليكس EGYFLIX' : 'مترجم الآن بأعلى دقة HD'}
            </span>
          </div>

          <h1 className="space-y-1 drop-shadow-md">
            <span
              dir="ltr"
              className="block text-right text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight text-balance"
            >
              {english}
            </span>
            {arabic && (
              <span className="block text-lg sm:text-2xl font-extrabold text-rose-200">
                {arabic}
              </span>
            )}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 text-xs md:text-sm text-zinc-300 font-medium">
            <div className="flex items-center gap-1 text-amber-400 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span className="tabular-nums">{item.rating.toFixed(1)}</span>
            </div>
            <span className="text-zinc-600">·</span>
            <span className="tabular-nums">{item.year}</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-300">+16</span>
            {item.duration && (
              <>
                <span className="text-zinc-600">·</span>
                <span>{item.duration}</span>
              </>
            )}
            <span className="text-zinc-600">·</span>
            <span className="text-rose-300 font-medium tabular-nums">
              {item.views.toLocaleString('ar-EG')} مشاهدة
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            {item.genres.map((g, idx) => (
              <React.Fragment key={g}>
                <span className="hover:text-rose-300 transition-colors">{g}</span>
                {idx < item.genres.length - 1 && (
                  <span className="text-zinc-600">·</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <p className="text-sm md:text-base text-zinc-300 line-clamp-3 leading-relaxed max-w-xl text-balance">
            {item.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onPlay(item)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9f1239] text-white font-bold text-sm shadow-md transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span>مشاهدة الآن</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleList(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
                saved
                  ? 'bg-[#2b0913] border-[#881337] text-rose-200'
                  : 'bg-[#15151d]/85 border-zinc-700 text-zinc-200 hover:bg-[#1f1f2b] hover:border-[#9F1239]/60'
              }`}
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4 text-rose-400" />
                  <span>في قائمتي</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>إضافة لقائمتي</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onMoreInfo(item)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15151d]/85 hover:bg-[#1f1f2b] border border-zinc-700 hover:border-zinc-500 text-zinc-200 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4 text-zinc-400" />
              <span>التفاصيل</span>
            </button>
          </div>
        </div>

        {item.posterUrl && (
          <div
            onClick={() => onMoreInfo(item)}
            className="hidden md:block shrink-0 w-56 lg:w-64 aspect-[2/3] rounded-2xl overflow-hidden border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.85)] cursor-pointer hover:scale-[1.03] transition-transform duration-300"
          >
            <img
              src={item.posterUrl}
              alt={combined}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[center_14%]"
            />
          </div>
        )}
      </div>
    </section>
  );
};
