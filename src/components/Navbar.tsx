import React, { useState } from 'react';
import { ArrowUpLeft, LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { NavTab } from '../types/media';
import { EgyflixLogo } from './EgyflixLogo';

export const B3_EGYTURK_URL = 'https://egy-turk.mmmi10na1010.workers.dev/';

const SISTER_SITES = [
  {
    id: 'kubemovie',
    url: 'https://kube-movie.mmmi10na1010.workers.dev/',
    first: 'KuBe',
    second: 'Movie',
    secondClass: 'text-[#D4A373]',
    labelAr: 'عربي',
    title: 'منصة كيوبي موفي KuBe Movie - أفلام ومسلسلات عربية وأجنبية',
  },
  {
    id: 'egyturk',
    url: 'https://egy-turk.mmmi10na1010.workers.dev/',
    first: 'EGY',
    second: 'TURK',
    secondClass: 'text-[#ef4444]',
    labelAr: 'تركي',
    title: 'منصة ايجي تورك EGY TURK - مسلسلات وأفلام تركية مترجمة',
  },
  {
    id: 'egyanime',
    url: 'https://egy-anime.mmmi10na1010.workers.dev/',
    first: 'Egy',
    second: 'Anime',
    secondClass: 'text-neutral-200',
    labelAr: 'أنمي',
    title: 'منصة ايجي أنمي EgyAnime - مسلسلات وأفلام الأنمي المترجمة',
  },
];

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  myListCount: number;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onAdminLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  myListCount,
  isAdmin,
  onOpenAdmin,
  onAdminLogout,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'marvel', label: 'مارفيل' },
    { id: 'horror', label: 'رعب' },
    { id: 'cartoons', label: 'أنيميشن' },
    { id: 'action', label: 'أكشن' },
    { id: 'drama', label: 'دراما' },
    { id: 'scifi', label: 'خيال علمي' },
    { id: 'movies', label: 'أفلام' },
    { id: 'series', label: 'مسلسلات' },
    { id: 'mylist', label: myListCount > 0 ? `قائمتي (${myListCount})` : 'قائمتي' },
  ];

  const handleSelect = (tab: NavTab) => {
    setMobileMenuOpen(false);
    onSelectTab(tab);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#060608]/[0.97] border-b border-zinc-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <EgyflixLogo size="md" onClick={() => handleSelect('home')} />
        </div>

        <nav className="hidden lg:flex items-center gap-2 xl:gap-3 text-xs font-semibold">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const href = item.id === 'home' ? '/' : `/?tab=${item.id}`;
            return (
              <a
                key={item.id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.id);
                }}
                className={`transition-colors whitespace-nowrap py-1 relative cursor-pointer ${
                  isActive ? 'text-white font-bold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute -bottom-1 inset-x-0 h-0.5 bg-gradient-to-l from-[#dc2626] to-[#881337] rounded-full" />
                )}
              </a>
            );
          })}

          <span className="h-4 w-px bg-zinc-800 mx-0.5" aria-hidden="true" />

          <div className="flex items-center gap-1">
            {SISTER_SITES.map((site) => (
              <a
                key={site.id}
                href={site.url}
                rel="noopener"
                title={site.title}
                className="group flex items-center gap-1 px-2 py-1 rounded-lg bg-[#14141c] border border-[#881337]/60 hover:border-red-500/80 shadow-sm transition-all whitespace-nowrap"
              >
                <span dir="ltr" className="font-egyflix-logo font-black text-[10px] tracking-tight leading-none flex items-center">
                  <span className="text-white">{site.first}</span>
                  <span className={`${site.secondClass} ml-0.5`}>{site.second}</span>
                </span>
                <span className="hidden 2xl:inline text-[10px] font-bold text-rose-200 group-hover:text-white transition-colors">
                  {site.labelAr}
                </span>
              </a>
            ))}
          </div>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href={SISTER_SITES[1].url}
            rel="noopener"
            className="lg:hidden flex items-center gap-1 px-2 py-1 rounded-lg bg-[#16080d] border border-[#dc2626]/60 text-[11px] font-bold text-rose-200 hover:text-white whitespace-nowrap"
            title={SISTER_SITES[1].title}
          >
            <span dir="ltr" className="font-egyflix-logo font-black text-[11px] leading-none">
              <span className="text-white">EGY</span>
              <span className="text-[#ef4444]">TURK</span>
            </span>
            <ArrowUpLeft className="w-3 h-3 text-rose-300" />
          </a>

          <div className="relative flex items-center">
            {searchOpen || searchQuery ? (
              <div className="flex items-center bg-[#14141c] border border-[#9F1239]/60 rounded-lg px-3 py-1.5 w-40 sm:w-56 transition-all">
                <Search className="w-4 h-4 text-rose-400 ml-2 shrink-0" />
                <input
                  type="text"
                  placeholder="ابحث بالإنجليزي أو العربي..."
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes('@#')) {
                      onSearchChange('');
                      setSearchOpen(false);
                      onOpenAdmin();
                      return;
                    }
                    onSearchChange(val);
                  }}
                  autoFocus
                  className="bg-transparent text-xs text-white placeholder-zinc-400 focus:outline-none w-full"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    onSearchChange('');
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="إغلاق البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="p-2 text-zinc-300 hover:text-white hover:bg-zinc-800/70 rounded-lg transition-colors cursor-pointer"
                title="بحث"
              >
                <Search className="w-5 h-5" />
              </button>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#881337] hover:bg-[#9F1239] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap cursor-pointer"
                title="لوحة التحكم الإدارية"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-rose-200" />
                <span className="hidden sm:inline">لوحة الإدارة</span>
              </button>
              <button
                type="button"
                onClick={onAdminLogout}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/70 transition-colors cursor-pointer"
                title="تسجيل الخروج من الإدارة"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 text-zinc-300 hover:text-white rounded-lg cursor-pointer"
            aria-label="القائمة"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0c0c12] border-b border-zinc-800 px-4 py-3 space-y-1.5">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={item.id === 'home' ? '/' : `/?tab=${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleSelect(item.id);
              }}
              className={`block w-full text-right px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === item.id
                  ? 'bg-red-950/60 text-red-300 border border-red-800/50'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              {item.label}
            </a>
          ))}

          <div className="pt-2 mt-2 border-t border-zinc-800/80 grid grid-cols-3 gap-2">
            {SISTER_SITES.map((site) => (
              <a
                key={site.id}
                href={site.url}
                rel="noopener"
                title={site.title}
                className="flex flex-col items-center justify-center px-2 py-2 rounded-lg bg-[#14141c] border border-[#881337]/60 text-center"
              >
                <span dir="ltr" className="font-egyflix-logo font-black text-xs leading-none">
                  <span className="text-white">{site.first}</span>
                  <span className={`${site.secondClass} ml-0.5`}>{site.second}</span>
                </span>
                <span className="text-[10px] text-zinc-300 mt-1">{site.labelAr}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
