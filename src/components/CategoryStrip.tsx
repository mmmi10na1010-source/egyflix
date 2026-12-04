import React from 'react';
import { Clapperboard, Film, Flame, Ghost, Shield, Smile, Sparkles, Tv } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId, NavTab } from '../types/media';
import { B3_EGYTURK_URL } from './Navbar';

interface CategoryStripProps {
  onSelectCategory: (tab: NavTab) => void;
}

export const CategoryStrip: React.FC<CategoryStripProps> = ({ onSelectCategory }) => {
  const renderIcon = (id: CategoryId) => {
    switch (id) {
      case 'foreign_marvel':
        return (
          <Shield className="w-5 h-5 text-rose-500 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_horror':
        return (
          <Ghost className="w-5 h-5 text-red-500 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_cartoons':
        return (
          <Smile className="w-5 h-5 text-sky-400 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_drama':
        return (
          <Clapperboard className="w-5 h-5 text-red-400 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_action':
        return (
          <Flame className="w-5 h-5 text-rose-500 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_scifi':
        return (
          <Sparkles className="w-5 h-5 text-red-300 group-hover:scale-105 transition-transform" />
        );
      case 'foreign_movies':
      default:
        return (
          <Film className="w-5 h-5 text-[#9F1239] group-hover:scale-105 transition-transform" />
        );
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {CATEGORIES.map((cat) => (
          <div
            key={cat.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelectCategory(cat.tab)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectCategory(cat.tab);
              }
            }}
            className="group relative cursor-pointer rounded-xl p-3.5 bg-gradient-to-b from-[#14141b] to-[#0c0c11] border border-zinc-800/90 hover:border-[#9F1239]/80 shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3 h-20"
          >
            <div className="p-2.5 rounded-xl bg-[#09090d] border border-zinc-800 group-hover:border-[#881337]/60 shrink-0">
              {renderIcon(cat.id)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-white group-hover:text-rose-200 transition-colors truncate">
                {cat.titleAr}
              </span>
              <span className="text-[11px] text-zinc-400 truncate">
                {cat.subtitleAr}
              </span>
            </div>
          </div>
        ))}

        {/* 8th Symmetrical Card: Cross-Site Portal to EGY TURK (B3) */}
        <a
          href={B3_EGYTURK_URL}
          className="group relative cursor-pointer rounded-xl p-3.5 bg-gradient-to-b from-[#1d0a10] to-[#0c0c11] border border-[#dc2626]/50 hover:border-[#ef4444] shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3 h-20"
          title="الانتقال إلى منصة ايجي تورك EGY TURK للمسلسلات والأفلام التركية"
        >
          <div className="p-2.5 rounded-xl bg-[#11070b] border border-[#881337]/70 shrink-0">
            <Tv className="w-5 h-5 text-[#ef4444] group-hover:scale-105 transition-transform" />
          </div>
          <div className="flex flex-col min-w-0">
            <span dir="ltr" className="text-sm font-egyflix-logo font-black tracking-tight truncate text-right">
              <span className="text-white">EGY</span>{' '}
              <span className="text-[#ef4444]">TURK</span>
            </span>
            <span className="text-[11px] text-rose-200/90 truncate font-semibold">
              المسلسلات والأفلام التركية
            </span>
          </div>
        </a>
      </div>
    </section>
  );
};
