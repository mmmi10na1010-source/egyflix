import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Clapperboard, Play } from 'lucide-react';
import { MediaItem } from '../types/media';
import { buildWatchPath, splitDualTitle } from '../utils/seo';
import { PosterArtwork } from './PosterArtwork';

interface EpisodesRowProps {
  items: MediaItem[];
  onPlayEpisode: (item: MediaItem, epNum: number, seasonNum?: number) => void;
  onOpenDetails: (item: MediaItem) => void;
}

export const EpisodesRow: React.FC<EpisodesRowProps> = React.memo(({
  items,
  onPlayEpisode,
  onOpenDetails,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const latestEpisodes = useMemo(() => {
    const entries: {
      item: MediaItem;
      seasonNumber: number;
      episodeNumber: number;
    }[] = [];

    for (const item of items) {
      if (item.type !== 'series' || !item.seasons?.length) continue;
      const latestSeason = item.seasons[item.seasons.length - 1];
      if (!latestSeason?.episodes?.length) continue;
      const sorted = [...latestSeason.episodes].sort(
        (a, b) => b.episodeNumber - a.episodeNumber
      );
      entries.push({
        item,
        seasonNumber: latestSeason.seasonNumber,
        episodeNumber: sorted[0].episodeNumber,
      });
    }

    entries.sort((a, b) => {
      const tA = a.item.updatedAt ? new Date(a.item.updatedAt).getTime() : 0;
      const tB = b.item.updatedAt ? new Date(b.item.updatedAt).getTime() : 0;
      if (tB !== tA) return tB - tA;
      return b.episodeNumber - a.episodeNumber;
    });

    return entries.slice(0, 18);
  }, [items]);

  const scrollByDir = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -360 : 360,
      behavior: 'smooth',
    });
  };

  if (latestEpisodes.length === 0) return null;

  return (
    <section className="perf-row relative my-8 group max-w-7xl mx-auto">
      <div className="flex items-center justify-between px-4 md:px-8 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#2a0812] border border-[#881337]/70 text-rose-300">
            <Clapperboard className="w-4 h-4 text-red-400" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-black text-white">
              أحدث حلقات المسلسلات الأجنبية المترجمة
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              اضغط على أي حلقة للانتقال الفوري إلى صفحة المشاهدة السريعة HD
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
        className="flex items-stretch gap-3.5 overflow-x-auto px-4 md:px-8 no-scrollbar scroll-smooth pb-2"
      >
        {latestEpisodes.map(({ item, seasonNumber, episodeNumber }) => {
          const epHref = buildWatchPath(item, true, seasonNumber, episodeNumber);
          const showHref = buildWatchPath(item, false);
          const { english, arabic, combined } = splitDualTitle(item);
          return (
            <div
              key={`${item.id}-${seasonNumber}-${episodeNumber}`}
              className="group/card relative shrink-0 w-44 sm:w-48 rounded-2xl overflow-hidden bg-[#101016] border border-zinc-800/90 hover:border-[#b91c1c]/80 transition-all duration-300 hover:-translate-y-1 shadow-md flex flex-col"
            >
              <a
                href={epHref}
                onClick={(e) => {
                  e.preventDefault();
                  onPlayEpisode(item, episodeNumber, seasonNumber);
                }}
                className="relative aspect-[3/4] w-full overflow-hidden bg-[#14141c] block cursor-pointer"
                title={`Watch ${combined} Episode ${episodeNumber}`}
              >
                <PosterArtwork
                  item={item}
                  alt={combined}
                  className="group-hover/card:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#060608]/80 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#101016] via-[#101016]/80 to-transparent pointer-events-none" />

                <div className="absolute top-2.5 right-2.5 z-10 flex items-center shadow-md rounded-md overflow-hidden border border-[#881337]">
                  <span className="bg-[#881337] text-white text-[10px] font-black px-1.5 py-0.5">
                    {(item.seasons?.length || 0) > 1 ? `م${seasonNumber} · ح` : 'الحلقة'}
                  </span>
                  <span className="bg-white text-[#881337] text-xs font-black font-mono tabular-nums px-1.5 py-0.5">
                    {episodeNumber}
                  </span>
                </div>

                <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity">
                  <div className="w-11 h-11 rounded-full bg-[#881337] text-white flex items-center justify-center shadow-lg transform scale-90 group-hover/card:scale-100 transition-transform">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>
              </a>

              <div className="p-2.5 flex flex-col justify-between bg-[#101016]">
                <h3 className="text-xs font-black">
                  <a
                    href={showHref}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDetails(item);
                    }}
                    className="block text-white hover:text-rose-300 transition-colors cursor-pointer space-y-0.5"
                    title={combined}
                  >
                    <span dir="ltr" className="block truncate text-left font-bold">
                      {english}
                    </span>
                    {arabic && (
                      <span className="block truncate text-right text-[11px] font-semibold text-zinc-300">
                        {arabic}
                      </span>
                    )}
                  </a>
                </h3>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-1">
                  <span className="text-rose-300 font-semibold">
                    {(item.seasons?.length || 0) > 1
                      ? `م${seasonNumber} — الحلقة ${episodeNumber}`
                      : `الحلقة ${episodeNumber}`}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {item.quality}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});

EpisodesRow.displayName = 'EpisodesRow';
