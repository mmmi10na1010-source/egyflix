import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Bookmark, Film } from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { CategoryRow } from './components/CategoryRow';
import { CategoryStrip } from './components/CategoryStrip';
import { EgyflixLogo } from './components/EgyflixLogo';
import { EpisodesRow } from './components/EpisodesRow';
import { HeroBanner } from './components/HeroBanner';
import { MediaCard } from './components/MediaCard';
import { Navbar } from './components/Navbar';
import { PromoBanner } from './components/PromoBanner';
import { SplashIntro } from './components/SplashIntro';
import { TrendingRow } from './components/TrendingRow';
import { WatchView } from './components/WatchView';
import { CATEGORIES, INITIAL_CATALOG } from './data/catalog';
import { auth, isAnyAdminSession, logoutPasswordAdmin } from './firebase';
import {
  CloudMediaOverride,
  fetchCatalogOverridesOnce,
  fetchSiteAdSettingsOnce,
  mergeCatalogWithOverrides,
  subscribeCatalogOverrides,
  subscribeSiteAdSettings,
} from './services/catalogSync';
import { AdSettings, MediaItem, NavTab } from './types/media';
import { buildWatchPath, updateSeoMetadata } from './utils/seo';

const STORAGE_OVERRIDES_CACHE_KEY = 'egyflix_b4_cloud_overrides_v2';
const STORAGE_VIEWS_KEY = 'egyflix_b4_views_v1';
const STORAGE_MYLIST_KEY = 'egyflix_b4_mylist_v1';
const STORAGE_ADS_KEY = 'egyflix_b4_ads_v2';

const DEFAULT_AD_SETTINGS: AdSettings = {
  isEnabled: true,
  headerScript: '',
  homeBannerHtml: '',
  playerBannerHtml: '',
  episodesBannerHtml: '',
  smartlinkUrl: 'https://directyp.org/4/0f735a685f6c376fa4985d3bdc2c7b33',
};

const VALID_TABS: NavTab[] = [
  'home',
  'marvel',
  'horror',
  'cartoons',
  'action',
  'drama',
  'scifi',
  'movies',
  'series',
  'mylist',
];

interface ViewRoute {
  mode: 'home' | 'watch' | 'notfound';
  tab: NavTab;
  itemId: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  autoplay: boolean;
}

function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىيئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ڤ/g, 'ف')
    .replace(/پ/g, 'ب')
    .replace(/گ/g, 'ك')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRouteFromLocation(): { route: ViewRoute; search: string } {
  if (typeof window === 'undefined') {
    return {
      route: {
        mode: 'home',
        tab: 'home',
        itemId: null,
        seasonNumber: null,
        episodeNumber: null,
        autoplay: false,
      },
      search: '',
    };
  }

  const pathname = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  const search = params.get('search') || '';
  const watchParam = params.get('watch');
  const epParam = params.get('ep');
  const sParam = params.get('s');
  const tabParam = params.get('tab');

  if (watchParam) {
    return {
      route: {
        mode: 'watch',
        tab: 'home',
        itemId: decodeURIComponent(watchParam),
        seasonNumber: sParam ? Number(sParam) : null,
        episodeNumber: epParam ? Number(epParam) : null,
        autoplay: Boolean(epParam),
      },
      search: '',
    };
  }

  const tab: NavTab =
    tabParam && VALID_TABS.includes(tabParam as NavTab) ? (tabParam as NavTab) : 'home';

  const watchMatch = pathname.match(
    /^\/watch\/([^/]+)(?:\/(?:(play)|s\/(\d+)\/ep\/(\d+)|ep\/(\d+)))?\/?$/
  );

  if (watchMatch) {
    const itemId = decodeURIComponent(watchMatch[1]);
    const isPlay = Boolean(watchMatch[2]);
    const seasonNum = watchMatch[3] ? Number(watchMatch[3]) : null;
    const epNumStr = watchMatch[4] || watchMatch[5];
    const epNum = epNumStr ? Number(epNumStr) : null;

    return {
      route: {
        mode: 'watch',
        tab: 'home',
        itemId,
        seasonNumber: seasonNum,
        episodeNumber: epNum,
        autoplay: isPlay || epNum !== null,
      },
      search: '',
    };
  }

  const isHomePath = pathname === '/' || pathname === '/index.html';
  const isInvalidTab = Boolean(tabParam && !VALID_TABS.includes(tabParam as NavTab));
  if (!isHomePath || isInvalidTab) {
    return {
      route: {
        mode: 'notfound',
        tab: 'home',
        itemId: null,
        seasonNumber: null,
        episodeNumber: null,
        autoplay: false,
      },
      search: '',
    };
  }

  return {
    route: {
      mode: 'home',
      tab,
      itemId: null,
      seasonNumber: null,
      episodeNumber: null,
      autoplay: false,
    },
    search,
  };
}

export default function App() {
  const [cloudOverrides, setCloudOverrides] = useState<Map<string, CloudMediaOverride>>(() => {
    const map = new Map<string, CloudMediaOverride>();
    try {
      const cached = localStorage.getItem(STORAGE_OVERRIDES_CACHE_KEY);
      if (cached) {
        const arr = JSON.parse(cached) as CloudMediaOverride[];
        if (Array.isArray(arr)) {
          for (const entry of arr) {
            if (entry && entry.id) map.set(entry.id, entry);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    return map;
  });

  const [viewOverrides, setViewOverrides] = useState<Record<string, number>>(() => {
    try {
      const savedViews = localStorage.getItem(STORAGE_VIEWS_KEY);
      if (savedViews) {
        const parsed = JSON.parse(savedViews);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });

  const items = useMemo(() => {
    const merged = mergeCatalogWithOverrides(INITIAL_CATALOG, cloudOverrides);
    return merged.map((item) =>
      typeof viewOverrides[item.id] === 'number' && viewOverrides[item.id] > item.views
        ? { ...item, views: viewOverrides[item.id] }
        : item
    );
  }, [cloudOverrides, viewOverrides]);

  const overrideIds = useMemo(
    () => Array.from(cloudOverrides.keys()),
    [cloudOverrides]
  );

  const [myList, setMyList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MYLIST_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [adSettings, setAdSettings] = useState<AdSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ADS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_AD_SETTINGS, ...parsed };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_AD_SETTINGS;
  });

  const [isAdmin, setIsAdmin] = useState(() => isAnyAdminSession());

  const initialParsed = useMemo(() => parseRouteFromLocation(), []);
  const [route, setRoute] = useState<ViewRoute>(initialParsed.route);
  const [searchQuery, setSearchQuery] = useState(initialParsed.search);
  const [visibleGridCount, setVisibleGridCount] = useState(36);
  const [adminOpen, setAdminOpen] = useState(false);
  const [splashOpen, setSplashOpen] = useState(false);
  const [cloudSyncDone, setCloudSyncDone] = useState(false);

  // Real-time Firebase Firestore synchronization across all devices & browsers
  useEffect(() => {
    let unsubCatalog = () => {};
    let unsubAds = () => {};

    try {
      void fetchCatalogOverridesOnce()
        .then((freshMap) => {
          setCloudOverrides(freshMap);
          try {
            const serializable = Array.from(freshMap.values()).map((x) => ({
              ...x,
              createdAt: undefined,
              serverUpdatedAt: undefined,
            }));
            localStorage.setItem(
              STORAGE_OVERRIDES_CACHE_KEY,
              JSON.stringify(serializable)
            );
          } catch {
            // ignore cache error
          }
        })
        .catch(() => {})
        .finally(() => setCloudSyncDone(true));

      void fetchSiteAdSettingsOnce()
        .then((freshAds) => {
          if (freshAds) {
            const merged = {
              ...DEFAULT_AD_SETTINGS,
              isEnabled:
                typeof freshAds.isEnabled === 'boolean'
                  ? freshAds.isEnabled
                  : DEFAULT_AD_SETTINGS.isEnabled,
              headerScript: freshAds.headerScript ?? DEFAULT_AD_SETTINGS.headerScript,
              homeBannerHtml:
                freshAds.homeBannerHtml ?? DEFAULT_AD_SETTINGS.homeBannerHtml,
              playerBannerHtml:
                freshAds.playerBannerHtml ?? DEFAULT_AD_SETTINGS.playerBannerHtml,
              episodesBannerHtml:
                freshAds.episodesBannerHtml ?? DEFAULT_AD_SETTINGS.episodesBannerHtml,
              smartlinkUrl:
                freshAds.smartlinkUrl ?? DEFAULT_AD_SETTINGS.smartlinkUrl,
            };
            setAdSettings(merged);
          }
        })
        .catch(() => {});

      unsubCatalog = subscribeCatalogOverrides((nextMap) => {
        setCloudOverrides(nextMap);
        try {
          const serializable = Array.from(nextMap.values()).map((x) => ({
            ...x,
            createdAt: undefined,
            serverUpdatedAt: undefined,
          }));
          localStorage.setItem(
            STORAGE_OVERRIDES_CACHE_KEY,
            JSON.stringify(serializable)
          );
        } catch {
          // ignore cache error
        }
      });

      unsubAds = subscribeSiteAdSettings((cloudAds) => {
        if (cloudAds) {
          const merged = {
            ...DEFAULT_AD_SETTINGS,
            isEnabled:
              typeof cloudAds.isEnabled === 'boolean'
                ? cloudAds.isEnabled
                : DEFAULT_AD_SETTINGS.isEnabled,
            headerScript: cloudAds.headerScript ?? DEFAULT_AD_SETTINGS.headerScript,
            homeBannerHtml:
              cloudAds.homeBannerHtml ?? DEFAULT_AD_SETTINGS.homeBannerHtml,
            playerBannerHtml:
              cloudAds.playerBannerHtml ?? DEFAULT_AD_SETTINGS.playerBannerHtml,
            episodesBannerHtml:
              cloudAds.episodesBannerHtml ?? DEFAULT_AD_SETTINGS.episodesBannerHtml,
            smartlinkUrl:
              cloudAds.smartlinkUrl ?? DEFAULT_AD_SETTINGS.smartlinkUrl,
          };
          setAdSettings(merged);
          try {
            localStorage.setItem(STORAGE_ADS_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      });
    } catch (err) {
      console.error('Firebase real-time sync init error:', err);
    }

    const syncAdminFlag = () => setIsAdmin(isAnyAdminSession());
    const unsubAuth = onAuthStateChanged(auth, syncAdminFlag);
    window.addEventListener('egyflix-admin-auth-changed', syncAdminFlag);

    return () => {
      unsubCatalog();
      unsubAds();
      unsubAuth();
      window.removeEventListener('egyflix-admin-auth-changed', syncAdminFlag);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRouteFromLocation();
      setRoute(next.route);
      setSearchQuery(next.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    setVisibleGridCount(36);
  }, [route.tab, searchQuery]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MYLIST_KEY, JSON.stringify(myList));
    } catch {
      // ignore
    }
  }, [myList]);

  useEffect(() => {
    document
      .querySelectorAll('[data-egyflix-header-ad="true"]')
      .forEach((el) => el.remove());

    if (!adSettings.isEnabled || !adSettings.headerScript.trim()) return;

    const range = document.createRange();
    range.selectNode(document.head);
    const frag = range.createContextualFragment(adSettings.headerScript);
    Array.from(frag.children).forEach((child) => {
      child.setAttribute('data-egyflix-header-ad', 'true');
    });
    document.head.appendChild(frag);
  }, [adSettings.isEnabled, adSettings.headerScript]);

  const isSavedInList = useCallback(
    (id: string) => myList.includes(id),
    [myList]
  );

  const toggleMyList = useCallback((id: string) => {
    setMyList((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const incrementViews = useCallback((id: string) => {
    setViewOverrides((prev) => {
      const baseViews =
        items.find((x) => x.id === id)?.views ?? prev[id] ?? 0;
      const nextMap = { ...prev, [id]: baseViews + 1 };
      try {
        localStorage.setItem(STORAGE_VIEWS_KEY, JSON.stringify(nextMap));
      } catch {
        // ignore
      }
      return nextMap;
    });
  }, [items]);

  const pushUrl = useCallback((url: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname + window.location.search === url) return;
    if (replace) {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
  }, []);

  const navigateTab = useCallback(
    (tab: NavTab) => {
      setSearchQuery('');
      setRoute({
        mode: 'home',
        tab,
        itemId: null,
        seasonNumber: null,
        episodeNumber: null,
        autoplay: false,
      });
      pushUrl(tab === 'home' ? '/' : `/?tab=${tab}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushUrl]
  );

  const openWatch = useCallback(
    (
      item: MediaItem,
      autoplay = false,
      episodeNum: number | null = null,
      seasonNum: number | null = null
    ) => {
      let resolvedSeason = seasonNum;
      let resolvedEp = episodeNum;

      if (item.type === 'series') {
        const targetSeason =
          (typeof resolvedSeason === 'number'
            ? item.seasons?.find((s) => s.seasonNumber === resolvedSeason)
            : undefined) || item.seasons?.[0];
        if (targetSeason) {
          resolvedSeason = targetSeason.seasonNumber;
          if (resolvedEp === null && autoplay) {
            const firstEp = targetSeason.episodes?.[0]?.episodeNumber;
            resolvedEp = typeof firstEp === 'number' ? firstEp : 1;
          }
        }
      }

      const nextPath = buildWatchPath(item, autoplay, resolvedSeason, resolvedEp);
      pushUrl(nextPath);

      setRoute((prev) => ({
        ...prev,
        mode: 'watch',
        itemId: item.id,
        seasonNumber: resolvedSeason,
        episodeNumber: resolvedEp,
        autoplay,
      }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushUrl]
  );

  const activeWatchItem = useMemo(() => {
    if (route.mode !== 'watch' || !route.itemId) return null;
    const found = items.find((i) => i.id === route.itemId);
    if (!found) return null;
    if (route.episodeNumber !== null) {
      if (found.type !== 'series' || !found.seasons?.length) return null;
      const seasonObj =
        typeof route.seasonNumber === 'number'
          ? found.seasons.find((s) => s.seasonNumber === route.seasonNumber)
          : found.seasons[0];
      if (!seasonObj) return null;
      const epExists = seasonObj.episodes.some((e) => e.episodeNumber === route.episodeNumber);
      if (!epExists) return null;
    }
    return found;
  }, [route.mode, route.itemId, route.seasonNumber, route.episodeNumber, items]);

  const isWatchNotFound =
    route.mode === 'notfound' ||
    (route.mode === 'watch' && cloudSyncDone && !activeWatchItem);

  useEffect(() => {
    updateSeoMetadata({
      mode: isWatchNotFound ? 'notfound' : route.mode === 'watch' && !activeWatchItem ? 'home' : route.mode,
      tab: route.tab,
      searchQuery,
      item: activeWatchItem ?? undefined,
      seasonNumber: route.seasonNumber,
      episodeNumber: route.episodeNumber,
      autoplay: route.autoplay,
    });
  }, [
    isWatchNotFound,
    route.mode,
    route.tab,
    route.seasonNumber,
    route.episodeNumber,
    route.autoplay,
    searchQuery,
    activeWatchItem,
  ]);

  const filteredItems = useMemo(() => {
    let list = items;

    if (searchQuery.trim()) {
      const rawQ = searchQuery.trim().toLowerCase();
      const normQ = normalizeSearchText(searchQuery);
      const tokens = normQ.split(' ').filter(Boolean);

      list = list.filter((i) => {
        const catTitle =
          CATEGORIES.find((c) => c.id === i.categoryId)?.titleAr || '';
        const haystack = normalizeSearchText(
          [
            i.title,
            i.originalTitle,
            catTitle,
            i.type === 'series' ? 'مسلسل مسلسلات' : 'فيلم افلام',
            ...(i.keywords || []),
            ...i.genres,
            ...i.cast,
            i.synopsis,
            String(i.year),
          ].join(' ')
        );
        if (haystack.includes(normQ)) return true;
        if (
          i.title.toLowerCase().includes(rawQ) ||
          i.originalTitle.toLowerCase().includes(rawQ)
        ) {
          return true;
        }
        return tokens.length > 0 && tokens.every((t) => haystack.includes(t));
      });
    } else if (route.tab === 'marvel') {
      list = list.filter((i) => i.categoryId === 'foreign_marvel');
    } else if (route.tab === 'horror') {
      list = list.filter((i) => i.categoryId === 'foreign_horror');
    } else if (route.tab === 'cartoons') {
      list = list.filter((i) => i.categoryId === 'foreign_cartoons');
    } else if (route.tab === 'action') {
      list = list.filter((i) => i.categoryId === 'foreign_action');
    } else if (route.tab === 'drama') {
      list = list.filter((i) => i.categoryId === 'foreign_drama');
    } else if (route.tab === 'scifi') {
      list = list.filter((i) => i.categoryId === 'foreign_scifi');
    } else if (route.tab === 'movies') {
      list = list.filter((i) => i.type === 'movie');
    } else if (route.tab === 'series') {
      list = list.filter((i) => i.type === 'series');
    } else if (route.tab === 'mylist') {
      list = list.filter((i) => myList.includes(i.id));
    }

    return list;
  }, [items, searchQuery, route.tab, myList]);

  const tabHeading: Record<NavTab, string> = {
    home: 'الرئيسية',
    marvel: 'عالم مارفيل وسبايدرمان والمعاقب',
    horror: 'أفلام ومسلسلات الرعب الأجنبية المترجمة',
    cartoons: 'كرتون وأنيميشن (مترجم ومدبلج للعربية)',
    action: 'أفلام ومسلسلات الأكشن والإثارة الأجنبية',
    drama: 'مسلسلات وأفلام الدراما الأجنبية المترجمة',
    scifi: 'أعمال الخيال العلمي والفانتازيا الأجنبية',
    movies: 'الأفلام الأجنبية المترجمة',
    series: 'المسلسلات الأجنبية الكاملة',
    mylist: 'قائمتي الخاصة',
  };

  const handleAdminLogout = async () => {
    logoutPasswordAdmin();
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setIsAdmin(false);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    if (route.mode === 'watch' && q.trim()) {
      setRoute((prev) => ({
        ...prev,
        mode: 'home',
        itemId: null,
        seasonNumber: null,
        episodeNumber: null,
        autoplay: false,
      }));
    }
    if (q.trim()) {
      pushUrl(`/?search=${encodeURIComponent(q.trim())}`, true);
    } else if (route.mode === 'home') {
      pushUrl(route.tab === 'home' ? '/' : `/?tab=${route.tab}`, true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060608] text-zinc-100">
      <Navbar
        activeTab={route.mode === 'home' ? route.tab : 'home'}
        onSelectTab={navigateTab}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        myListCount={myList.length}
        isAdmin={isAdmin}
        onOpenAdmin={() => setAdminOpen(true)}
        onAdminLogout={handleAdminLogout}
      />

      <main className="flex-1">
        {isWatchNotFound ? (
          <section className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#1a0a10] border border-[#881337]/60 text-rose-400 font-mono text-2xl font-black">
              404
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              الصفحة غير موجودة
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              عذراً، الفيلم أو المسلسل أو الحلقة المطلوبة غير متوفرة أو تم نقلها. يمكنك تصفح أحدث الأعمال المتاحة من الصفحة الرئيسية.
            </p>
            <div className="pt-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTab('home');
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-sm font-black shadow-lg transition-transform active:scale-95"
              >
                العودة إلى الرئيسية
              </a>
            </div>
          </section>
        ) : route.mode === 'watch' && !activeWatchItem ? (
          <div className="max-w-7xl mx-auto px-4 py-28 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-9 h-9 border-4 border-[#881337]/30 border-t-[#dc2626] rounded-full animate-spin" />
            <p className="text-xs font-bold">جاري تحميل بيانات العمل...</p>
          </div>
        ) : route.mode === 'watch' && activeWatchItem ? (
          <WatchView
            item={activeWatchItem}
            allItems={items}
            initialSeasonNumber={route.seasonNumber}
            initialEpisodeNumber={route.episodeNumber}
            autoplay={route.autoplay}
            adSettings={adSettings}
            onBackHome={() => navigateTab('home')}
            onSelectCategory={navigateTab}
            onSelectEpisode={(item, epNum, seasonNum) =>
              openWatch(item, true, epNum, seasonNum ?? null)
            }
            onPlayItem={(item) => openWatch(item, true)}
            onOpenDetails={(item) => openWatch(item, false)}
            onIncrementViews={incrementViews}
            isSavedInList={isSavedInList}
            onToggleList={toggleMyList}
          />
        ) : searchQuery.trim() || route.tab !== 'home' ? (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  {searchQuery.trim()
                    ? `نتائج البحث عن "${searchQuery.trim()}"`
                    : tabHeading[route.tab]}
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  {route.tab === 'mylist' && !searchQuery.trim()
                    ? 'الأعمال الأجنبية التي قمت بحفظها لمشاهدتها لاحقاً'
                    : `عرض وتصفح أحدث الأعمال الأجنبية المترجمة (${filteredItems.length} عمل)`}
                </p>
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="py-24 text-center text-zinc-400 space-y-3">
                {route.tab === 'mylist' && !searchQuery.trim() ? (
                  <>
                    <Bookmark className="w-12 h-12 text-zinc-600 mx-auto" />
                    <p className="text-base font-semibold">قائمتك فارغة حالياً</p>
                    <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                      يمكنك إضافة أي فيلم أو مسلسل أجنبي إلى قائمتك بالنقر على زر (+) لحفظه والمشاهدة لاحقاً.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTab('home')}
                      className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-xs font-bold cursor-pointer"
                    >
                      تصفح الأعمال الأجنبية الآن
                    </button>
                  </>
                ) : (
                  <>
                    <Film className="w-12 h-12 text-zinc-600 mx-auto" />
                    <p className="text-base">لا توجد أعمال مطابقة لبحثك حالياً.</p>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {filteredItems.slice(0, visibleGridCount).map((item) => (
                    <div key={item.id} className="perf-grid-card">
                      <MediaCard
                        item={item}
                        onPlay={(x) => openWatch(x, true)}
                        onOpenDetails={(x) => openWatch(x, false)}
                        isSavedInList={isSavedInList(item.id)}
                        onToggleList={toggleMyList}
                      />
                    </div>
                  ))}
                </div>
                {filteredItems.length > visibleGridCount && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleGridCount((c) => c + 36)}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-sm font-black shadow-lg cursor-pointer transition-transform active:scale-95"
                    >
                      عرض المزيد ({filteredItems.length - visibleGridCount} عمل متبقي)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          /* Exact 1:1 B3 Home Page Section Flow */
          <div>
            <HeroBanner
              items={items}
              onPlay={(item) => openWatch(item, true)}
              onMoreInfo={(item) => openWatch(item, false)}
              isSavedInList={isSavedInList}
              onToggleList={toggleMyList}
            />

            <CategoryStrip onSelectCategory={navigateTab} />

            {items.length === 0 ? (
              <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
                <Film className="w-12 h-12 text-zinc-600 mx-auto" />
                <p className="text-base font-bold text-white">
                  لا توجد أعمال في الكتالوج حالياً
                </p>
                <p className="text-xs text-zinc-400">
                  يمكنك إضافة أفلام ومسلسلات أجنبية جديدة من لوحة التحكم، أو استعادة القائمة الافتراضية.
                </p>
              </div>
            ) : (
              <>
                <EpisodesRow
                  items={items}
                  onPlayEpisode={(item, epNum, seasonNum) =>
                    openWatch(item, true, epNum, seasonNum ?? null)
                  }
                  onOpenDetails={(item) => openWatch(item, false)}
                />

                <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                  <PromoBanner
                    variant="home"
                    adSettings={adSettings}
                  />
                </div>

                <TrendingRow
                  items={items}
                  onPlay={(x) => openWatch(x, true)}
                  onOpenDetails={(x) => openWatch(x, false)}
                  isSavedInList={isSavedInList}
                  onToggleList={toggleMyList}
                />

                {[
                  { id: 'foreign_marvel', list: items.filter((i) => i.categoryId === 'foreign_marvel') },
                  { id: 'foreign_horror', list: items.filter((i) => i.categoryId === 'foreign_horror') },
                ].map(({ id, list }) => {
                  const cat = CATEGORIES.find((c) => c.id === id);
                  if (!cat || list.length === 0) return null;
                  return (
                    <div key={id} id={`section-${id}`}>
                      <CategoryRow
                        category={cat}
                        items={list}
                        onPlay={(x) => openWatch(x, true)}
                        onOpenDetails={(x) => openWatch(x, false)}
                        isSavedInList={isSavedInList}
                        onToggleList={toggleMyList}
                        onViewAll={navigateTab}
                      />
                    </div>
                  );
                })}

                <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                  <PromoBanner
                    variant="episodes"
                    adSettings={adSettings}
                  />
                </div>

                {[
                  { id: 'foreign_cartoons', list: items.filter((i) => i.categoryId === 'foreign_cartoons') },
                  { id: 'foreign_action', list: items.filter((i) => i.categoryId === 'foreign_action') },
                  { id: 'foreign_drama', list: items.filter((i) => i.categoryId === 'foreign_drama') },
                  { id: 'foreign_scifi', list: items.filter((i) => i.categoryId === 'foreign_scifi') },
                  {
                    id: 'foreign_movies',
                    list: items.filter(
                      (i) => i.type === 'movie' && i.categoryId !== 'foreign_cartoons'
                    ),
                  },
                ].map(({ id, list }) => {
                  const cat = CATEGORIES.find((c) => c.id === id);
                  if (!cat || list.length === 0) return null;
                  return (
                    <div key={id} id={`section-${id}`}>
                      <CategoryRow
                        category={cat}
                        items={list}
                        onPlay={(x) => openWatch(x, true)}
                        onOpenDetails={(x) => openWatch(x, false)}
                        isSavedInList={isSavedInList}
                        onToggleList={toggleMyList}
                        onViewAll={navigateTab}
                      />
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </main>

      {/* Exact B3 Footer */}
      <footer className="bg-[#09090d] border-t border-zinc-800/80 py-8 px-4 md:px-8 text-xs text-zinc-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <EgyflixLogo size="sm" onClick={() => setSplashOpen(true)} />
            <p className="text-zinc-400 max-w-md text-center md:text-right leading-relaxed text-xs">
              منصة ايجي فليكس EGYFLIX المتخصصة في مشاهدة وتحميل أحدث المسلسلات
              والأفلام الأجنبية المترجمة للعربية بأعلى جودة وسيرفرات فائقة السرعة.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-zinc-300">
            <a
              href="https://kube-movie.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#14141c] border border-zinc-800 hover:border-rose-500/70 hover:text-white transition-colors"
            >
              كيوبي موفي KuBe Movie
            </a>
            <a
              href="https://egy-turk.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#14141c] border border-zinc-800 hover:border-rose-500/70 hover:text-white transition-colors"
            >
              ايجي تورك EGY TURK
            </a>
            <a
              href="https://egy-anime.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#14141c] border border-zinc-800 hover:border-rose-500/70 hover:text-white transition-colors"
            >
              ايجي أنمي EgyAnime
            </a>
            <a
              href="https://t.me/egyflixx7"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 hover:bg-sky-500/25 hover:text-white transition-colors font-semibold"
            >
              قناة التليجرام الرسمية
            </a>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-6 pt-5 border-t border-zinc-800/50 flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-500 gap-2">
          <span>
            جميع الحقوق محفوظة © {new Date().getFullYear()} ايجي فليكس EGYFLIX
          </span>
          <span className="font-mono">EGYFLIX Stream Engine</span>
        </div>
      </footer>

      <AdminModal
        isOpen={adminOpen}
        items={items}
        overrideIds={overrideIds}
        adSettings={adSettings}
        onClose={() => setAdminOpen(false)}
      />

      <SplashIntro isOpen={splashOpen} onClose={() => setSplashOpen(false)} />
    </div>
  );
}
