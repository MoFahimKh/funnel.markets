import { useState } from 'react';
import { twMerge } from 'tailwind-merge';

export const FollowingTable = () => {
  const [selectedFilter, setSelectedFilter] = useState('Activity');
  return (
    <div className="flex flex-col">
      <div className="flex px-6 py-2 items-center">
        <h1
          onClick={() => setSelectedFilter('Activity')}
          className={twMerge(
            'font-medium text-xxs px-3 py-1 rounded-md',
            selectedFilter === 'Activity' && 'bg-[#2B2B2B]',
          )}
        >
          Activity
        </h1>
        <h1
          onClick={() => setSelectedFilter('Liquidity')}
          className={twMerge(
            'font-medium text-xxs px-3 py-1',
            selectedFilter === 'Holders' && 'bg-[#2B2B2B]',
          )}
        >
          Holders
        </h1>
      </div>
      <div className="flex items-center justify-center h-[14rem] flex-col gap-2">
        <h1 className="font-medium text-sm">You are not logged in!</h1>
        <button className="uppercase font-medium text-xs px-3 py-2 border-default border rounded-md">
          Log In
        </button>
      </div>
    </div>
  );
};
