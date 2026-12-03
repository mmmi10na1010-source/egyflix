import React from 'react';

interface EgyflixLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    text: 'text-lg sm:text-xl',
    curve: 'h-1 max-w-[78px]',
    glow: 'drop-shadow-[0_2px_10px_rgba(155,17,30,0.55)]',
  },
  md: {
    text: 'text-2xl sm:text-[27px]',
    curve: 'h-1.5 max-w-[106px]',
    glow: 'drop-shadow-[0_2px_14px_rgba(155,17,30,0.6)]',
  },
  lg: {
    text: 'text-3xl sm:text-4xl',
    curve: 'h-2 max-w-[146px]',
    glow: 'drop-shadow-[0_3px_18px_rgba(155,17,30,0.65)]',
  },
  xl: {
    text: 'text-5xl sm:text-6xl',
    curve: 'h-2.5 max-w-[220px]',
    glow: 'drop-shadow-[0_4px_26px_rgba(155,17,30,0.75)]',
  },
};

export const EgyflixLogo: React.FC<EgyflixLogoProps> = ({
  size = 'md',
  onClick,
  className = '',
}) => {
  const styles = SIZE_MAP[size];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      dir="ltr"
      role="button"
      tabIndex={0}
      aria-label="EGYFLIX"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      title="EGYFLIX | ايجي فليكس"
      className={`group relative inline-flex flex-col items-start cursor-pointer select-none transition-transform duration-200 active:scale-95 shrink-0 ${className}`}
    >
      <div
        className={`font-egyflix-logo font-black uppercase flex items-baseline leading-none whitespace-nowrap tracking-tight ${styles.text} ${styles.glow}`}
      >
        <span className="text-white font-black group-hover:text-zinc-100 transition-colors">
          EGY
        </span>
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#b91c1c] via-[#9B111E] to-[#6b0d1a] font-black ml-1 group-hover:brightness-110 transition-all">
          FLIX
        </span>
      </div>
      <div className={`mt-1 w-full ${styles.curve} relative overflow-hidden rounded-full`}>
        <div className="w-full h-full bg-gradient-to-r from-transparent via-[#9B111E] to-[#6b0d1a] opacity-95 group-hover:opacity-100 transition-opacity" />
      </div>
    </div>
  );
};
