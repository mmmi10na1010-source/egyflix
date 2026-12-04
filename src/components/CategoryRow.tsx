import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Clapperboard, Film, Flame, Ghost, Shield, Smile, Sparkles } from 'lucide-react';
import { CategoryMeta, MediaItem, NavTab } from '../types/media';
import { MediaCard } from './MediaCard';

interface CategoryRowProps {
  category: CategoryMeta;
  items: MediaItem[];
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  isSavedInList: (id: string) => boolean;
  onToggleList: (id: string) => void;
  onViewAll: (tab: NavTab) => void;
}

export const CategoryRow: React.FC<CategoryRowProps> = React.memo(({
  category,
  items,
  onPlay,
  onOpenDetails,
  isSavedInList,
  onToggleList,
  onViewAll,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const visibleItems = useMemo(() => items.slice(0, 16), [items]);

  if (visibleItems.length === 0) return null;

  const scrollByDir = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -420 : 420,
      behavior: 'smooth',
    });
  };

  const renderIcon = () => {
    switch (category.id) {
      case 'foreign_marvel':
        return <Shield className="w-4 h-4 text-rose-500" />;
      case 'foreign_horror':
        return <Ghost className="w-4 h-4 text-red-500" />;
      case 'foreign_cartoons':
        return <Smile className="w-4 h-4 text-sky-400" />;
      case 'foreign_drama':
        return <Clapperboard className="w-4 h-4 text-red-400" />;
      case 'foreign_action':
        return <Flame className="w-4 h-4 text-rose-500" />;
      case 'foreign_scifi':
        return <Sparkles className="w-4 h-4 text-red-300" />;
      case 'foreign_movies':
      default:
        return <Film className="w-4 h-4 text-[#9F1239]" />;
    }
  };

  return (
    <section className="relative my-7 group max-w-7xl mx-auto perf-row">
      <div className="flex items-end justify-between px-4 md:px-8 mb-3.5">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              {renderIcon()}
              <a
                href={`/?tab=${category.tab}`}
                onClick={(e) => {
                  e.preventDefault();
                  onViewAll(category.tab);
                }}
                className="text-xl md:text-2xl font-bold text-white hover:text-rose-200 tracking-tight transition-colors cursor-pointer"
              >
                {category.titleAr}
              </a>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">{category.subtitleAr}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {items.length > 12 && (
            <a
              href={`/?tab=${category.tab}`}
              onClick={(e) => {
                e.preventDefault();
                onViewAll(category.tab);
              }}
              className="text-xs font-bold text-rose-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-[#14141c] border border-zinc-800 hover:border-[#9F1239] transition-colors ml-1"
            >
              عرض الكل ({items.length})
            </a>
          )}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByDir('right')}
              className="p-1.5 rounded-lg bg-[#14141c] border border-zinc-700/80 text-zinc-300 hover:text-white hover:border-[#9F1239] transition-colors cursor-pointer"
              title="التالي"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDir('left')}
              className="p-1.5 rounded-lg bg-[#14141c] border border-zinc-700/80 text-zinc-300 hover:text-white hover:border-[#9F1239] transition-colors cursor-pointer"
              title="السابق"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex items-stretch gap-4 overflow-x-auto px-4 md:px-8 no-scrollbar scroll-smooth pb-2"
      >
        {visibleItems.map((item) => (
          <div key={item.id} className="w-40 sm:w-48 md:w-52 shrink-0">
            <MediaCard
              item={item}
              onPlay={onPlay}
              onOpenDetails={onOpenDetails}
              isSavedInList={isSavedInList(item.id)}
              onToggleList={onToggleList}
            />
          </div>
        ))}
      </div>
    </section>
  );
});
