'use client';

import { ethers } from 'ethers';
import { usePathname, useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { GET_TOKEN_STATS } from '@/app/graphql/queries';
import { useSearchStore } from '@/app/stores/searchStore';
import { useBalance } from '@/hooks/useBalance';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDexMarketCap } from '@/hooks/useDexMarketCap';
import { useEnvioPoolSearch } from '@/hooks/useEnvioPoolSearch';
import { useDisplayRows } from '@/hooks/useHeaderDisplayRows';
import { useInitializeUserStorage } from '@/hooks/useInitializeUserStorage';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { usePoolHeaderStatsBatch } from '@/hooks/usePoolHeaderStatsBatch';
import { usePrivyTelegramLink } from '@/hooks/usePrivyTelegramLink';
import { envioClientNew } from '@/lib/apolloClient';
import { useQuery } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';

import { removePrefix } from '@/helper/tokenHelper';
import { useMultiDexMarketCap } from '@/hooks/useMultiDexMarketCap';
import { ExchangeModal } from './exchangeModal.component';
import { NavTabs } from './navTabs.component';
import { WalletSection } from './walletSection.component';
import { WrapModal } from './wrapModal.component';

type PoolSrc = 'v3' | 'v2';

const STABLES = new Set([
  'USDC',
  'USDC.E',
  'USDT',
  'DAI',
  'FRAX',
  'USDe',
  'USDL',
  'USD+',
  'WETH',
  'ETH',
  'WBTC',
  'WHYPE',
  'KHYPE',
]);

const getPrimaryAndCounter = (pool: any) => {
  const s0 = (pool.token0?.symbol ?? '').toUpperCase();
  const s1 = (pool.token1?.symbol ?? '').toUpperCase();

  if (s0 === 'WHYPE') return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (s1 === 'WHYPE') return { primary: pool.token0, counter: pool.token1, side: 0 };

  if (STABLES.has(s0) && !STABLES.has(s1)) return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (STABLES.has(s1) && !STABLES.has(s0)) return { primary: pool.token0, counter: pool.token1, side: 0 };

  return { primary: pool.token1, counter: pool.token0, side: 1 };
};

const Header: React.FC = () => {
  const { user, authenticated, ready } = usePrivy();
  const router = useRouter();
  const path = usePathname();

  usePrivyTelegramLink();
  useInitializeUserStorage();
  const { balance: hypeBalance, refetchBalance: refetchHypeBalance } = useBalance();

  const searchValue = useSearchStore((state) => state.searchValue);
  const setSearchValue = useSearchStore((state) => state.setSearchValue);

  const [inputValue, setInputValue] = useState(searchValue);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const [depositeModalOpen, setDepositeModalOpen] = useState(false);
  const [wrapModalOpen, setWrapModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'Deposit' | 'Withdraw'>('Deposit');
  const [wrapModalInitialTab, setWrapModalInitialTab] = useState<'Wrap' | 'Unwrap'>('Wrap');

  const debouncedInput = useDebouncedValue(inputValue, 500);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const fetchedIdsRef = useRef<Set<string>>(new Set());

  useOnClickOutside(searchContainerRef, () => {
    setShowSearchResults(false);
  });

  const { rows: envioRows, loading: envioLoading } = useEnvioPoolSearch(debouncedInput);

  const poolsForStats = useMemo(
    () =>
      (envioRows ?? []).map((r: any) => ({
        id: r.pool.id.toLowerCase(),
        src: (r._src === 'v2' ? 'v2' : 'v3') as PoolSrc,
        dex: (r.pool.dexName || '').toLowerCase(),
      })),
    [envioRows],
  );

  const primaryTokenIds = useMemo(() => {
    if (!envioRows) return [];

    return envioRows
      .map((d) => {
        const pool = d.pool;
        if (!pool) return null;
        const primary = getPrimaryAndCounter(pool).primary;
        return primary?.id ? removePrefix(primary.id.toLowerCase()) : null;
      })
      .filter((id): id is string => Boolean(id));
  }, [envioRows]);

  const { statsMap: poolStatsMap, loading: statsLoading } = usePoolHeaderStatsBatch(poolsForStats);
  const { data: hypePriceData, error: hypePriceError } = useQuery(GET_TOKEN_STATS, { client: envioClientNew });

  const hypeClosePrice = useMemo(() => parseFloat(hypePriceData?.Bundle_by_pk?.ethPriceUSD || '0'), [hypePriceData]);

  const hypeUsdValue = useMemo(() => {
    try {
      if (!hypeBalance || !hypeClosePrice || hypeClosePrice <= 0) return 0;
      const balanceBN = ethers.parseUnits(hypeBalance, 18);
      const priceBN = ethers.parseUnits(hypeClosePrice.toString(), 18);
      const usdValueBN = (balanceBN * priceBN) / ethers.parseUnits('1', 18);
      return Number(ethers.formatUnits(usdValueBN, 18));
    } catch {
      return 0;
    }
  }, [hypeBalance, hypeClosePrice]);

  useEffect(() => {
    setSearchValue(debouncedInput);
  }, [debouncedInput, setSearchValue]);

  useEffect(() => {
    setInputValue(searchValue);
  }, [searchValue]);

  useEffect(() => {
    setSearchValue('');
    setInputValue('');
    setShowSearchResults(false);
    fetchedIdsRef.current.clear();
  }, [path, setSearchValue]);

  useEffect(() => {
    if (debouncedInput.trim() !== '') setShowSearchResults(true);
  }, [debouncedInput]);

  const { displayRows, hasTokabu } = useDisplayRows(envioRows as any, poolStatsMap);

  const { marketCaps } = useMultiDexMarketCap(primaryTokenIds);
  const { dexMarketCap } = useDexMarketCap({ enabled: hasTokabu });

  const refetchAllBalances = useCallback(async () => {
    await refetchHypeBalance();
  }, [refetchHypeBalance]);

  const isSearching = envioLoading || statsLoading;

  return (
    <>
      <div>
        <div className="card-bg border-default z-50 flex h-14 w-full items-center justify-between border-b pr-4 pl-5">
          <NavTabs />

          <div className="relative top-0.5 flex items-center space-x-4">
            {/* <div
              ref={searchContainerRef}
              className="relative hidden lg:block">
              <SearchBar
                value={inputValue}
                onChange={(v) => {
                  setInputValue(v);
                }}
                onFocus={() => {
                  if (inputValue.trim() !== '') setShowSearchResults(true);
                }}
                isLoading={isSearching}
              />

              <ResultsPopover
                isOpen={showSearchResults}
                authenticated={authenticated}
                displayRows={displayRows}
                totalSupplyMap={{}}
                marketCap={marketCaps}
                dexMarketCap={dexMarketCap}
                onSelect={(tokenId, src, poolId, dexName) => {
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('ACTIVE_POOL_SRC', src === 'v2' ? 'uniV2' : 'uniV3');
                  }
                  const qs = new URLSearchParams();
                  if (poolId) qs.set('poolId', `999-${poolId}`);
                  if (src === 'v2') {
                    qs.set('src', 'hyperswapv2');
                  } else {
                    const dex = (dexName || '').toLowerCase();
                    qs.set(
                      'src',
                      dex.includes('kitten')
                        ? 'kittenswapv3'
                        : dex.includes('project')
                          ? 'projectxv3'
                          : dex.includes('fundexv3hip1')
                            ? 'funnelv3'
                            : dex.includes('fundex')
                              ? 'funnelv3'
                              : 'hyperswapv3',
                    );
                  }
                  const url = qs.toString() ? `/hype/token/${tokenId}?${qs.toString()}` : `/hype/token/${tokenId}`;
                  router.push(url);
                  setShowSearchResults(false);
                  setInputValue('');
                  setSearchValue('');
                }}
                isSearching={isSearching}
              />
            </div> */}

            <WalletSection
              openDepositModal={(initial) => {
                setModalInitialTab(initial);
                setDepositeModalOpen(true);
              }}
              openWrapModal={(initial) => {
                setWrapModalInitialTab(initial);
                setWrapModalOpen(true);
              }}
              usdValue={hypePriceError ? undefined : hypeUsdValue}
              usdValueError={!!hypePriceError}
            />
          </div>
        </div>

        <ExchangeModal
          depositeModalOpen={depositeModalOpen}
          onClose={() => setDepositeModalOpen(false)}
          user={user}
          initialTab={modalInitialTab}
          onBalanceUpdate={refetchAllBalances}
        />

        <WrapModal
          depositeModalOpen={wrapModalOpen}
          onClose={() => setWrapModalOpen(false)}
          user={user}
          initialTab={wrapModalInitialTab}
          onBalanceUpdate={refetchAllBalances}
        />
      </div>
      {/* {authenticated && path.includes('/hype/token/') && <TokenWatchList trendSourceType="v3" />} */}
    </>
  );
};

export default Header;
