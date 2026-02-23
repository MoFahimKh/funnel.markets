'use client';

import { TokenIcon } from '@/components/common/tokenIcon.component';
import { funnelClient } from '@/lib/apolloClient';
import { gql, useQuery } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';
import { WalletCards } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useMemo } from 'react';

const GET_TOP_POOLS_BY_TVL = gql`
  query TopPoolsByTVL($limit: Int! = 4) {
    Pool(limit: $limit, order_by: { totalValueLockedUSD: desc }) {
      id
      feeTier
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      poolDayData(limit: 2, order_by: { date: desc }) {
        date
        volumeUSD
        feesUSD
      }
    }
  }
`;

const feeBipsToPct = (b: number) => `${(b / 10_000).toFixed(2)}%`;

const UnAuthenticatedCard = () => {
  const { login } = usePrivy();
  const router = useRouter();

  const { data, loading } = useQuery(GET_TOP_POOLS_BY_TVL, {
    client: funnelClient,
    fetchPolicy: 'cache-and-network',
    variables: { limit: 4 }, // Variable name changed to 'limit'
  });

  const topPools = useMemo(
    () =>
      (data?.Pool ?? []).map((p: any) => {
        // relationship 'poolDayData' is lowercase as per your previous requirement
        const day0 = Number(p.poolDayData?.[0]?.volumeUSD ?? 0);
        const day1 = Number(p.poolDayData?.[1]?.volumeUSD ?? 0);

        const changePct = day1 > 0 ? (((day0 - day1) / day1) * 100).toFixed(2) : '0.00';

        return {
          id: p.id,
          pair: `${p.token0.symbol}/${p.token1.symbol}`,
          token1Id: p.token1.id, // Corrected logic if your app expects t0/t1 swap
          token0Id: p.token0.id,
          token0Symbol: p.token0.symbol,
          token1Symbol: p.token1.symbol,
          feeTierBips: Number(p.feeTier), // Added this so goToNewPool works
          feeTier: feeBipsToPct(Number(p.feeTier)),
          change: `${Number(changePct) >= 0 ? '+' : ''}${changePct}%`,
        };
      }),
    [data],
  );

  const placeholders = Array.from({ length: 4 });

  const goToNewPool = (pool: any) => {
    const url = `/pools/new?poolId=${pool.id}&tokenA=${pool.token0Id}&tokenB=${pool.token1Id}&fee=${pool.feeTierBips}&src=funnel`;
    router.push(url);
  };

  const clickableProps = (pool: any) => ({
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => goToNewPool(pool),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goToNewPool(pool);
      }
    },
    className:
      'cursor-pointer bg-[var(--color-card-secondary)] border border-default rounded-xl px-4 py-3 hover:border-gray-600 transition-colors',
  });

  return (
    <div className="relative z-10 mx-auto h-full py-14">
      <div className="relative mx-auto mb-6 w-full max-w-2xl overflow-hidden rounded-lg bg-gradient-to-b from-black/30 to-[#00133F]">
        <div className="absolute inset-0">
          <img
            src="/assets/images/pools/poolsCardsMobileBg.svg"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
        <div className="relative p-8 text-center">
          <div className="mb-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-[#022D92] to-[#010E2C]">
              <WalletCards size={18} />
            </div>
          </div>

          <p className="mb-1 text-2xl font-semibold capitalize">Connect your wallet</p>

          <p className="mb-4 text-sm font-medium text-white/50">
            To view your positions and rewards you must connect your wallet.
          </p>

          <div className="flex justify-center gap-4">
            <button
              onClick={() => login()}
              className="rounded-md bg-white px-6 py-2 text-xs font-semibold text-black transition-all duration-200 hover:opacity-80">
              CONNECT WALLET
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">TOP POOLS BY TVL</h2>
          <button
            onClick={() => router.push('/pools/explore')}
            className="text-xs font-medium text-white/50 transition-all duration-200 hover:scale-105 hover:text-white">
            EXPLORE MORE POOLS
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loading &&
            placeholders.map((_, i) => (
              <div
                key={`ph-${i}`}
                className="border-default rounded-xl border bg-[var(--color-card-secondary)] px-4 py-3">
                <div className="flex w-full animate-pulse items-center gap-3">
                  <div className="flex items-center -space-x-4">
                    <div className="h-12 w-12 rounded-full border-2 border-gray-900 bg-gray-700" />
                    <div className="h-12 w-12 rounded-full border-2 border-gray-900 bg-gray-700" />
                  </div>
                  <div className="w-full">
                    <div className="mb-1 flex w-full items-baseline justify-between">
                      <div className="h-4 w-24 rounded bg-gray-700" />
                      <div className="h-3 w-16 rounded bg-gray-700" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-8 rounded bg-gray-700" />
                      <span className="h-4 w-10 rounded bg-gray-700" />
                    </div>
                  </div>
                </div>
              </div>
            ))}

          {!loading &&
            topPools.map((pool: any) => (
              <div
                key={pool.id}
                {...clickableProps(pool)}>
                <div className="flex w-full items-center gap-3">
                  <div className="flex items-center -space-x-4">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full">
                      <TokenIcon
                        src={null}
                        symbol={pool.token0Symbol}
                      />
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full">
                      <TokenIcon
                        src={null}
                        symbol={pool.token1Symbol}
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-semibold">{pool.pair}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-medium ${
                            pool.change.startsWith('-') ? 'text-[#FF3B3B]' : 'text-[#00FF26]'
                          }`}>
                          {pool.change}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <span className="rounded-sm bg-[#2B2B2B] px-1 py-0.5 text-xs font-semibold text-white">v3</span>
                      <span className="rounded-sm bg-[#2B2B2B] px-1 py-0.5 text-xs font-semibold text-white">
                        {pool.feeTier}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

          {!loading &&
            topPools.length === 0 &&
            placeholders.map((_, index) => (
              <div
                key={index}
                className="border-default rounded-xl border bg-[var(--color-card-secondary)] px-4 py-3">
                <div className="flex w-full items-center gap-3">
                  <div className="flex items-center -space-x-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-900">
                      <img
                        src="/assets/icons/tokens/buddy.jpeg"
                        alt=""
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-900">
                      <img
                        src="/assets/icons/tokens/usdhl.png"
                        alt=""
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="w-full">
                    <div className="mb-1 flex w-full items-baseline justify-between">
                      <div className="font-semibold">USDT/ETH</div>
                      <div className="text-muted text-xs font-medium">0.00% APR</div>
                    </div>
                    <span className="rounded-default bg-[#2B2B2B] px-1 py-0.5 text-xs font-semibold text-white">
                      v3
                    </span>
                    <span className="rounded-default ml-2 bg-[#2B2B2B] px-1 py-0.5 text-xs font-semibold text-white">
                      0.3%
                    </span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default UnAuthenticatedCard;
