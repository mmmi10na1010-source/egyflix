import React, { useEffect, useRef } from 'react';
import { ChevronLeft, Download, Play, Sparkles } from 'lucide-react';
import { AdSettings } from '../types/media';

interface AdSlotProps {
  htmlContent?: string;
  label?: string;
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  htmlContent,
  label = 'إعلان ممول',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';
    if (!htmlContent || !htmlContent.trim()) return;

    const range = document.createRange();
    range.selectNode(el);
    const frag = range.createContextualFragment(htmlContent);
    el.appendChild(frag);
  }, [htmlContent]);

  if (!htmlContent || !htmlContent.trim()) return null;

  return (
    <div className={`w-full flex flex-col items-center justify-center ${className}`}>
      <span className="text-[10px] text-zinc-500 mb-1 select-none font-sans uppercase tracking-wider">
        {label}
      </span>
      <div
        ref={containerRef}
        className="w-full flex items-center justify-center overflow-x-auto min-h-[50px]"
      />
    </div>
  );
};

interface PromoBannerProps {
  variant?: 'home' | 'episodes' | 'player';
  titleHint?: string;
  adSettings?: AdSettings;
  className?: string;
}

export const PromoBanner: React.FC<PromoBannerProps> = ({
  variant = 'home',
  titleHint,
  adSettings,
  className = '',
}) => {
  if (!adSettings?.isEnabled) return null;

  const customHtml =
    variant === 'player'
      ? adSettings.playerBannerHtml
      : variant === 'episodes'
      ? adSettings.episodesBannerHtml
      : adSettings.homeBannerHtml;

  const hasHtml = Boolean(customHtml && customHtml.trim());
  const smartlink = adSettings.smartlinkUrl?.trim();

  if (!hasHtml && !smartlink) return null;

  const copy = {
    player: {
      headline: titleHint
        ? `تحميل أو مشاهدة ${titleHint} بأقصى سرعة (1080p FHD)`
        : 'مشغل وتحميل سريع إضافي بدون تقطيع (1080p FHD)',
      sub: 'سيرفر بديل فائق السرعة وداعم للجوال · ادعم استمرار ايجي فليكس',
      cta: 'فتح السيرفر السريع',
    },
    episodes: {
      headline: titleHint
        ? `روابط التحميل السريع لجميع حلقات ${titleHint}`
        : 'سيرفرات التحميل السريع والمشاهدة بجودة 4K & FHD',
      sub: 'وصول مباشر وفوري لأحدث السيرفرات السحابية عالية السرعة',
      cta: 'الدخول الآن',
    },
    home: {
      headline: 'مشاهدة وتحميل أحدث الأفلام والمسلسلات الأجنبية بأقصى سرعة بدون تقطيع',
      sub: 'باقة السيرفرات السحابية السريعة (1080p FHD) · مجانية بالكامل',
      cta: 'تفعيل السيرفر السريع',
    },
  }[variant];

  return (
    <div className={`space-y-2.5 ${className}`}>
      {hasHtml && <AdSlot htmlContent={customHtml} label="إعلان ممول" />}
      {smartlink && (
        <a
          href={smartlink}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 sm:px-5 sm:py-3.5 rounded-2xl bg-gradient-to-l from-[#1f0810] via-[#130b14] to-[#0e0e14] border border-[#881337]/60 hover:border-red-500/80 shadow-lg transition-all duration-200 hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-3 text-center sm:text-right min-w-0">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-gradient-to-br from-[#b91c1c] to-[#881337] text-white items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
              {variant === 'episodes' ? (
                <Download className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-white group-hover:text-rose-200 transition-colors">
                  {copy.headline}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800/90 border border-zinc-700 text-zinc-400 font-semibold">
                  إعلان
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 flex items-center justify-center sm:justify-start gap-1">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{copy.sub}</span>
              </p>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#dc2626] to-[#881337] group-hover:from-[#ef4444] group-hover:to-[#9F1239] text-white text-xs font-black shadow-md transition-all">
            <span>{copy.cta}</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </span>
        </a>
      )}
    </div>
  );
};
