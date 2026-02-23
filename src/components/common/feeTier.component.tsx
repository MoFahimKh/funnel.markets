import React from 'react';

export const FeeTier = ({
  fee,
  className,
}: {
  fee: number;
  className?: string;
}) => {
  return (
    <span
      className={`text-xs h-5 font-bold px-1.5 py-0.5 rounded-md bg-[#2B2B2B] text-[#00FF26] ${className}`}
    >
      {fee}%
    </span>
  );
};
