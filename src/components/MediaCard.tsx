import React, { useState } from 'react';
import { Check, Eye, Info, Play, Plus, Star } from 'lucide-react';
import { MediaItem } from '../types/media';
import { splitDualTitle } from '../utils/seo';
import { PosterArtwork } from './PosterArtwork';

interface MediaCardProps {
  item: MediaItem;
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  isSavedInList: boolean;
  onToggleList: (id: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = React.memo(({
  item,
  onPlay,
  onOpenDetails,
  isSavedInList,
  onToggleList,
}) => {
  const [hovered, setHovered] = useState(false);
  const detailsHref = `/watch/${encodeURIComponent(item.id)}`;
  const { english, arabic, combined } = splitDualTitle(item);
  const isAnimation =
    item.categoryId === 'foreign_cartoons' ||
    (item.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن');

  const latestEpisodeNum =
    item.type === 'series' && item.seasons?.length
      ? item.seasons.reduce((max, s) => {
          const epMax = s.episodes.reduce(
            (m, ep) => Math.max(m, ep.episodeNumber),
            0
          );
          return Math.max(max, epMax);
        }, 0)
      : null;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col rounded-2xl overflow-hidden bg-[#101016] border border-zinc-800/90 hover:border-[#b91c1c]/80 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
    >
      {/* Poster Container */}
      <a
        href={detailsHref}
        onClick={(e) => {
          e.preventDefault();
          onOpenDetails(item);
        }}
        className="relative aspect-[2/3] w-full overflow-hidden cursor-pointer bg-gradient-to-b from-[#171720] to-[#0a0a0e] block"
        title={`Watch ${combined}`}
      >
        <PosterArtwork
          item={item}
          alt={combined}
          className="transform group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#060608]/90 via-[#060608]/40 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#101016] via-[#101016]/80 to-transparent pointer-events-none group-hover:opacity-90 transition-opacity" />

        {/* Top Badges */}
        <div className="absolute top-2 inset-x-2 flex items-start justify-between z-10 pointer-events-none gap-1">
          {isAnimation ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-gradient-to-r from-[#0284c7] to-[#1e40af] text-white shadow-sm tracking-tight">
              أنيميشن · Animation
            </span>
          ) : item.type === 'movie' ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white shadow-sm uppercase tracking-wider">
              فيلم
            </span>
          ) : (
            <span />
          )}

          {item.type === 'series' && latestEpisodeNum !== null && (
            <div className="flex items-center shadow-md rounded-md overflow-hidden border border-[#881337]/80">
              <span className="bg-[#881337] text-white text-[11px] font-black px-2 py-0.5 tracking-tight flex items-center gap-0.5">
                <span>الحلقة</span>
              </span>
              <span className="bg-white text-[#881337] text-[11px] font-black font-mono px-2 py-0.5">
                {latestEpisodeNum}
              </span>
            </div>
          )}
        </div>

        {/* Center Play Circle */}
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div
            className={`w-12 h-12 rounded-full bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white flex items-center justify-center shadow-lg transform transition-all duration-300 ${
              hovered ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </div>
        </div>

        {/* Bottom Hover Overlay Action Buttons */}
        <div
          className={`absolute bottom-2.5 inset-x-2.5 z-20 flex items-center gap-1.5 transition-all duration-300 ${
            hovered
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPlay(item);
            }}
            className="flex-1 py-1.5 px-3 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
            title="مشاهدة الآن"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>مشاهدة</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenDetails(item);
            }}
            className="w-8 h-8 rounded-xl bg-black/85 border border-zinc-700 text-zinc-300 hover:border-[#b91c1c] hover:text-white flex items-center justify-center transition-all active:scale-90 shadow-md shrink-0 cursor-pointer"
            title="التفاصيل"
          >
            <Info className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleList(item.id);
            }}
            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all active:scale-90 shadow-md shrink-0 cursor-pointer ${
              isSavedInList
                ? 'bg-[#881337] border-rose-400 text-white'
                : 'bg-black/85 border-zinc-700 text-zinc-300 hover:border-[#b91c1c] hover:text-white'
            }`}
            title={isSavedInList ? 'إزالة من قائمتي' : 'إضافة لقائمتي'}
          >
            {isSavedInList ? (
              <Check className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </button>
        </div>
      </a>

      {/* Dual-Language Card Footer: English FIRST, Arabic SECOND */}
      <div className="p-3 flex flex-col justify-between flex-1 bg-[#101016]">
        <div>
          <h3 className="text-xs sm:text-[13px] font-black leading-snug">
            <a
              href={detailsHref}
              onClick={(e) => {
                e.preventDefault();
                onOpenDetails(item);
              }}
              className="block text-white hover:text-rose-300 transition-colors cursor-pointer space-y-0.5"
              title={combined}
            >
              <span dir="ltr" className="block truncate text-left font-bold tracking-tight">
                {english}
              </span>
              {(arabic || (item.type === 'series' && latestEpisodeNum !== null)) && (
                <span className="block truncate text-right text-[11px] font-semibold text-zinc-300">
                  {arabic}
                  {item.type === 'series' && latestEpisodeNum !== null && (
                    <span className="text-rose-400 font-normal mr-1">
                      · الحلقة {latestEpisodeNum}
                    </span>
                  )}
                </span>
              )}
            </a>
          </h3>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400 mt-1.5 font-medium">
            <span className="flex items-center gap-0.5 text-amber-400 font-bold">
              <Star className="w-3 h-3 fill-amber-400" />
              <span className="tabular-nums">{item.rating.toFixed(1)}</span>
            </span>
            <span>·</span>
            <span className="tabular-nums text-zinc-300 font-semibold">
              {item.year}
            </span>
            <span>·</span>
            <span className="text-[10px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold border border-zinc-700">
              +16
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400 pt-1.5 border-t border-zinc-800/80">
          <span className="truncate text-rose-300 font-semibold">
            {isAnimation ? 'أنيميشن · Animation' : item.genres[0] || 'عمل أجنبي'}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-zinc-400 shrink-0 tabular-nums font-mono">
            <Eye className="w-3 h-3 text-zinc-500" />
            <span>{item.views.toLocaleString('ar-EG')}</span>
          </span>
        </div>
      </div>
    </div>
  );
});

MediaCard.displayName = 'MediaCard';
