import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Film, ShieldCheck } from 'lucide-react';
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
import { MediaItem, NavTab } from './types/media';

const STORAGE_CATALOG_KEY = 'egyflix_b4_catalog_v2';
const STORAGE_MYLIST_KEY = 'egyflix_b4_mylist_v1';

interface ViewRoute {
  mode: 'home' | 'watch';
  tab: NavTab;
  itemId: string | null;
  episodeNumber: number | null;
  autoplay: boolean;
}

export default function App() {
  const [items, setItems] = useState<MediaItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CATALOG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_CATALOG;
  });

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

  const [isAdmin, setIsAdmin] = useState(
    () => sessionStorage.getItem('egyflix_b4_admin') === 'true'
  );

  const [route, setRoute] = useState<ViewRoute>({
    mode: 'home',
    tab: 'home',
    itemId: null,
    episodeNumber: null,
    autoplay: false,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);
  const [splashOpen, setSplashOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MYLIST_KEY, JSON.stringify(myList));
    } catch {
      // ignore
    }
  }, [myList]);

  const isSavedInList = (id: string) => myList.includes(id);

  const toggleMyList = (id: string) => {
    setMyList((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const incrementViews = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, views: (item.views || 0) + 1 } : item
      )
    );
  };

  const navigateTab = (tab: NavTab) => {
    setSearchQuery('');
    setRoute({
      mode: 'home',
      tab,
      itemId: null,
      episodeNumber: null,
      autoplay: false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openWatch = (
    item: MediaItem,
    autoplay = false,
    episodeNum: number | null = null
  ) => {
    let ep = episodeNum;
    if (ep === null && autoplay && item.type === 'series') {
      const firstEp = item.seasons?.[0]?.episodes?.[0]?.episodeNumber;
      ep = typeof firstEp === 'number' ? firstEp : 1;
    }
    setRoute((prev) => ({
      ...prev,
      mode: 'watch',
      itemId: item.id,
      episodeNumber: ep,
      autoplay,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeWatchItem = useMemo(
    () =>
      route.mode === 'watch' && route.itemId
        ? items.find((i) => i.id === route.itemId) || null
        : null,
    [route.mode, route.itemId, items]
  );

  const filteredItems = useMemo(() => {
    let list = [...items];

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.originalTitle.toLowerCase().includes(q) ||
          i.genres.some((g) => g.toLowerCase().includes(q)) ||
          i.cast.some((c) => c.toLowerCase().includes(q)) ||
          String(i.year).includes(q)
      );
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
    action: 'أفلام ومسلسلات الأكشن والإثارة الأجنبية',
    drama: 'مسلسلات وأفلام الدراما الأجنبية المترجمة',
    scifi: 'أعمال الخيال العلمي والفانتازيا الأجنبية',
    movies: 'الأفلام الأجنبية المترجمة',
    series: 'المسلسلات الأجنبية الكاملة',
    mylist: 'قائمتي الخاصة',
  };

  const handleResetCatalog = () => {
    setItems(INITIAL_CATALOG);
    localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(INITIAL_CATALOG));
  };

  const handleAdminClose = () => {
    setAdminOpen(false);
    setIsAdmin(sessionStorage.getItem('egyflix_b4_admin') === 'true');
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem('egyflix_b4_admin');
    setIsAdmin(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060608] text-zinc-100">
      <Navbar
        activeTab={route.mode === 'home' ? route.tab : 'home'}
        onSelectTab={navigateTab}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (route.mode === 'watch' && q.trim()) {
            setRoute((prev) => ({ ...prev, mode: 'home' }));
          }
        }}
        myListCount={myList.length}
        isAdmin={isAdmin}
        onOpenAdmin={() => setAdminOpen(true)}
        onAdminLogout={handleAdminLogout}
      />

      <main className="flex-1">
        {route.mode === 'watch' && activeWatchItem ? (
          <WatchView
            item={activeWatchItem}
            allItems={items}
            initialEpisodeNumber={route.episodeNumber}
            autoplay={route.autoplay}
            onBackHome={() => navigateTab('home')}
            onSelectCategory={navigateTab}
            onSelectEpisode={(item, epNum) => openWatch(item, true, epNum)}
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
                    <p className="text-base">لا توجد أعمال في هذا التصنيف حالياً.</p>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredItems.map((item) => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    onPlay={(x) => openWatch(x, true)}
                    onOpenDetails={(x) => openWatch(x, false)}
                    isSavedInList={isSavedInList(item.id)}
                    onToggleList={toggleMyList}
                  />
                ))}
              </div>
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
                <TrendingRow
                  items={items}
                  onPlay={(x) => openWatch(x, true)}
                  onOpenDetails={(x) => openWatch(x, false)}
                  isSavedInList={isSavedInList}
                  onToggleList={toggleMyList}
                />

                <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                  <PromoBanner
                    variant="home"
                    onAction={() => openWatch(items[0], true)}
                  />
                </div>

                <EpisodesRow
                  items={items}
                  onPlayEpisode={(item, epNum) => openWatch(item, true, epNum)}
                  onOpenDetails={(item) => openWatch(item, false)}
                />

                <div id="section-foreign_drama">
                  <CategoryRow
                    category={CATEGORIES[1]}
                    items={items.filter((i) => i.categoryId === 'foreign_drama')}
                    onPlay={(x) => openWatch(x, true)}
                    onOpenDetails={(x) => openWatch(x, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={toggleMyList}
                    onViewAll={navigateTab}
                  />
                </div>

                <div id="section-foreign_action">
                  <CategoryRow
                    category={CATEGORIES[0]}
                    items={items.filter((i) => i.categoryId === 'foreign_action')}
                    onPlay={(x) => openWatch(x, true)}
                    onOpenDetails={(x) => openWatch(x, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={toggleMyList}
                    onViewAll={navigateTab}
                  />
                </div>

                <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                  <PromoBanner
                    variant="episodes"
                    onAction={() => navigateTab('series')}
                  />
                </div>

                <div id="section-foreign_scifi">
                  <CategoryRow
                    category={CATEGORIES[2]}
                    items={items.filter((i) => i.categoryId === 'foreign_scifi')}
                    onPlay={(x) => openWatch(x, true)}
                    onOpenDetails={(x) => openWatch(x, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={toggleMyList}
                    onViewAll={navigateTab}
                  />
                </div>

                <div id="section-foreign_movies">
                  <CategoryRow
                    category={CATEGORIES[3]}
                    items={items.filter((i) => i.categoryId === 'foreign_movies')}
                    onPlay={(x) => openWatch(x, true)}
                    onOpenDetails={(x) => openWatch(x, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={toggleMyList}
                    onViewAll={navigateTab}
                  />
                </div>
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

          <div className="flex flex-wrap items-center justify-center gap-6 text-zinc-400">
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-rose-300 transition-colors flex items-center gap-1 font-medium cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#b91c1c]" />
              <span>لوحة تحكم المشرف</span>
            </button>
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
        onSaveItems={setItems}
        onResetCatalog={handleResetCatalog}
        onClose={handleAdminClose}
      />

      <SplashIntro isOpen={splashOpen} onClose={() => setSplashOpen(false)} />
    </div>
  );
}
