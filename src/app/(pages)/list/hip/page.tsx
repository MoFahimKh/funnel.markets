'use client';
import { useTrendNavStore } from '@/app/stores/hipNavStore';
import TrendingCard from '@/components/common/trendingCard.component';
import { useMemo } from 'react';

const HARDCODED_HIP1_TOKENS = [
  {
    id: '0x99603f5cb890faca5cc5495ccc74391cdffa28bc',
    poolId: 'hbnb-pool',
    name: 'Funnel BNB',
    symbol: 'HBNB',
    image: '/assets/icons/tokens/bnb.svg',
    contractAddress: '0x99603F5Cb890faca5CC5495CcC74391cdffA28bC',
    shortAddress: '0x9960...28bC',
    parentChainAddress: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    parentChainShort: '0xbb4C...095c',
    explorerLink: 'https://purrsec.com/address/0x99603F5Cb890faca5CC5495CcC74391cdffA28bC',
    x_link: 'https://x.com/BNBCHAIN',
    parentChain: 'BNB',
    price: '$612.45',
    marketCap: '$94.2B',
    txCount: '1,245',
    holders: '892',
    volume: '$2.1M',
    totalCount: 2490,
    buyCount: 1320,
    sellCount: 1170,
    progress: 100,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 94200000000,
  },
  {
    id: 'usduc-solana',
    poolId: 'usduc-pool',
    name: 'USDUC',
    symbol: 'USDUC',
    image: '/assets/icons/tokens/usduc.png',
    contractAddress: 'CB9dDufT3ZuQXqqSfa1c5kY935TEreyBw9XJXxHKpump',
    shortAddress: '0xa35a...9f7a',
    parentChainAddress: 'CB9dDufT3ZuQXqqSfa1c5kY935TEreyBw9XJXxHKpump',
    parentChainShort: 'CB9d...pump',
    explorerLink: 'https://hyperevmscan.io/address/0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
    x_link: 'https://x.com/usduc_official',
    parentChain: 'Solana',
    price: '$0.003017',
    marketCap: '$2.9M',
    txCount: '8,432',
    holders: '2,156',
    volume: '$66K',
    totalCount: 16864,
    buyCount: 9120,
    sellCount: 7744,
    progress: 100,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 1200000,
  },
  {
    id: '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
    poolId: 'tokabu-pool',
    name: 'Tokabu',
    symbol: 'TOKABU',
    image: '/assets/icons/tokens/hype.svg',
    contractAddress: '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
    shortAddress: '0xa35a...9f7a',
    parentChainAddress: 'H8xQ6poBjB9DTPMDTKWzWPrnxu4bDEhybxiouF8Ppump',
    parentChainShort: 'H8xQ...pump',
    explorerLink: 'https://hyperevmscan.io/address/0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
    x_link: 'https://x.com/777hz_fm',
    parentChain: 'Solana',
    price: '$0.00234',
    marketCap: '$1.2M',
    txCount: '8,432',
    holders: '2,156',
    volume: '$458K',
    totalCount: 16864,
    buyCount: 9120,
    sellCount: 7744,
    progress: 1,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 1200000,
  },

  {
    id: '0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
    poolId: 'lilly-pool',
    name: 'LILLY',
    symbol: 'LILLY',
    image: '/assets/icons/tokens/hype.svg',
    contractAddress: '0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
    shortAddress: '0xf2e6...4f95',
    parentChainAddress: '0xf2E6a23B1aA09565FDb3a77AF7772709De3f4F95',
    parentChainShort: '0xf2E6...4F95',
    explorerLink: 'https://hyperevmscan.io/address/0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
    x_link: 'https://x.com/liqdlilly',
    parentChain: 'HyperEVM',
    price: '$0.00089',
    marketCap: '$890K',
    txCount: '3,210',
    holders: '1,432',
    volume: '$125K',
    totalCount: 6420,
    buyCount: 3450,
    sellCount: 2970,
    progress: 1,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 890000,
  },
  {
    id: '0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
    poolId: 'hstr-pool',
    name: 'HSTR',
    symbol: 'HSTR',
    image: '/assets/icons/tokens/hype.svg',
    contractAddress: '0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
    shortAddress: '0x3fa1...df3e',
    parentChainAddress: '0x3FA145caD2C8108A68cfc803A8e1aE246C36dF3e',
    parentChainShort: '0x3FA1...dF3e',
    explorerLink: 'https://hyperevmscan.io/address/0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
    x_link: 'https://x.com/hyper_strategy',
    parentChain: 'HyperEVM',
    price: '$0.00156',
    marketCap: '$650K',
    txCount: '2,890',
    holders: '987',
    volume: '$89K',
    totalCount: 5780,
    buyCount: 3100,
    sellCount: 2680,
    progress: 1,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 650000,
  },
  {
    id: '0x5875fc0d25a48c17da1147dd1f432c6b54fb7e67',
    poolId: 'flip-pool',
    name: 'FLIP',
    symbol: 'FLIP',
    image: '/assets/icons/tokens/hype.svg',
    contractAddress: '0x5875fc0d25a48c17da1147dd1f432c6b54fb7e67',
    shortAddress: '0x5875...7e67',
    parentChainAddress: '0x5875fc0D25A48C17da1147dd1f432c6B54FB7E67',
    parentChainShort: '0x5875...7E67',
    explorerLink: 'https://hyperevmscan.io/address/0x5875fc0d25a48c17da1147dd1f432c6b54fb7e67',
    x_link: 'https://x.com/flipgohl',
    parentChain: 'HyperEVM',
    price: '$0.00045',
    marketCap: '$320K',
    txCount: '1,567',
    holders: '654',
    volume: '$45K',
    totalCount: 3134,
    buyCount: 1680,
    sellCount: 1454,
    progress: 1,
    targetUSD: 100000,
    targetHype: 5000,
    mcapNumeric: 320000,
  },
];

const Page = () => {
  const selectedFilter = useTrendNavStore((s) => s.selectedFilter);
  const selectedSort = useTrendNavStore((s) => s.selectedSort);

  const filteredAndSortedData = useMemo(() => {
    let items = [...HARDCODED_HIP1_TOKENS];

    if (selectedFilter !== '1') {
      const chainMap: Record<string, string> = {
        '2': 'HyperEVM',
        '3': 'BNB',
        '4': 'Solana',
      };
      const selectedChain = chainMap[selectedFilter];
      items = items.filter((item) => item.parentChain === selectedChain);
    }

    if (selectedSort === '1') {
      items.sort((a, b) => b.progress - a.progress);
    } else if (selectedSort === '2') {
      items.sort((a, b) => b.mcapNumeric - a.mcapNumeric);
    } else if (selectedSort === '3') {
      items.sort((a, b) => b.mcapNumeric - a.mcapNumeric);
    }

    return items;
  }, [selectedFilter, selectedSort]);

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredAndSortedData.length === 0 ? (
          <div className="col-span-1 flex h-64 items-center justify-center text-center text-gray-500 md:col-span-2 lg:col-span-3">
            No HIP1 tokens found with the selected filters.
          </div>
        ) : (
          filteredAndSortedData.map((item) => (
            //@ts-expect-error : ignore
            <TrendingCard
              key={item.poolId}
              {...item}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default Page;
