import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Home,
  Maximize2,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  Share2,
  ShieldCheck,
  Star,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { MediaItem, NavTab, StreamServer } from '../types/media';
import { MediaCard } from './MediaCard';
import { PosterArtwork } from './PosterArtwork';
import { PromoBanner } from './PromoBanner';

interface WatchViewProps {
  item: MediaItem;
  allItems: MediaItem[];
  initialSeasonNumber?: number | null;
  initialEpisodeNumber: number | null;
  autoplay: boolean;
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

  const servers: StreamServer[] = useMemo(() => {
    if (isSeries && activeEpisode?.servers?.length) return activeEpisode.servers;
    if (item.servers?.length) return item.servers;
    return [
      { id: 'def-1', name: 'سيرفر 1', quality: '1080p FHD', url: '', type: 'cinema' },
      { id: 'def-2', name: 'سيرفر 2', quality: '1080p HD', url: '', type: 'cinema' },
    ];
  }, [isSeries, activeEpisode, item.servers]);

  const [serverIdx, setServerIdx] = useState(0);
  const [hasStarted, setHasStarted] = useState(autoplay);
  const [theaterMode, setTheaterMode] = useState(false);
  const [popupShield, setPopupShield] = useState(true);
  const [copied, setCopied] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(14);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [loadingStream, setLoadingStream] = useState(false);

  const playerContainerRef = useRef<HTMLDivElement>(null);
  const countedRef = useRef<string | null>(null);

  useEffect(() => {
    setSelectedSeasonIdx(resolveSeasonIdx(initialSeasonNumber));
  }, [item.id, initialSeasonNumber]);

  useEffect(() => {
    setHasStarted(autoplay);
    setServerIdx(0);
    setProgress(12);
    setIsPlaying(true);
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
    return [...currentSeason.episodes].sort(
      (a, b) => a.episodeNumber - b.episodeNumber
    );
  }, [currentSeason]);

  const currentEpIndex = activeEpisode
    ? activeEpisodesSorted.findIndex((e) => e.id === activeEpisode.id)
    : -1;
  const prevEp = currentEpIndex > 0 ? activeEpisodesSorted[currentEpIndex - 1] : null;
  const nextEp =
    currentEpIndex >= 0 && currentEpIndex < activeEpisodesSorted.length - 1
      ? activeEpisodesSorted[currentEpIndex + 1]
      : null;

  const similarItems = useMemo(
    () =>
      allItems
        .filter((x) => x.id !== item.id && x.categoryId === item.categoryId)
        .slice(0, 6),
    [allItems, item.id, item.categoryId]
  );

  const activeServer = servers[serverIdx] || servers[0];
  const saved = isSavedInList(item.id);

  const formatTime = (pct: number) => {
    const totalSeconds = Math.floor((pct / 100) * 5400);
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${String(mins).padStart(2, '0')}:${String(
      secs
    ).padStart(2, '0')}`;
  };

  return (
    <article className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8">
      {/* Breadcrumb Bar matching B3 */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
        <nav
          aria-label="مسار التنقل"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-400"
        >
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-rose-400" />
            <span>الرئيسية</span>
          </button>
          <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
          <button
            type="button"
            onClick={() => onSelectCategory(categoryMeta.tab)}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {categoryMeta.titleAr}
          </button>
          <ChevronLeft className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-white font-bold">{item.title}</span>
          {isSeries && activeEpisode && (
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

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14141d] hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>العودة للرئيسية</span>
        </button>
      </div>

      {/* Watch Title Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white font-black">
            {isSeries ? 'مسلسل أجنبي' : 'فيلم أجنبي'}
          </span>
          {isSeries && seasons.length > 1 && activeRouteSeason && (
            <span className="px-2.5 py-0.5 rounded-md bg-[#1f1017] border border-[#881337]/70 text-rose-200 font-black">
              {activeRouteSeason.title}
            </span>
          )}
          {isSeries && activeEpisode && (
            <span className="px-2.5 py-0.5 rounded-md bg-white text-[#881337] font-black font-mono">
              الحلقة {activeEpisode.episodeNumber}
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-md bg-[#161620] border border-zinc-700 text-zinc-300 font-mono">
            {item.quality}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug">
          {isSeries && activeEpisode
            ? `مشاهدة مسلسل ${item.title} ${
                seasons.length > 1 && activeRouteSeason ? `${activeRouteSeason.title} ` : ''
              }الحلقة ${activeEpisode.episodeNumber} مترجمة HD`
            : `مشاهدة فيلم ${item.title} مترجم كامل HD`}
        </h1>
      </div>

      {/* Player Controls & Server Bar matching B3 */}
      <section className="space-y-3">
        <div className="bg-[#0e0e14] border border-zinc-800/80 rounded-2xl p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#dc2626]" />
              <span className="text-xs sm:text-sm font-bold text-zinc-200">
                سيرفرات المشاهدة (بدون إعلانات مزعجة):
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {prevEp && activeRouteSeason && (
                <button
                  type="button"
                  onClick={() =>
                    onSelectEpisode(
                      item,
                      prevEp.episodeNumber,
                      activeRouteSeason.seasonNumber
                    )
                  }
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white transition-all cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>الحلقة السابقة</span>
                </button>
              )}

              {nextEp && activeRouteSeason && (
                <button
                  type="button"
                  onClick={() =>
                    onSelectEpisode(
                      item,
                      nextEp.episodeNumber,
                      activeRouteSeason.seasonNumber
                    )
                  }
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <span>الحلقة التالية</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setPopupShield((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  popupShield
                    ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                    : 'bg-[#161620] border-zinc-700 text-zinc-400 hover:text-white'
                }`}
                title="منع النوافذ المنبثقة وإعلانات التحويل داخل المشغل"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {popupShield ? 'حماية النوافذ مفعلة' : 'حماية النوافذ متوقفة'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTheaterMode((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  theaterMode
                    ? 'bg-[#2b0913] border-[#9F1239] text-rose-200'
                    : 'bg-[#161620] border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
                title={theaterMode ? 'الوضع العادي' : 'وضع المسرح'}
              >
                <MonitorPlay className="w-4 h-4" />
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

          <div className="flex flex-wrap items-center gap-2.5">
            {servers.map((srv, idx) => {
              const active = idx === serverIdx;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => handleServerChange(idx)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] border-rose-400/80 text-white shadow-md'
                      : 'bg-[#161620] border-zinc-700 text-zinc-300 hover:text-white hover:border-[#9F1239]'
                  }`}
                >
                  {srv.name || `سيرفر ${idx + 1}`}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-600 border border-emerald-700/60 text-emerald-300 hover:text-white text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
              title="تحميل سريع بجودة عالية"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل سريع FHD</span>
            </button>
          </div>
        </div>

        {/* Video Frame */}
        <div
          ref={playerContainerRef}
          className={`relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl ${
            theaterMode ? 'max-h-[82vh]' : ''
          }`}
        >
          {!hasStarted ? (
            <button
              type="button"
              onClick={handleStartStream}
              className="relative w-full h-full flex flex-col items-center justify-center text-center overflow-hidden bg-[#08080c] cursor-pointer group focus:outline-none"
            >
              {(item.backdropUrl || item.posterUrl) && (
                <img
                  src={item.backdropUrl || item.posterUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/60 to-[#060608]/40" />

              <div className="relative z-10 flex flex-col items-center gap-4 px-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white flex items-center justify-center shadow-[0_0_40px_rgba(155,17,30,0.65)] group-hover:scale-110 transition-transform">
                  <Play className="w-8 h-8 fill-current ml-1" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-black text-white drop-shadow">
                    اضغط لبدء المشاهدة الآن (1080p FHD)
                  </p>
                  <p className="text-[11px] sm:text-xs text-rose-200/90 font-medium">
                    سيرفر {serverIdx + 1} · جودة عالية 1080p FHD · بث مباشر سريع
                  </p>
                </div>
              </div>
            </button>
          ) : loadingStream ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#08080c] gap-3">
              <div className="w-10 h-10 border-4 border-[#dc2626] border-t-transparent rounded-full animate-spin mb-1" />
              <span className="text-sm text-rose-200 font-medium">
                جاري تحميل البث...
              </span>
            </div>
          ) : activeServer.type === 'embed' && activeServer.url ? (
            <iframe
              key={activeServer.url}
              src={activeServer.url}
              title={item.title}
              allowFullScreen
              referrerPolicy="no-referrer"
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              sandbox={
                popupShield && !activeServer.url.includes('vidmoly')
                  ? 'allow-scripts allow-same-origin allow-presentation allow-forms'
                  : undefined
              }
              className="w-full h-full border-0 bg-black"
            />
          ) : activeServer.type === 'video' && activeServer.url ? (
            <video
              src={activeServer.url}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="relative w-full h-full flex flex-col justify-between bg-[#060608] select-none">
              {(item.backdropUrl || item.posterUrl) && (
                <img
                  src={item.backdropUrl || item.posterUrl}
                  alt={item.title}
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
                    {item.title}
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
        </div>

        {/* Exact B3 Player Banner Slot */}
        <div className="mt-3">
          <PromoBanner
            variant="player"
            titleHint={item.title}
            onAction={() => setDownloadModalOpen(true)}
          />
        </div>
      </section>

      {/* Seasons & Episodes Section */}
      {isSeries && seasons.length > 0 && (
        <section className="bg-[#0e0e14] border border-zinc-800/80 rounded-2xl p-4 sm:p-6 space-y-5">
          <PromoBanner
            variant="episodes"
            titleHint={item.title}
            onAction={() => setDownloadModalOpen(true)}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-black text-white">
              حلقات مسلسل {item.title}
            </h2>
            <div className="flex flex-wrap gap-2">
              {seasons.map((season, idx) => (
                <button
                  key={season.id}
                  type="button"
                  onClick={() => setSelectedSeasonIdx(idx)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    idx === selectedSeasonIdx
                      ? 'bg-[#881337] border-[#9B111E] text-white'
                      : 'bg-[#161620] border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {season.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8 gap-2.5">
            {gridEpisodesSorted.map((ep) => {
              const isCurrent =
                activeEpisode?.episodeNumber === ep.episodeNumber &&
                activeRouteSeason?.seasonNumber === currentSeason?.seasonNumber;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() =>
                    onSelectEpisode(
                      item,
                      ep.episodeNumber,
                      currentSeason?.seasonNumber
                    )
                  }
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                    isCurrent
                      ? 'bg-gradient-to-r from-[#b91c1c] to-[#881337] border-rose-400/70 text-white shadow-md'
                      : 'bg-[#14141d] hover:bg-[#1b1b26] border-zinc-800 hover:border-[#9B111E]/70 text-zinc-300 hover:text-white'
                  }`}
                >
                  الحلقة {ep.episodeNumber}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Media Details Panel */}
      <section className="bg-[#0e0e14] border border-zinc-800/80 rounded-2xl p-5 sm:p-7 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-start">
        <div className="aspect-[2/3] w-44 sm:w-48 mx-auto md:w-full rounded-xl overflow-hidden border border-zinc-800">
          <PosterArtwork item={item} alt={item.title} eager />
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                {item.title}
              </h2>
              <p className="text-xs font-egyflix-logo uppercase tracking-wider text-zinc-400 mt-1">
                {item.originalTitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleList(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  saved
                    ? 'bg-[#881337]/40 border-[#9B111E] text-rose-200'
                    : 'bg-[#161620] hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                }`}
              >
                {saved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{saved ? 'محفوظ في قائمتي' : 'أضف لقائمتي'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShare}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>مشاركة</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300 font-semibold">
            <span className="inline-flex items-center gap-1 text-amber-400 font-mono tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {item.rating.toFixed(1)}
            </span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono tabular-nums">{item.year}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{item.country}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{item.genres.join(' · ')}</span>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">{item.synopsis}</p>

          {item.cast.length > 0 && (
            <div className="pt-2 border-t border-zinc-800/80 text-xs text-zinc-400">
              <span className="font-bold text-zinc-200 ml-2">طاقم العمل:</span>
              <span>{item.cast.join('، ')}</span>
            </div>
          )}
        </div>
      </section>

      {/* Similar Works matching B3 */}
      {similarItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-white">أعمال مشابهة قد تعجبك</h2>
            <button
              type="button"
              onClick={() => onSelectCategory(categoryMeta.tab)}
              className="text-xs text-rose-300 hover:text-white font-semibold transition-colors cursor-pointer"
            >
              عرض المزيد في {categoryMeta.titleAr}
            </button>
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
                روابط التحميل المباشر — {item.title}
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
