import React from 'react';
import { twMerge } from 'tailwind-merge';

interface InlineShimmerProps {
  width?: string;
  height?: string;
  className?: string;
}

export const InlineShimmer: React.FC<InlineShimmerProps> = ({ width = 'w-8', height = 'h-3', className = '' }) => (
  <span
    className={twMerge(
      'inline-block',
      width,
      height,
      'mt-0.5 animate-pulse rounded bg-[#2a2a2a] align-middle',
      className,
    )}
  />
);
