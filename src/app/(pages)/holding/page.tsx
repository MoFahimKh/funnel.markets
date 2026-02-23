'use client';
import React from 'react';
import { PresetHeader } from '@/components/home';
import { TokenHoldingsTable } from '@/components/holding/tokenHoldingsTable';

const page = () => {
  return (
    <div className="w-full h-full">
      <PresetHeader />
      <TokenHoldingsTable />
    </div>
  );
};

export default page;
