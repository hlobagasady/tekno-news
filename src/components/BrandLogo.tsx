import React from 'react';

interface BrandLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ inverted = false, size = 'md' }) => {
  const sizeClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-1.5 select-none">
      <img
        src="/icons/brand-mark.png"
        alt=""
        className="w-7 h-7 object-contain shrink-0"
      />
      <span
        className={`font-extrabold tracking-tight uppercase ${sizeClass} ${
          inverted ? 'text-white' : 'text-[#141928]'
        }`}
      >
        TEKNO<span className="text-[#e4c150]">NEWS</span>
      </span>
    </div>
  );
};
