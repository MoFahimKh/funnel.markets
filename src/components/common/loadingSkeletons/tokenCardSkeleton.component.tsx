'use client';

import React from 'react';

export const TokenCardSkeleton: React.FC = () => {
  return (
    <div className="border-b border-r border-default p-3 shrink-0 flex items-center gap-4 animate-pulse">
      <div className="w-[4.3rem] h-[4.3rem] p-1 rounded-full shrink-0 relative">
        <div className="absolute inset-0 rounded-full border-2 border-[#454545]"></div>
        <div className="w-full h-full bg-[#2a2a2a] rounded-full"></div>
      </div>

      <div className="flex flex-col gap-1 w-full">
        <div className="flex items-end w-full justify-between">
          <div className="flex items-center gap-3">
            <div className="h-4 bg-[#2a2a2a] rounded w-20"></div>

            <div className="h-3 bg-[#2a2a2a] rounded w-12"></div>

            <div className="flex items-center gap-2 ml-2">
              <div className="w-4 h-4 bg-[#2a2a2a] rounded"></div>
              <div className="w-4 h-4 bg-[#2a2a2a] rounded"></div>
              <div className="w-4 h-4 bg-[#2a2a2a] rounded-full"></div>
            </div>
          </div>
          <div className="h-8 bg-[#2a2a2a] rounded-md w-16"></div>
        </div>

        <div className="flex items-end w-full justify-between">
          <div className="flex items-center relative top-1 gap-2">
            <div className="h-3 bg-[#2a2a2a] rounded w-16"></div>
            <div className="flex items-center gap-2 ml-2">
              <div className="w-3 h-3 bg-[#2a2a2a] rounded"></div>
              <div className="h-3 w-px bg-[#2a2a2a]"></div>
              <div className="w-3 h-3 bg-[#2a2a2a] rounded"></div>
            </div>
          </div>
          <div className="flex items-center flex-col justify-center">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-[#2a2a2a] rounded mr-2"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-12"></div>
              <div className="h-3 w-px bg-[#2a2a2a] mx-2"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-4 mr-2"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-4"></div>
            </div>
            <div className="flex items-center gap-1 w-full mt-1">
              <div className="h-0.5 rounded-full bg-[#2a2a2a] flex-1"></div>
              <div className="h-0.5 rounded-full bg-[#2a2a2a] flex-1"></div>
            </div>
          </div>
        </div>

        <div className="flex items-center w-full justify-between">
          <div className="flex items-center gap-2">
            <div className="h-3 bg-[#2a2a2a] rounded w-8"></div>
            <div className="h-3 w-px bg-[#2a2a2a]"></div>
            <div className="flex items-center gap-2">
              <div className="w-3.5 h-3.5 bg-[#2a2a2a] rounded"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-6"></div>
            </div>
            <div className="h-3 w-px bg-[#2a2a2a]"></div>
            <div className="flex items-center gap-2">
              <div className="w-3.5 h-3.5 bg-[#2a2a2a] rounded"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-6"></div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <div className="flex items-center gap-1">
              <div className="h-3 bg-[#2a2a2a] rounded w-2"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-10"></div>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 bg-[#2a2a2a] rounded w-4"></div>
              <div className="h-3 bg-[#2a2a2a] rounded w-12"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TokenCardSkeletonList: React.FC<{ count?: number }> = ({
  count = 5,
}) => {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <TokenCardSkeleton key={`skeleton-${i}`} />
      ))}
    </>
  );
};
