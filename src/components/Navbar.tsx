import React, { useState } from 'react';
import { LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { NavTab } from '../types/media';
import { EgyflixLogo } from './EgyflixLogo';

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
    { id: 'cartoons', label: 'كرتون' },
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
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 shrink-0">
          <EgyflixLogo size="md" onClick={() => handleSelect('home')} />
        </div>

        <nav className="hidden lg:flex items-center gap-3.5 xl:gap-4 text-xs xl:text-sm font-semibold">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`transition-colors whitespace-nowrap py-1 relative cursor-pointer ${
                  isActive ? 'text-white font-bold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute -bottom-1 inset-x-0 h-0.5 bg-gradient-to-l from-[#dc2626] to-[#881337] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative flex items-center">
            {searchOpen || searchQuery ? (
              <div className="flex items-center bg-[#14141c] border border-[#9F1239]/60 rounded-lg px-3 py-1.5 w-44 sm:w-60 transition-all">
                <Search className="w-4 h-4 text-rose-400 ml-2 shrink-0" />
                <input
                  type="text"
                  placeholder="ابحث عن فيلم أو مسلسل أجنبي أو حلقة..."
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
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`block w-full text-right px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === item.id
                  ? 'bg-red-950/60 text-red-300 border border-red-800/50'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
