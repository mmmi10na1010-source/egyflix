import React, { useEffect, useRef } from 'react';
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

  if (!customHtml || !customHtml.trim()) return null;

  return (
    <div className={`space-y-2.5 ${className}`}>
      <AdSlot htmlContent={customHtml} label="إعلان ممول" />
    </div>
  );
};
