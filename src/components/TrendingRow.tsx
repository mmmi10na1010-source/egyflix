import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCard } from './MediaCard';

interface TrendingRowProps {
  items: MediaItem[];
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  isSavedInList: (id: string) => boolean;
  onToggleList: (id: string) => void;
}

export const TrendingRow: React.FC<TrendingRowProps> = React.memo(({
  items,
  onPlay,
  onOpenDetails,
  isSavedInList,
  onToggleList,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const topTen = useMemo(
    () => [...items].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10),
    [items]
  );

  const scrollByDir = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -380 : 380,
      behavior: 'smooth',
    });
  };

  if (topTen.length === 0) return null;

  return (
    <div className="perf-row relative my-8 group max-w-7xl mx-auto">
      <div className="flex items-center justify-between px-4 md:px-8 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#2a0812] border border-[#881337]/70 text-rose-300">
            <Flame className="w-4 h-4 text-red-400" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-black text-white flex flex-wrap items-center gap-2">
              <span>الأعمال الـ 10 الأكثر رواجاً اليوم</span>
              <span className="text-xs px-2 py-0.5 rounded bg-[#2a0812] border border-[#881337]/70 text-rose-200 font-normal">
                حساب تلقائي بمشاهدات الفيديو الفعلية
              </span>
            </h2>
            <p className="text-xs text-zinc-400 font-medium mt-0.5">
              يتم تحديث قائمة الرائج تلقائياً في الوقت الفعلي مع كل عملية تشغيل ومشاهدة فعلية
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByDir('right')}
            className="p-1.5 rounded-lg bg-[#14141c] border border-zinc-700 text-zinc-300 hover:text-white hover:border-[#9F1239] transition-colors cursor-pointer"
            title="التالي"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDir('left')}
            className="p-1.5 rounded-lg bg-[#14141c] border border-zinc-700 text-zinc-300 hover:text-white hover:border-[#9F1239] transition-colors cursor-pointer"
            title="السابق"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex items-center gap-4 overflow-x-auto px-4 md:px-8 no-scrollbar scroll-smooth pb-4"
      >
        {topTen.map((item, idx) => {
          const rank = idx + 1;
          return (
            <div
              key={item.id}
              className="relative flex items-center shrink-0 w-64 sm:w-72"
            >
              <div
                className="select-none font-black text-[120px] sm:text-[140px] leading-none shrink-0 -ml-6 sm:-ml-8 z-0 transition-transform duration-300 pointer-events-none"
                style={{
                  fontFamily: 'Impact, sans-serif',
                  WebkitTextStroke: '2px #9f1239',
                  color: '#060608',
                }}
              >
                {rank}
              </div>
              <div className="relative z-10 w-44 sm:w-48 shrink-0">
                <MediaCard
                  item={item}
                  onPlay={onPlay}
                  onOpenDetails={onOpenDetails}
                  isSavedInList={isSavedInList(item.id)}
                  onToggleList={onToggleList}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
TrendingRow.displayName = 'TrendingRow';
