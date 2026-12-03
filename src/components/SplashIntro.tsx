import React, { useEffect } from 'react';
import { EgyflixLogo } from './EgyflixLogo';

interface SplashIntroProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(onClose, 2600);
    return () => clearTimeout(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#060608] flex flex-col items-center justify-center overflow-hidden">
      <div className="absolute w-[480px] h-[480px] bg-gradient-to-r from-[#4c0519]/35 via-[#9B111E]/25 to-[#7f1d1d]/25 rounded-full blur-[120px] pointer-events-none" />

      <button
        type="button"
        onClick={onClose}
        className="absolute top-6 left-6 px-4 py-2 rounded-xl bg-[#14141b] border border-zinc-700 text-zinc-300 hover:text-white hover:border-[#9B111E] text-xs font-semibold transition-colors z-20 cursor-pointer"
      >
        تخطي
      </button>

      <div className="relative z-10 flex flex-col items-center gap-3 transform scale-110">
        <EgyflixLogo size="xl" onClick={onClose} />
        <p className="text-xs text-zinc-400 font-semibold tracking-wide">
          ايجي فليكس · تجربة سينمائية عربية متكاملة
        </p>
      </div>
    </div>
  );
};
