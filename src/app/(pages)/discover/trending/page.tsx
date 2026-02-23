'use client';
import { quickBuyAmountStore } from '@/app/stores/quickBuyStore';
import { TrendingTokensTable } from '@/components/trendingTokens/trendingTokensTable';
import { useEffect } from 'react';

const TrendingPage = () => {
  const { buyAmount, setBuyAmount } = quickBuyAmountStore();
  useEffect(() => {
    localStorage.removeItem('ACTIVE_POOL_SRC');
  }, []);
  return (
    <div className="h-full w-full">
      <TrendingTokensTable
        dataSourceType="v3"
        buyAmount={buyAmount}
        setBuyAmount={setBuyAmount}
      />
    </div>
  );
};

export default TrendingPage;
