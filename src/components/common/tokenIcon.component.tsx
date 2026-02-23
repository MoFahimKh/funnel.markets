import { getLocalTokenIcon } from '@/utils/getLocalTokenIcon';
import React from 'react';
import { twMerge } from 'tailwind-merge';

interface TokenIconProps {
  symbol?: string | null;
  size?: number | string;
  className?: string;
  src?: string | null;
}

export const TokenIcon: React.FC<TokenIconProps> = ({ symbol = null, size, className = '', src = null }) => {
  return (
    <div
      className={twMerge(size ? `w-${size} h-${size}` : 'h-9 w-9', 'shrink-0 overflow-hidden rounded-full', className)}>
      <img
        src={src === null ? getLocalTokenIcon(symbol) : src}
        className="h-full w-full object-cover"
        alt={symbol ?? 'Token Icon'}
      />
    </div>
  );
};
