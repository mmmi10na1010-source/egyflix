import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Film,
  Home,
  Maximize2,
  Pause,
  Play,
  Plus,
  Server,
  Share2,
  Star,
  Subtitles,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { AdSettings, MediaItem, NavTab, StreamServer } from '../types/media';
import { buildWatchPath, splitDualTitle } from '../utils/seo';
import { MediaCard } from './MediaCard';
import { PosterArtwork } from './PosterArtwork';
import { PromoBanner } from './PromoBanner';

interface WatchViewProps {
  item: MediaItem;
  allItems: MediaItem[];
  initialSeasonNumber?: number | null;
  initialEpisodeNumber: number | null;
  autoplay: boolean;
  adSettings?: AdSettings;
  onBackHome: () => void;
  onSelectCategory: (tab: NavTab) => void;
  onSelectEpisode: (item: MediaItem, epNum: number, seasonNum?: number) => void;
  onPlayItem: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  onIncrementViews: (id: string) => void;
  isSavedInList: (id: string) => boolean;
  onToggleList: (id: string) => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  item,
  allItems,
  initialSeasonNumber = null,
  initialEpisodeNumber,
  autoplay,
  adSettings,
  onBackHome,
  onSelectCategory,
  onSelectEpisode,
  onPlayItem,
  onOpenDetails,
  onIncrementViews,
  isSavedInList,
  onToggleList,
}) => {
  const isSeries = item.type === 'series';
  const seasons = item.seasons || [];
  const isEpisodeWatchMode = isSeries && initialEpisodeNumber !== null;

  const resolveSeasonIdx = (sNum: number | null | undefined) => {
    if (!seasons.length) return 0;
    if (typeof sNum === 'number') {
      const idx = seasons.findIndex((s) => s.seasonNumber === sNum);
      if (idx >= 0) return idx;
    }
    return 0;
  };

  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(() =>
    resolveSeasonIdx(initialSeasonNumber)
  );
  const [epSearch, setEpSearch] = useState('');
  const [backdropMirror, setBackdropMirror] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const currentSeason = seasons[selectedSeasonIdx] || seasons[0];

  const activeRouteSeason = useMemo(() => {
    if (!isSeries || !seasons.length) return null;
    if (typeof initialSeasonNumber === 'number') {
      return (
        seasons.find((s) => s.seasonNumber === initialSeasonNumber) ||
        seasons[0]
      );
    }
    return seasons[selectedSeasonIdx] || seasons[0];
  }, [isSeries, seasons, initialSeasonNumber, selectedSeasonIdx]);

  const activeEpisode = useMemo(() => {
    if (!isSeries || !activeRouteSeason) return null;
    if (initialEpisodeNumber !== null) {
      const found = activeRouteSeason.episodes.find(
        (e) => e.episodeNumber === initialEpisodeNumber
      );
      if (found) return found;
    }
    return activeRouteSeason.episodes[0] || null;
  }, [isSeries, activeRouteSeason, initialEpisodeNumber]);

  const { english, arabic, combined } = splitDualTitle(item);
  const isAnimation =
    item.categoryId === 'foreign_cartoons' ||
    (item.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن');

  const servers: StreamServer[] = useMemo(() => {
    if (isSeries && activeEpisode?.servers?.length) {
      return activeEpisode.servers.filter((s) => Boolean(s.url && s.url.trim()));
    }
    if (item.servers?.length) {
      return item.servers.filter((s) => Boolean(s.url && s.url.trim()));
    }
    return [];
  }, [isSeries, activeEpisode, item.servers]);

  const [serverIdx, setServerIdx] = useState(0);
  const [hasStarted, setHasStarted] = useState(autoplay);
  const [theaterMode, setTheaterMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(14);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [loadingStream, setLoadingStream] = useState(false);

  const playerContainerRef = useRef<HTMLDivElement>(null);
  const moviePlayerSectionRef = useRef<HTMLDivElement>(null);
  const countedRef = useRef<string | null>(null);

  useEffect(() => {
    setSelectedSeasonIdx(resolveSeasonIdx(initialSeasonNumber));
  }, [item.id, initialSeasonNumber]);

  useEffect(() => {
    setEpSearch('');
    setBackdropMirror(false);
    setBackdropFailed(false);
  }, [item.id]);

  useEffect(() => {
    setHasStarted(autoplay);
    setServerIdx(0);
    setProgress(12);
    setIsPlaying(true);
    setLoadingStream(false);
    if (autoplay && countedRef.current !== `${item.id}-${activeEpisode?.id || 'm'}`) {
      countedRef.current = `${item.id}-${activeEpisode?.id || 'm'}`;
      onIncrementViews(item.id);
    }
  }, [item.id, activeEpisode?.id, autoplay, onIncrementViews]);

  useEffect(() => {
    if (!hasStarted || !isPlaying) return;
    const activeServer = servers[serverIdx];
    if (activeServer && activeServer.type !== 'cinema' && activeServer.url) return;

    const timer = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : +(p + 0.35 * playbackSpeed).toFixed(2)));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasStarted, isPlaying, playbackSpeed, servers, serverIdx]);

  const handleStartStream = () => {
    setLoadingStream(true);
    setHasStarted(true);
    setIsPlaying(true);
    if (countedRef.current !== `${item.id}-${activeEpisode?.id || 'm'}`) {
      countedRef.current = `${item.id}-${activeEpisode?.id || 'm'}`;
      onIncrementViews(item.id);
    }
    setTimeout(() => setLoadingStream(false), 450);
  };

  const handleServerChange = (idx: number) => {
    setServerIdx(idx);
    setLoadingStream(true);
    setHasStarted(true);
    setTimeout(() => setLoadingStream(false), 380);
  };

  const handleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const categoryMeta =
    CATEGORIES.find((c) => c.id === item.categoryId) || CATEGORIES[0];

  const activeEpisodesSorted = useMemo(() => {
    const seasonRef = activeRouteSeason || currentSeason;
    if (!seasonRef) return [];
    return [...seasonRef.episodes].sort(
      (a, b) => a.episodeNumber - b.episodeNumber
    );
  }, [activeRouteSeason, currentSeason]);

  const gridEpisodesSorted = useMemo(() => {
    if (!currentSeason) return [];
    return [...currentSeason.episodes]
      .sort((a, b) => a.episodeNumber - b.episodeNumber)
      .filter((ep) => !epSearch.trim() || String(ep.episodeNumber).includes(epSearch.trim()));
  }, [currentSeason, epSearch]);

  const currentEpIndex = activeEpisode
    ? activeEpisodesSorted.findIndex((e) => e.id === activeEpisode.id)
    : -1;
  const prevEp = currentEpIndex > 0 ? activeEpisodesSorted[currentEpIndex - 1] : null;
  const nextEp =
    currentEpIndex >= 0 && currentEpIndex < activeEpisodesSorted.length - 1
      ? activeEpisodesSorted[currentEpIndex + 1]
      : null;

  const firstEpNum = activeEpisodesSorted[0]?.episodeNumber ?? 1;

  const similarItems = useMemo(
    () =>
      allItems
        .filter((x) => x.id !== item.id && x.categoryId === item.categoryId)
        .slice(0, 6),
    [allItems, item.id, item.categoryId]
  );

  const activeServer = servers[serverIdx] || servers[0];
  const saved = isSavedInList(item.id);
  const rawBackdrop = item.backdropUrl || item.posterUrl;
  const backdrop = rawBackdrop && !backdropFailed ? (backdropMirror ? `https://wsrv.nl/?url=${encodeURIComponent(rawBackdrop)}&w=1000&output=webp` : rawBackdrop) : '';

  const formatTime = (pct: number) => {
    const totalSeconds = Math.floor((pct / 100) * 5400);
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${String(mins).padStart(2, '0')}:${String(
      secs
    ).padStart(2, '0')}`;
  };

  const renderVideoPlayer = () => (
    <div className={`w-full ${theaterMode ? 'max-w-none' : ''}`}>
      {/* Exact B3 Server Selector Box */}
      <div className="mb-3 p-3.5 sm:p-4 rounded-2xl bg-[#101016] border border-zinc-800/90 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-zinc-800/70">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-2 h-2 rounded-full bg-[#dc2626]" />
            <span className="text-xs sm:text-sm font-bold text-zinc-200">
              سيرفرات المشاهدة:
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isEpisodeWatchMode && prevEp && activeRouteSeason && (
              <a
                href={buildWatchPath(
                  item,
                  true,
                  activeRouteSeason.seasonNumber,
                  prevEp.episodeNumber
                )}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectEpisode(
                    item,
                    prevEp.episodeNumber,
                    activeRouteSeason.seasonNumber
                  );
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white text-xs font-bold transition-all cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>الحلقة السابقة</span>
              </a>
            )}

            {isEpisodeWatchMode && nextEp && activeRouteSeason && (
              <a
                href={buildWatchPath(
                  item,
                  true,
                  activeRouteSeason.seasonNumber,
                  nextEp.episodeNumber
                )}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectEpisode(
                    item,
                    nextEp.episodeNumber,
                    activeRouteSeason.seasonNumber
                  );
                }}
                className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <span>الحلقة التالية</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setTheaterMode((v) => !v)}
              className={`p-2 rounded-xl border transition-colors text-xs font-bold flex items-center gap-1 cursor-pointer ${
                theaterMode
                  ? 'bg-[#881337]/40 border-[#9F1239] text-rose-200'
                  : 'bg-[#161620] border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
              title={theaterMode ? 'الوضع العادي' : 'وضع المسرح'}
            >
              <Tv className="w-4 h-4" />
              <span className="hidden md:inline">
                {theaterMode ? 'وضع عادي' : 'مسرح'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="p-2 rounded-xl bg-[#161620] border border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              title="ملء الشاشة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exact B3 Server Buttons Row */}
        <div className="flex flex-wrap items-center gap-2.5">
          {servers.map((srv, idx) => {
            const active = serverIdx === idx;
            const label = `سيرفر ${idx + 1}`;
            const activeStyle =
              idx === 0
                ? 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] border-rose-400/80 text-white shadow-lg shadow-red-950/60 ring-1 ring-rose-400/30 scale-[1.02]'
                : idx === 1
                ? 'bg-gradient-to-r from-[#0284c7] to-[#1d4ed8] border-sky-400/80 text-white shadow-lg shadow-sky-950/60 ring-1 ring-sky-400/30 scale-[1.02]'
                : 'bg-gradient-to-r from-[#7c3aed] to-[#5b21b6] border-violet-400/80 text-white shadow-lg shadow-violet-950/60 scale-[1.02]';
            const inactiveStyle =
              idx === 0
                ? 'bg-[#171722] border-zinc-700/90 text-zinc-200 hover:border-red-500/75 hover:bg-[#241218] hover:text-white'
                : idx === 1
                ? 'bg-[#171722] border-zinc-700/90 text-zinc-200 hover:border-sky-500/75 hover:bg-[#111d2d] hover:text-white'
                : 'bg-[#171722] border-zinc-700/90 text-zinc-200 hover:border-violet-500/75 hover:bg-[#1a152a] hover:text-white';
            const dotStyle = active
              ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]'
              : idx === 0
              ? 'bg-red-500'
              : idx === 1
              ? 'bg-sky-400'
              : 'bg-violet-400';

            return (
              <button
                key={srv.id || idx}
                type="button"
                onClick={() => handleServerChange(idx)}
                title={label}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-[13px] font-extrabold transition-all duration-200 active:scale-95 cursor-pointer ${
                  active ? activeStyle : inactiveStyle
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 transition-all ${dotStyle}`} />
                <Server className="w-3.5 h-3.5 shrink-0 opacity-90" />
                <span>{label}</span>
              </button>
            );
          })}

          <a
            href={
              item.downloadUrl && !item.downloadUrl.startsWith('#')
                ? item.downloadUrl
                : adSettings?.smartlinkUrl?.trim() ||
                  'https://directyp.org/4/0f735a685f6c376fa4985d3bdc2c7b33'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-500/60 bg-emerald-950/50 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-bold transition-all shadow-sm active:scale-95"
            title="تحميل سريع بجودة عالية"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {item.downloadUrl && !item.downloadUrl.startsWith('#')
                ? 'تحميل مباشر'
                : 'تحميل سريع FHD'}
            </span>
          </a>
        </div>
      </div>

      {/* Video Player Frame */}
      <div
        ref={playerContainerRef}
        className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-zinc-800"
      >
        {!hasStarted ? (
          <button
            type="button"
            onClick={handleStartStream}
            className="group relative w-full h-full flex flex-col items-center justify-center text-center overflow-hidden bg-[#08080c] cursor-pointer focus:outline-none"
          >
            {backdrop && (
              <img
                src={backdrop}
                alt={combined}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/60 to-[#060608]/40" />

            <div className="relative z-10 flex flex-col items-center gap-4 px-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-r from-[#dc2626] to-[#881337] text-white flex items-center justify-center shadow-2xl ring-4 ring-rose-500/30 group-hover:scale-110 group-active:scale-95 transition-all duration-200">
                <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-current ml-0.5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-black text-white drop-shadow">
                  اضغط لبدء المشاهدة الآن (1080p FHD)
                </p>
                <p className="text-[11px] sm:text-xs text-rose-200/90 font-medium">
                  سيرفر {serverIdx + 1} · جودة عالية{' '}
                  {activeServer?.quality || item.quality || '1080p FHD'} · بث مباشر سريع
                </p>
              </div>
            </div>
          </button>
        ) : (
          <>
            {loadingStream && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 pointer-events-none">
                <div className="w-10 h-10 border-4 border-[#881337]/30 border-t-[#dc2626] rounded-full animate-spin mb-3" />
                <span className="text-sm text-rose-200 font-medium">
                  جاري تشغيل سيرفر {serverIdx + 1}...
                </span>
              </div>
            )}

            {!activeServer || servers.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#09090d] text-center px-6 gap-2">
                <Server className="w-10 h-10 text-zinc-500" />
                <p className="text-sm font-bold text-white">لا تتوفر سيرفرات عاملة حالياً</p>
                <p className="text-xs text-zinc-400">سيتم تحديث سيرفر المشاهدة قريباً.</p>
              </div>
            ) : activeServer.type === 'embed' && activeServer.url ? (
              <iframe
                key={activeServer.url}
                src={activeServer.url}
                title={`${combined} - سيرفر ${serverIdx + 1}`}
                loading="eager"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                referrerPolicy="no-referrer"
                onLoad={() => setLoadingStream(false)}
                className="w-full h-full border-0 bg-black"
              />
            ) : activeServer.type === 'video' && activeServer.url ? (
              <video
                key={activeServer.url}
                src={activeServer.url}
                controls
                autoPlay
                playsInline
                onLoadedData={() => setLoadingStream(false)}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="relative w-full h-full flex flex-col justify-between bg-[#060608] select-none">
                {backdrop && (
                  <img
                    src={backdrop}
                    alt={combined}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${
                      isPlaying ? 'opacity-55 scale-105' : 'opacity-35 scale-100'
                    }`}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/75 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4">
                  <div className="flex items-center gap-2.5 text-xs font-bold text-white/90">
                    <Film className="w-4 h-4 text-rose-400" />
                    <span>
                      {combined}
                      {isSeries && activeEpisode
                        ? ` — الحلقة ${activeEpisode.episodeNumber}`
                        : ''}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-rose-200 bg-[#881337]/75 px-2.5 py-0.5 rounded">
                    {activeServer.quality}
                  </span>
                </div>

                <div
                  onClick={() => setIsPlaying((p) => !p)}
                  className="relative z-10 flex-1 flex flex-col items-center justify-center cursor-pointer px-4 text-center"
                >
                  {!isPlaying && (
                    <div className="w-16 h-16 rounded-full bg-[#881337]/90 text-white flex items-center justify-center shadow-2xl mb-3">
                      <Play className="w-7 h-7 fill-current ml-0.5" />
                    </div>
                  )}
                  {subtitlesOn && (
                    <p className="mt-auto mb-3 max-w-xl px-4 py-1.5 rounded-lg bg-black/70 text-sm sm:text-base font-bold text-white shadow">
                      {isPlaying
                        ? `مشاهدة ممتعة على منصة EGYFLIX — سيرفر ${serverIdx + 1}`
                        : 'تم إيقاف العرض مؤقتاً — اضغط للاستمرار'}
                    </p>
                  )}
                </div>

                <div className="relative z-10 px-4 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-black/95 to-transparent space-y-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.1}
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    aria-label="شريط التقدم"
                    className="w-full accent-[#b91c1c] h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
                  />

                  <div className="flex items-center justify-between gap-3 text-xs text-zinc-200">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                      >
                        {isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>

                      <span className="font-mono tabular-nums text-zinc-300">
                        {formatTime(progress)} / 1:30:00
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubtitlesOn((s) => !s)}
                        className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          subtitlesOn
                            ? 'bg-[#881337] text-white'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        <Subtitles className="w-3.5 h-3.5" />
                        <span>الترجمة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPlaybackSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))
                        }
                        className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 font-mono text-[11px] font-bold cursor-pointer"
                      >
                        {playbackSpeed}x
                      </button>

                      <button
                        type="button"
                        onClick={handleFullscreen}
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        aria-label="ملء الشاشة"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Ad Slot under player (only appears when user configures ad code) */}
      <div className="mt-3">
        <PromoBanner
          variant="player"
          titleHint={combined}
          adSettings={adSettings}
        />
      </div>
    </div>
  );

  return (
    <article className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8">
      {/* Exact B3 Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
        <nav
          aria-label="مسار التنقل"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-400"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-rose-400" />
            <span>الرئيسية</span>
          </a>
          <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
          <a
            href={`/?tab=${categoryMeta.tab}`}
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory(categoryMeta.tab);
            }}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {categoryMeta.titleAr}
          </a>
          <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
          <a
            href={buildWatchPath(item, false)}
            onClick={(e) => {
              e.preventDefault();
              onOpenDetails(item);
            }}
            className={`transition-colors cursor-pointer ${
              isEpisodeWatchMode ? 'hover:text-white' : 'text-white font-bold'
            }`}
          >
            {combined}
          </a>
          {isEpisodeWatchMode && activeEpisode && (
            <>
              {seasons.length > 1 && activeRouteSeason && (
                <>
                  <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
                  <span className="text-zinc-300 font-semibold">
                    {activeRouteSeason.title}
                  </span>
                </>
              )}
              <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
              <span className="text-rose-300 font-bold">
                الحلقة {activeEpisode.episodeNumber}
              </span>
            </>
          )}
        </nav>

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onBackHome();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14141d] hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>العودة للرئيسية</span>
        </a>
      </div>

      {/* Exact B3 Mode A: Series Episode Watch Page */}
      {isEpisodeWatchMode && activeEpisode ? (
        <section className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#0e0e14] border border-zinc-800/90 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white font-black">
                    {isAnimation ? 'مسلسل أنيميشن · Animation' : 'مسلسل أجنبي'}
                  </span>
                  {activeRouteSeason && (
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#161620] border border-zinc-700 text-rose-300 font-semibold">
                      {activeRouteSeason.title}
                    </span>
                  )}
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-white text-[#881337] font-black font-mono">
                    الحلقة {activeEpisode.episodeNumber}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug space-y-1">
                  <span dir="ltr" className="block text-right">
                    {english}
                  </span>
                  <span className="block text-base sm:text-xl font-extrabold text-rose-200">
                    {arabic ? `${arabic} · ` : ''}
                    {seasons.length > 1 && activeRouteSeason
                      ? `${activeRouteSeason.title} `
                      : ''}
                    الحلقة {activeEpisode.episodeNumber}
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-zinc-400">
                  {activeEpisode.title} · جودة {item.quality} ·{' '}
                  {item.views.toLocaleString('ar-EG')} مشاهدة
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white text-xs font-bold transition-all cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">تم نسخ رابط الحلقة</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-rose-400" />
                      <span>مشاركة رابط الحلقة</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleList(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    saved
                      ? 'bg-[#2b0913] border-[#881337] text-rose-200'
                      : 'bg-[#161620] border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {saved ? (
                    <Check className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>{saved ? 'في قائمتي' : 'حفظ لقائمتي'}</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            {renderVideoPlayer()}

            {nextEp && activeRouteSeason && (
              <div className="mt-4 p-4 rounded-2xl bg-gradient-to-l from-[#1c070e] via-[#120b12] to-[#101016] border border-[#881337]/60 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="space-y-0.5 text-center sm:text-right">
                  <p className="text-[11px] font-bold text-rose-400">
                    متابعة المشاهدة بدون تقطيع
                  </p>
                  <p className="text-sm font-black text-white">
                    الحلقة التالية جاهزة: {combined} — الحلقة {nextEp.episodeNumber}
                  </p>
                </div>

                <a
                  href={buildWatchPath(
                    item,
                    true,
                    activeRouteSeason.seasonNumber,
                    nextEp.episodeNumber
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectEpisode(
                      item,
                      nextEp.episodeNumber,
                      activeRouteSeason.seasonNumber
                    );
                  }}
                  className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#dc2626] to-[#881337] hover:from-[#ef4444] hover:to-[#9F1239] text-white text-xs sm:text-sm font-black shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>تشغيل الحلقة {nextEp.episodeNumber} الآن</span>
                </a>
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#0e0e14] border border-zinc-800/80 flex flex-col sm:flex-row gap-5 items-start">
            <button
              type="button"
              onClick={() => onOpenDetails(item)}
              className="shrink-0 w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden border border-zinc-700/80 shadow-md bg-[#161620] cursor-pointer"
            >
              <PosterArtwork item={item} alt={combined} eager />
            </button>

            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{item.rating.toFixed(1)}</span>
                </span>
                <span>·</span>
                <span className="text-white font-semibold">{item.year}</span>
                {item.genres.map((g) => (
                  <span
                    key={g}
                    className="px-2 py-0.5 rounded bg-[#161620] border border-zinc-800 text-zinc-300"
                  >
                    {g}
                  </span>
                ))}
              </div>
              <h2 className="text-sm font-bold text-rose-300">قصة المسلسل والحلقة</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {activeEpisode.description || item.synopsis}
              </p>
              {item.cast.length > 0 && (
                <p className="text-xs text-zinc-400 pt-1">
                  <span className="font-bold text-zinc-200 ml-1.5">طاقم العمل:</span>
                  {item.cast.join('، ')}
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* Exact B3 Mode B: Movie Page OR Series Overview Page */
        <section className="space-y-6">
          <div className="relative rounded-2xl overflow-hidden bg-[#0e0e14] border border-zinc-800 shadow-2xl">
            <div className="relative w-full h-60 sm:h-80 md:h-96 bg-[#08080b] overflow-hidden" style={{ background: `radial-gradient(circle at 50% 28%, ${item.posterTheme.accent}55 0%, ${item.posterTheme.bgFrom} 55%, #0e0e14 100%)` }}>
              {backdrop && (
                <img
                  src={backdrop}
                  alt={combined}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    if (e.currentTarget.naturalWidth === 0) {
                      if (!backdropMirror && rawBackdrop && !rawBackdrop.includes('wsrv.nl')) {
                        setBackdropMirror(true);
                      } else {
                        setBackdropFailed(true);
                      }
                    }
                  }}
                  onError={() => {
                    if (!backdropMirror && rawBackdrop && !rawBackdrop.includes('wsrv.nl')) {
                      setBackdropMirror(true);
                    } else {
                      setBackdropFailed(true);
                    }
                  }}
                  className="w-full h-full object-cover object-[center_18%] brightness-[0.88] contrast-[1.06] transition-all duration-300"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e14] via-[#0e0e14]/35 to-black/10 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0e0e14]/65 via-transparent to-transparent pointer-events-none" />
            </div>

            <div className="relative z-10 px-4 sm:px-8 pb-6 sm:pb-8 -mt-14 sm:-mt-28 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
              <div className="w-28 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border-2 border-zinc-700/80 shadow-2xl bg-[#14141c] shrink-0">
                <PosterArtwork item={item} alt={combined} eager />
              </div>

              <div className="flex-1 pt-1 sm:pt-12 space-y-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white font-black">
                    {isAnimation
                      ? isSeries
                        ? 'مسلسل أنيميشن · Animation'
                        : 'فيلم أنيميشن · Animation'
                      : isSeries
                      ? 'مسلسل أجنبي'
                      : 'فيلم أجنبي'}
                  </span>
                  {isSeries && activeEpisode && (
                    <div className="flex items-center shadow-md rounded-md overflow-hidden border border-red-500/80">
                      <span className="bg-red-600 text-white text-xs font-black px-2 py-0.5">
                        الحلقة
                      </span>
                      <span className="bg-white text-red-700 text-xs font-black font-mono px-2 py-0.5">
                        {activeEpisode.episodeNumber}
                      </span>
                    </div>
                  )}
                  {item.isExclusive && (
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#2a0812] border border-[#881337] text-rose-200 font-bold">
                      حصري على ايجي فليكس
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-white leading-snug">
                  {isSeries
                    ? `مشاهدة مسلسل ${combined} (${item.year}) الأجنبي كامل مترجم`
                    : `مشاهدة فيلم ${combined} (${item.year}) الأجنبي مترجم HD`}
                </h1>

                {item.originalTitle && (
                  <p className="text-xs sm:text-sm text-zinc-400 font-mono" dir="ltr">
                    {item.originalTitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-300 font-medium">
                  <span className="flex items-center gap-1 text-amber-400 font-bold">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span className="tabular-nums">{item.rating.toFixed(1)} / 10</span>
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span className="tabular-nums text-white font-semibold">{item.year}</span>
                  <span className="text-zinc-600">·</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs">
                    +16
                  </span>
                  {item.duration && (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span>{item.duration}</span>
                    </>
                  )}
                  <span className="text-zinc-600">·</span>
                  <span className="flex items-center gap-1 text-rose-300 font-medium">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{item.views.toLocaleString('ar-EG')} مشاهدة</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.genres.map((g) => (
                    <span
                      key={g}
                      className="text-xs px-3 py-1 rounded-lg bg-[#161620] border border-zinc-700/80 text-zinc-200"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <p className="text-sm md:text-base text-zinc-300 leading-relaxed max-w-3xl">
                  {item.synopsis}
                </p>

                {item.cast.length > 0 && (
                  <p className="text-xs text-zinc-400">
                    <span className="font-bold text-zinc-200 ml-1.5">طاقم العمل:</span>
                    {item.cast.join('، ')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {!isSeries ? (
                    <button
                      type="button"
                      onClick={() => {
                        setHasStarted(true);
                        moviePlayerSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white font-black text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                      <span>مشاهدة الفيلم الآن</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEpisode(
                          item,
                          firstEpNum,
                          activeRouteSeason?.seasonNumber || seasons[0]?.seasonNumber
                        )
                      }
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white font-black text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                      <span>مشاهدة الحلقة {firstEpNum} الآن</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleList(item.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      saved
                        ? 'bg-[#2b0913] border-[#881337] text-rose-200'
                        : 'bg-[#161620] border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {saved ? (
                      <Check className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>{saved ? 'في قائمتي' : 'إضافة لقائمتي'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-bold transition-all cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">تم نسخ الرابط</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-rose-400" />
                        <span>مشاركة الرابط</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {!isSeries && (
            <div ref={moviePlayerSectionRef} id="movie-player-section" className="space-y-3 pt-2">
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-rose-400 fill-current" />
                <h2 className="text-lg sm:text-xl font-black text-white">
                  مشغل فيلم {combined} مباشرة أون لاين
                </h2>
              </div>
              {renderVideoPlayer()}
            </div>
          )}
        </section>
      )}

      {/* Episodes Ad Slot (only renders when configured) */}
      <PromoBanner
        variant="episodes"
        titleHint={combined}
        adSettings={adSettings}
      />

      {/* Exact B3 Episodes Grid Section */}
      {isSeries && currentSeason && (
        <section className="p-5 sm:p-6 rounded-2xl bg-[#0e0e14] border border-zinc-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-rose-400" />
              <h2 className="text-lg sm:text-xl font-black text-white">
                {isEpisodeWatchMode
                  ? `جميع حلقات مسلسل ${combined}`
                  : `حلقات مسلسل ${combined}`}
              </h2>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#2a0812] text-rose-200 border border-[#881337]">
                {currentSeason.episodes.length} حلقة
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {currentSeason.episodes.length > 20 && (
                <input
                  type="number"
                  min={1}
                  value={epSearch}
                  onChange={(e) => setEpSearch(e.target.value)}
                  placeholder="ابحث برقم الحلقة..."
                  className="w-36 bg-[#161620] border border-zinc-700 focus:border-[#b91c1c] rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none"
                />
              )}

              {seasons.length > 1 && (
                <select
                  value={currentSeason.id}
                  onChange={(e) => {
                    const idx = seasons.findIndex((s) => s.id === e.target.value);
                    if (idx >= 0) setSelectedSeasonIdx(idx);
                  }}
                  className="bg-[#161620] border border-zinc-700 text-rose-200 text-xs font-bold rounded-xl px-3.5 py-2 focus:outline-none cursor-pointer"
                >
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.episodes?.length || 0} حلقة)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {gridEpisodesSorted.map((ep) => {
              const isCurrent =
                isEpisodeWatchMode &&
                activeEpisode?.episodeNumber === ep.episodeNumber &&
                activeRouteSeason?.seasonNumber === currentSeason.seasonNumber;
              const epHref = buildWatchPath(
                item,
                true,
                currentSeason.seasonNumber,
                ep.episodeNumber
              );
              return (
                <a
                  key={ep.id}
                  href={epHref}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectEpisode(
                      item,
                      ep.episodeNumber,
                      currentSeason.seasonNumber
                    );
                  }}
                  title={`مشاهدة مسلسل ${combined} الحلقة ${ep.episodeNumber} مترجمة HD كاملة`}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 group cursor-pointer ${
                    isCurrent
                      ? 'bg-gradient-to-r from-[#b91c1c] to-[#881337] border-rose-300 text-white shadow-lg scale-[1.03]'
                      : 'bg-[#161620] hover:bg-[#881337]/90 border-zinc-700/80 hover:border-[#b91c1c] text-zinc-200 hover:text-white'
                  }`}
                >
                  <span className="text-[11px] opacity-80 font-medium">الحلقة</span>
                  <span className="text-xl font-black font-mono leading-tight mt-0.5 tabular-nums">
                    {ep.episodeNumber}
                  </span>
                  <span className="mt-1.5 text-[10px] px-2 py-0.5 rounded bg-black/30 text-rose-200 flex items-center gap-1">
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>{isCurrent ? 'قيد التشغيل' : 'مشاهدة'}</span>
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Exact B3 Similar Works Section */}
      {similarItems.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-black text-white">
              أعمال أجنبية مشابهة قد تعجبك
            </h2>
            <a
              href={`/?tab=${categoryMeta.tab}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory(categoryMeta.tab);
              }}
              className="text-xs text-rose-300 hover:text-white font-semibold transition-colors cursor-pointer"
            >
              عرض المزيد في {categoryMeta.titleAr}
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {similarItems.map((rel) => (
              <MediaCard
                key={rel.id}
                item={rel}
                onPlay={onPlayItem}
                onOpenDetails={onOpenDetails}
                isSavedInList={isSavedInList(rel.id)}
                onToggleList={onToggleList}
              />
            ))}
          </div>
        </section>
      )}

      {/* Download Modal */}
      {downloadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0e0e14] border border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                روابط التحميل المباشر — {combined}
              </h3>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {[
                { label: 'جودة 1080p FHD (الأصلية)', size: '1.4 GB' },
                { label: 'جودة 720p HD (متوسطة)', size: '780 MB' },
                { label: 'جودة 480p SD (سريعة للجوال)', size: '410 MB' },
              ].map((q) => (
                <div
                  key={q.label}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#161620] border border-zinc-800"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{q.label}</p>
                    <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {q.size}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        activeEpisode?.downloadUrl &&
                        !activeEpisode.downloadUrl.startsWith('#')
                      ) {
                        window.open(activeEpisode.downloadUrl, '_blank');
                      } else if (
                        item.downloadUrl &&
                        !item.downloadUrl.startsWith('#')
                      ) {
                        window.open(item.downloadUrl, '_blank');
                      } else {
                        handleCopyShare();
                      }
                      setDownloadModalOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>تجهيز الرابط</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
