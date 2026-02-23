'use client';
import { quickBuyAmountStore } from '@/app/stores/quickBuyStore';
import { NewPairTokensTable } from '@/components/newPairs/newPairTokensTable';
import React from 'react';

const NewPairPage = () => {
  const { buyAmount, setBuyAmount } = quickBuyAmountStore();
  return (
    <div className=" w-full h-full">
      <NewPairTokensTable
        dataSourceType="v3"
        buyAmount={buyAmount}
        setBuyAmount={setBuyAmount}
      />
    </div>
  );
};

export default NewPairPage;
