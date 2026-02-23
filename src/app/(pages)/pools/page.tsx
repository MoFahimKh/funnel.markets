'use client';

import { GET_POOLS_WITH_VOLUME, GET_TOP_POOLS_BY_TVL, GET_USER_POSITIONS } from '@/app/graphql/pools';
import { CheckDropdown, type CheckDropdownOption } from '@/components/common/checkDropdown.component';
import { FeeTier } from '@/components/common/feeTier.component';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import ClaimAllModal from '@/components/pools/claimAllModal.component';
import UnAuthenticatedCard from '@/components/pools/connectWalletCard.component';
import { NoPositionsCard } from '@/components/pools/noPositionCard.component';
import { PoolsMobileTabs, type MobileTabId } from '@/components/pools/poolsMobileTabs.component';
import { PositionsList } from '@/components/pools/positionsRow.component';
import { POSITION_MANAGER, POSITION_MANAGER_NEW } from '@/constants/addLp';
import { amountsFromLiquidity } from '@/helper/v3MathHelper';
import { useClaimAllOneTx } from '@/hooks/useClaimAllInOneTx';
import { funnelClient, funnelClientNew } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { WalletCards } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export type Position = {
  id: string;
  pair: string;
  version: string;
  feeTier: number | string;
  status: 'IN RANGE' | 'OUT OF RANGE' | 'CLOSED';
  positionValue: string;
  fees: string;
  apr: string;
  min: string;
  max: string;
  token0Symbol?: string;
  token1Symbol?: string;
  token0Id?: string;
  token1Id?: string;
  token0Image?: string | null;
  token1Image?: string | null;
  valueUsdNum?: number;
  icons?: string[];
  src?: 'new';
};

const POSITION_MANAGER_ABI = [
  'function collect((uint256 tokenId,address recipient,uint128 amount0Max,uint128 amount1Max)) returns (uint256 amount0, uint256 amount1)',
  'function multicall(bytes[] data) payable returns (bytes[] results)',
];

//@ts-expect-error : ignore
const MAX_UINT128 = (1n << 128n) - 1n;
const MULTICALL3_ADDRESS = '0xcA11bde05977b3631167028862bE2a173976CA11' as const;

const MULTICALL3_ABI = [
  'function aggregate3(tuple(address target,bool allowFailure,bytes callData)[] calls) payable returns (tuple(bool success,bytes returnData)[] returnData)',
] as const;

const PM_ERC721_ABI = [
  'function isApprovedForAll(address owner,address operator) view returns (bool)',
  'function setApprovalForAll(address operator,bool approved)',
] as const;

const fmtUSD = (n: number) => {
  if (!Number.isFinite(n)) return '$0.00';
  if (n > 0 && n < 0.01) return '<$0.01';
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
};
const feeBipsToPct = (b: number) => (b / 10_000).toFixed(2);
const isStable = (sym?: string) =>
  !!sym && /^(?:USD|USDT|USDC|DAI|USDe|USDB|USDS|USD₮0|USD₮|TUSD|FDUSD)$/i.test(sym.replace(/[^A-Za-z0-9]/g, ''));

const MOBILE_BREAKPOINT = 1024;

// token1 per 1 token0
function tickToPrice(tick: number, dec0: number, dec1: number) {
  return Math.pow(1.0001, tick) * Math.pow(10, dec0 - dec1);
}

function usdPerTokenFromPool(pool: any, ethUsd: number) {
  const dec0 = Number(pool.token0.decimals ?? 18);
  const dec1 = Number(pool.token1.decimals ?? 18);
  const tick = Number(pool.tick ?? 0);
  const p = tickToPrice(tick, dec0, dec1);

  let usd0 = Number(pool.token0.derivedETH ?? 0) * ethUsd;
  let usd1 = Number(pool.token1.derivedETH ?? 0) * ethUsd;

  if (!usd0 && isStable(pool.token0.symbol)) usd0 = 1;
  if (!usd1 && isStable(pool.token1.symbol)) usd1 = 1;

  if (!usd0 && usd1 && isFinite(p) && p !== 0) usd0 = usd1 * p;
  if (!usd1 && usd0 && isFinite(p) && p !== 0) usd1 = usd0 / p;

  return { usd0: isFinite(usd0) ? usd0 : 0, usd1: isFinite(usd1) ? usd1 : 0 };
}

type PoolCard = {
  id: string;
  token0Id: string;
  token1Id: string;
  token0Symbol: string;
  token1Symbol: string;
  pair: string;
  feeTierBips: number;
  feeTier: number;
  change: string;
  totalValueLocked: number;
  volume: number;
  apr: string;
};

type MobileConnectCardProps = {
  isAuthenticated: boolean;
  onConnect: () => void;
  onNewPosition: () => void;
  onViewPositions: () => void;
};

const MobileConnectCard: React.FC<MobileConnectCardProps> = ({
  isAuthenticated,
  onConnect,
  onNewPosition,
  onViewPositions,
}) => {
  const heading = isAuthenticated ? "You're connected" : 'Connect your wallet';
  const description = isAuthenticated
    ? 'Manage your liquidity positions and explore new pools without leaving your phone.'
    : 'To view your positions and rewards you must connect your wallet.';
  const secondaryLabel = isAuthenticated ? 'View Positions' : 'Connect Wallet';
  const secondaryAction = isAuthenticated ? onViewPositions : onConnect;

  return (
    <div className="relative flex h-[321px] items-center justify-center overflow-hidden rounded-[10px] text-white shadow-[0_18px_36px_rgba(2,9,28,0.45)]">
      <img
        src="/assets/images/pools/poolsCardsMobileBg.svg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="relative w-[289px] px-5 py-6 text-center">
        <div
          className="mx-auto mt-6 mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur"
          style={{
            background: 'linear-gradient(180deg, rgba(2, 45, 146, 0.6) 0%, rgba(1, 14, 44, 0.6) 100%)',
            boxShadow: '0px 4px 14px 8px #00000040',
          }}>
          <WalletCards className="h-6 w-6" />
        </div>
        <div className="text-[25px] font-medium">{heading}</div>
        <p className="text-xs leading-relaxed font-medium text-white/80">{description}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onNewPosition}
            className="w-full rounded-[6.5px] bg-[#2B2B2B] py-2 text-[0.75rem] font-bold tracking-[0.12em] text-white uppercase shadow-[0_12px_24px_rgba(0,0,0,0.45)] transition-opacity hover:opacity-90">
            New Position
          </button>
          <button
            type="button"
            onClick={secondaryAction}
            className="w-full rounded-[6.5px] bg-white py-2 text-[0.75rem] font-bold tracking-[0.12em] text-[#0D0D0F] uppercase shadow-[0_10px_20px_rgba(10,24,66,0.25)] transition-opacity hover:opacity-90">
            {secondaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

type MobilePoolCardProps = {
  pool: PoolCard;
  onSelect: () => void;
};

const MobilePoolCard: React.FC<MobilePoolCardProps> = ({ pool, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className="w-full rounded-2xl border border-[#1E1F2A] bg-transparent px-4 py-3 text-left transition-colors hover:border-[#2A2B36]">
    <div className="flex items-center gap-3">
      <div className="flex items-center -space-x-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-[#161722]">
          <TokenIcon
            src={null}
            symbol={pool.token0Symbol}
            size={8}
          />
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-[#161722]">
          <TokenIcon
            src={null}
            symbol={pool.token1Symbol}
            size={8}
          />
        </div>
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-white">{pool.pair}</span>
          <span className="text-[0.65rem] font-bold text-white/60 uppercase">{pool.apr} APR</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="rounded-lg bg-[#2B2B2B] px-[5px] py-[2px] text-[0.63rem] font-semibold text-white uppercase">
            v3
          </span>
          <span className="rounded-lg bg-[#2B2B2B] px-[5px] py-[2px] text-[0.63rem] font-semibold text-white">
            {pool.feeTier.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  </button>
);

type MobileExploreTabProps = {
  isAuthenticated: boolean;
  pools: PoolCard[];
  onConnect: () => void;
  onNewPosition: () => void;
  onSelectPool: (pool: PoolCard) => void;
  onViewPositions: () => void;
};

const MobileExploreTab: React.FC<MobileExploreTabProps> = ({
  isAuthenticated,
  pools,
  onConnect,
  onNewPosition,
  onSelectPool,
  onViewPositions,
}) => (
  <div>
    {!isAuthenticated && (
      <MobileConnectCard
        isAuthenticated={isAuthenticated}
        onConnect={onConnect}
        onNewPosition={onNewPosition}
        onViewPositions={onViewPositions}
      />
    )}
    <section className="mt-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] font-bold text-white uppercase">Top Pools by TVL</h3>
      </div>
      <div className="mt-2 space-y-3">
        {pools.length > 0 ? (
          pools.map((pool) => (
            <MobilePoolCard
              key={pool.id}
              pool={pool}
              onSelect={() => onSelectPool(pool)}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/60">
            No pools available right now. Check back soon.
          </div>
        )}
      </div>
    </section>
  </div>
);

type MobilePositionsTabProps = {
  isAuthenticated: boolean;
  positions: Position[];
  filteredPositions: Position[];
  selectedStatuses: string[];
  selectedTokens: string[];
  tokenOptions: CheckDropdownOption[];
  onStatusesChange: (values: string[]) => void;
  onTokensChange: (values: string[]) => void;
  onConnect: () => void;
  onNewPosition: () => void;
};

const MobilePositionsTab: React.FC<MobilePositionsTabProps> = ({
  isAuthenticated,
  positions,
  filteredPositions,
  selectedStatuses,
  selectedTokens,
  tokenOptions,
  onStatusesChange,
  onTokensChange,
  onConnect,
  onNewPosition,
}) => {
  if (!isAuthenticated) {
    return (
      <NoPositionsCard
        onConnect={onConnect}
        connectLabel="Connect Wallet"
      />
    );
  }

  const hasPositions = positions.length > 0;
  const hasFilteredPositions = filteredPositions.length > 0;

  return (
    <div className="space-y-6">
      {hasPositions && (
        <div className="rounded-2xl sm:space-y-4 sm:border sm:border-[#1E1F2A] sm:bg-[#11121A] sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="my-2 text-[1rem] font-bold text-white uppercase sm:my-0 sm:text-[0.75rem]">
                Your Positions
              </h3>
            </div>
            <div className="flex flex-row-reverse items-center gap-2 rounded-[10px] border border-[#45454580] p-4 sm:flex-row sm:gap-3 sm:border-none sm:p-0">
              {/* {hasPositions && (
                <button className="px-4 py-2 bg-white text-black rounded-md">
                  Claim All
                </button>
              )} */}
              {tokenOptions.length > 0 && (
                <CheckDropdown
                  options={tokenOptions}
                  selected={selectedTokens}
                  placeholder="Tokens"
                  onChange={onTokensChange}
                  width="w-full sm:w-40"
                />
              )}
              <CheckDropdown
                options={[
                  { value: 'IN RANGE', label: 'In Range', color: '#00FF26' },
                  {
                    value: 'OUT OF RANGE',
                    label: 'Out of Range',
                    color: '#FF3B3B',
                  },
                  { value: 'CLOSED', label: 'Closed', color: '#9CA3AF' },
                ]}
                selected={selectedStatuses}
                placeholder="Status"
                onChange={onStatusesChange}
                width="w-full sm:w-40"
              />
              {/* <button
                type="button"
                onClick={onNewPosition}
                className="flex flex-row items-center justify-center w-full rounded-md bg-white py-1 sm:py-2 transition-opacity hover:opacity-90 sm:w-auto sm:px-4"
              >
                <CirclePlus
                  color="white"
                  fill="black"
                  className="block sm:hidden w-4 mr-1"
                />
                <span className="text-[0.75rem] font-bold uppercase tracking-[0.12em] text-black hidden sm:block">
                  New Position
                </span>
                <span className="text-[0.75rem] font-bold tracking-[0.12em] text-black block sm:hidden">
                  New
                </span>
              </button> */}
            </div>
          </div>
        </div>
      )}

      {hasFilteredPositions ? (
        <PositionsList positions={filteredPositions} />
      ) : hasPositions ? (
        <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/60">
          No positions match the selected filter.
        </div>
      ) : (
        <NoPositionsCard
          onConnect={onNewPosition}
          connectLabel="New Positions"
        />
      )}
    </div>
  );
};

const DeFiDashboard = () => {
  const { ready, authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const owner = wallets?.[0]?.address ? String(wallets[0].address).toLowerCase() : null;
  const router = useRouter();
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTabId>('explore');
  const [isMobile, setIsMobile] = useState(false);
  const hasInitializedMobileStateRef = useRef(false);
  const [claimAllModal, setClaimAllModal] = useState(false);

  const getBrowserProvider = useCallback(async () => {
    let provider: ethers.BrowserProvider | null = null;
    try {
      const w = wallets?.[0];
      const eip1193 = await w?.getEthereumProvider?.();
      provider = eip1193 ? new ethers.BrowserProvider(eip1193) : null;
    } catch {}
    if (!provider && typeof window !== 'undefined' && (window as any).ethereum) {
      provider = new ethers.BrowserProvider((window as any).ethereum);
    }
    if (!provider) throw new Error('No EIP-1193 provider found.');
    return provider;
  }, [wallets]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateIsMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);

    return () => {
      window.removeEventListener('resize', updateIsMobile);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (!isMobile) {
      hasInitializedMobileStateRef.current = false;
      return;
    }

    if (!authenticated) {
      hasInitializedMobileStateRef.current = false;
      setActiveMobileTab('explore');
      return;
    }

    if (!hasInitializedMobileStateRef.current) {
      setActiveMobileTab('positions');
      hasInitializedMobileStateRef.current = true;
    }
  }, [authenticated, isMobile, ready]);

  const handleMobileTabSelect = useCallback(
    (tab: MobileTabId) => {
      if (tab === 'explore') {
        if (authenticated) {
          router.push('/pools/explore');
        } else {
          setActiveMobileTab('explore');
        }
        return;
      }

      setActiveMobileTab('positions');
    },
    [authenticated, router],
  );

  const { data: posDataA, refetch: refetchPositionsA } = useQuery(GET_USER_POSITIONS, {
    client: funnelClient,

    variables: { owner: owner ?? '' },
    skip: !authenticated || !owner,
    fetchPolicy: 'cache-and-network',
  });

  const { data: posDataB, refetch: refetchPositionsB } = useQuery(GET_USER_POSITIONS, {
    client: funnelClientNew,
    variables: { owner: owner ?? '' },
    skip: !authenticated || !owner,
    fetchPolicy: 'cache-and-network',
  });

  const { data: volumeDataA } = useQuery(GET_POOLS_WITH_VOLUME, {
    client: funnelClient,
    fetchPolicy: 'cache-and-network',
    variables: { first: 6 },
  });

  const { data: volumeDataB } = useQuery(GET_POOLS_WITH_VOLUME, {
    client: funnelClientNew,
    fetchPolicy: 'cache-and-network',
    variables: { first: 6 },
  });

  const { data: tvlDataA } = useQuery(GET_TOP_POOLS_BY_TVL, {
    client: funnelClient,
    fetchPolicy: 'cache-and-network',
    variables: { first: 6 },
  });

  const { data: tvlDataB } = useQuery(GET_TOP_POOLS_BY_TVL, {
    client: funnelClientNew,
    fetchPolicy: 'cache-and-network',
    variables: { first: 6 },
  });

  const [feesMap, setFeesMap] = useState<Record<string, number>>({});

  const mergedRawPositions: Array<any & { __src?: 'new' }> = useMemo(() => {
    // Update: Change .positions to .Position
    const a = (posDataA?.Position ?? []).map((p: any) => ({ ...p }));

    // If you are still using posDataB from a working client, update it too:
    const b = (posDataB?.Position ?? []).map((p: any) => ({
      ...p,
      __src: 'new',
    }));

    const byId = new Map<string, any>();
    for (const p of [...a, ...b]) {
      const liq = BigInt(String(p.liquidity ?? '0'));
      const cur = byId.get(p.id);
      if (!cur) {
        byId.set(p.id, p);
      } else {
        const liqCur = BigInt(String(cur.liquidity ?? '0'));
        if (liqCur === BigInt(0) && liq > BigInt(0)) byId.set(p.id, p);
      }
    }
    return [...byId.values()];
  }, [posDataA, posDataB]);

  const ethUsdMerged = useMemo(() => {
    // Update: Change .bundle to .Bundle_by_pk
    const ea = Number(posDataA?.Bundle_by_pk?.ethPriceUSD ?? 0);
    const eb = Number(posDataB?.Bundle_by_pk?.ethPriceUSD ?? 0);
    return ea || eb || 0;
  }, [posDataA, posDataB]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const positions = mergedRawPositions ?? [];
        if (!positions.length) {
          if (!cancelled) setFeesMap({});
          return;
        }

        let provider: ethers.BrowserProvider | null = null;
        try {
          const w = wallets?.[0];
          const eip1193 = await w?.getEthereumProvider?.();
          provider = eip1193 ? new ethers.BrowserProvider(eip1193) : null;
        } catch {}
        if (!provider && typeof window !== 'undefined' && (window as any).ethereum) {
          provider = new ethers.BrowserProvider((window as any).ethereum);
        }
        if (!provider) return;

        const pmMain = new ethers.Contract(POSITION_MANAGER, POSITION_MANAGER_ABI, provider);
        const pmNew = new ethers.Contract(POSITION_MANAGER_NEW, POSITION_MANAGER_ABI, provider);

        const next: Record<string, number> = {};
        for (const pos of positions) {
          try {
            const tokenId = BigInt(pos.id);
            const recipient = owner ?? ethers.ZeroAddress;

            const pm = pos.__src === 'new' ? pmNew : pmMain;

            const [o0, o1]: [bigint, bigint] = await pm.collect.staticCall({
              tokenId,
              recipient,
              amount0Max: MAX_UINT128,
              amount1Max: MAX_UINT128,
            });

            const dec0 = Number(pos.pool.token0.decimals ?? 18);
            const dec1 = Number(pos.pool.token1.decimals ?? 18);
            const a0 = Number(ethers.formatUnits(o0, dec0));
            const a1 = Number(ethers.formatUnits(o1, dec1));

            const { usd0, usd1 } = usdPerTokenFromPool(pos.pool, ethUsdMerged);
            const usd = Math.max(0, a0 * (usd0 || 0) + a1 * (usd1 || 0));
            next[pos.id] = usd;
          } catch {
            next[pos.id] = 0;
          }
          if (cancelled) return;
        }

        if (!cancelled) setFeesMap(next);
      } catch {
        if (!cancelled) setFeesMap({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mergedRawPositions, wallets, owner, ethUsdMerged]);

  const positions: Position[] = useMemo(() => {
    // Envio returns data under the capitalized 'Position' key
    const list = mergedRawPositions ?? [];
    if (!list.length) return [];

    const ethUsd = ethUsdMerged;
    const MIN_TICK = -887272;
    const MAX_TICK = 887272;

    const fmt = (n: number) => {
      if (!isFinite(n)) return '—';
      if (n === 0) return '0';
      if (n >= 1e9 || n <= 1e-6) return n.toExponential(2);
      return n.toFixed(6).replace(/\.?0+$/, '');
    };

    const enriched = list
      .map((pos: any) => {
        const pool = pos.pool;
        if (!pool) return null;

        const tickCurrent = Number(pool.tick ?? 0);

        /**
         * Envio flattened tick logic:
         * Envio usually stores tickLower/Upper as direct BigInt/Int fields
         * rather than the Subgraph-style object { tickIdx }.
         */
        const tickLower = Number(pos.tickLower?.tickIdx ?? pos.tickLower ?? MIN_TICK);
        const tickUpper = Number(pos.tickUpper?.tickIdx ?? pos.tickUpper ?? MAX_TICK);

        const dec0 = Number(pool.token0.decimals ?? 18);
        const dec1 = Number(pool.token1.decimals ?? 18);

        // Calculate token amounts from liquidity and current tick
        const { amt0, amt1 } = amountsFromLiquidity({
          L: BigInt(String(pos.liquidity ?? '0')),
          tickLower,
          tickUpper,
          tickCurrent,
          dec0,
          dec1,
        });

        const { usd0, usd1 } = usdPerTokenFromPool(pool, ethUsd);
        const valueUsdNum = Math.max(0, amt0 * usd0 + amt1 * usd1);

        const inRange = tickCurrent >= tickLower && tickCurrent < tickUpper;

        // Price formatting logic
        const priceAt = (t: number) => Math.pow(1.0001, t) * Math.pow(10, dec0 - dec1);
        const EPS = 1e-12;
        const minRaw = priceAt(tickLower);
        const maxRaw = priceAt(tickUpper);

        const minPriceStr =
          tickLower <= MIN_TICK + 1 || !isFinite(minRaw) || minRaw <= EPS
            ? `0 ${pool.token1.symbol} = 1 ${pool.token0.symbol}`
            : `${fmt(minRaw)} ${pool.token1.symbol} = 1 ${pool.token0.symbol}`;

        const maxPriceStr =
          tickUpper >= MAX_TICK - 1 || !isFinite(maxRaw) || maxRaw >= 1 / EPS
            ? `∞ ${pool.token1.symbol} = 1 ${pool.token0.symbol}`
            : `${fmt(maxRaw)} ${pool.token1.symbol} = 1 ${pool.token0.symbol}`;

        // Pointing to lowercase poolDayData as requested
        const latestFeesUSD = Number(pool.poolDayData?.[0]?.feesUSD ?? 0);
        const tvl = Number(pool.totalValueLockedUSD ?? 0);
        const apr = tvl > 0 ? ((latestFeesUSD / tvl) * 365 * 100).toFixed(2) + '%' : '—';

        // Fee Tier conversion (e.g., 3000 -> 0.3)
        const feeTierPercent = Number((Number(pool.feeTier ?? 0) / 10_000).toFixed(2));

        // Fee collection data
        const pendingUsd = feesMap[pos.id] ?? 0;
        const feesText = pendingUsd > 0 && pendingUsd < 0.01 ? '<$0.01' : fmtUSD(pendingUsd);

        const liquidityZero = (() => {
          const liqStr = String(pos.liquidity ?? '0');
          try {
            return BigInt(liqStr) === BigInt(0);
          } catch {
            return Number(liqStr) === 0;
          }
        })();

        const computedStatus: Position['status'] = liquidityZero ? 'CLOSED' : inRange ? 'IN RANGE' : 'OUT OF RANGE';

        const position: Position = {
          id: String(pos.id),
          pair: `${pool.token0.symbol}/${pool.token1.symbol}`,
          version: 'v3',
          feeTier: feeTierPercent,
          status: computedStatus,
          positionValue: fmtUSD(valueUsdNum),
          fees: feesText,
          apr,
          min: minPriceStr,
          max: maxPriceStr,
          token0Symbol: pool.token0.symbol,
          token1Symbol: pool.token1.symbol,
          token0Id: pool.token0.id,
          token1Id: pool.token1.id,
          token0Image: null,
          token1Image: null,
          valueUsdNum,
          src: pos.__src,
        };

        return { position, valueUsdNum };
      })
      .filter(Boolean); // Filter out nulls if pool data was missing

    // Sort by USD value descending
    enriched.sort((a: any, b: any) => (b?.valueUsdNum ?? 0) - (a?.valueUsdNum ?? 0));

    return enriched.map((e: any) => e.position);
  }, [mergedRawPositions, feesMap, ethUsdMerged]);

  const tokenFilterOptions = useMemo<CheckDropdownOption[]>(() => {
    if (!positions.length) return [];
    const tokens = new Set<string>();
    positions.forEach((pos) => {
      if (pos.token0Symbol) tokens.add(pos.token0Symbol);
      if (pos.token1Symbol) tokens.add(pos.token1Symbol);
    });
    const sorted = Array.from(tokens).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    if (!sorted.length) return [];
    return [{ value: '', label: 'All Tokens' }, ...sorted.map((symbol) => ({ value: symbol, label: symbol }))];
  }, [positions]);

  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(['IN RANGE']);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedTokens.length) return;
    const validTokens = new Set(tokenFilterOptions.map((opt) => opt.value));
    const hasInvalidSelection = selectedTokens.some((t) => !validTokens.has(t));
    if (hasInvalidSelection) {
      setSelectedTokens((tokens) => tokens.filter((t) => validTokens.has(t)));
    }
  }, [selectedTokens, tokenFilterOptions]);

  const filteredPositions = useMemo(() => {
    const hasActiveStatusFilter = selectedStatuses.length > 0;

    const hasActiveTokenFilter = selectedTokens.length > 0;

    if (!hasActiveStatusFilter) {
      return positions;
    }

    const tokenMatches = (p: Position): boolean => {
      if (!hasActiveTokenFilter) return true;

      const tks = [p.token0Symbol?.toLowerCase(), p.token1Symbol?.toLowerCase()].filter(Boolean) as string[];

      return selectedTokens.some((t) => tks.includes(t.toLowerCase()));
    };

    const statusMatches = (p: Position): boolean => {
      return selectedStatuses.includes(p.status);
    };

    return positions.filter((p) => statusMatches(p) && tokenMatches(p));
  }, [positions, selectedStatuses, selectedTokens]);

  const CLAIM_USD_THRESHOLD = 0.000001;

  const claimable = useMemo(() => {
    const rows = positions.filter((p) => (feesMap[p.id] ?? 0) > CLAIM_USD_THRESHOLD);
    const ids = rows.map((p) => p.id);
    const totalUsd = rows.reduce((s, p) => s + (feesMap[p.id] ?? 0), 0);
    return { ids, count: rows.length, totalUsd };
  }, [positions, feesMap]);

  const { handleClaimAllOneTx, claiming } = useClaimAllOneTx({
    authenticated,
    owner,
    positions,
    claimableIds: claimable.ids,
    refetchPositionsA,
    // refetchPositionsB,
    getBrowserProvider,
    setFeesMap,
  });

  type PoolCard = {
    id: string;
    token0Id: string;
    token1Id: string;
    token0Symbol: string;
    token1Symbol: string;
    pair: string;
    feeTierBips: number;
    feeTier: number;
    change: string;
    totalValueLocked: number;
    volume: number;
    apr: string;
    src?: 'new';
  };

  const TOP_N = 3;

  const poolsWithVolume: PoolCard[] = useMemo(() => {
    // Envio returns 'Pool' capitalized
    const listA = volumeDataA?.Pool ?? [];
    const listB = volumeDataB?.Pool ?? [];

    const toCard = (p: any): PoolCard => {
      // Relationship remains lowercase 'poolDayData'
      const day0 = Number(p.poolDayData?.[0]?.volumeUSD ?? 0);
      const day1 = Number(p.poolDayData?.[1]?.volumeUSD ?? 0);

      const totalValueLocked = Number(p.totalValueLockedUSD ?? 0);
      const feeTierBips = Number(p.feeTier ?? 0);
      const feeTierPercent = Number((feeTierBips / 10_000).toFixed(2));
      const feeRate = feeTierBips / 1_000_000;
      const fees1d = day0 * feeRate;
      const apr = totalValueLocked > 0 ? (fees1d / totalValueLocked) * 365 : 0;

      const changePct = day1 > 0 ? (((day0 - day1) / day1) * 100).toFixed(2) : '0.00';

      return {
        id: p.id,
        token0Id: p.token0.id,
        token1Id: p.token1.id,
        token0Symbol: p.token0.symbol,
        token1Symbol: p.token1.symbol,
        pair: `${p.token0.symbol}/${p.token1.symbol}`,
        feeTier: feeTierPercent,
        feeTierBips,
        change: `${Number(changePct) >= 0 ? '+' : ''}${changePct}%`,
        totalValueLocked,
        volume: day0,
        apr: `${(apr * 100).toFixed(2)}%`,
      };
    };

    // Merge results and sort by Volume
    const merged = [...listA.map((p: any) => toCard(p)), ...listB.map((p: any) => toCard(p))];
    const byId = new Map<string, PoolCard>();
    for (const c of merged) if (!byId.has(c.id)) byId.set(c.id, c);

    return [...byId.values()].sort((a, b) => b.volume - a.volume).slice(0, TOP_N);
  }, [volumeDataA, volumeDataB]);

  const topPoolsByTVL: PoolCard[] = useMemo(() => {
    // Envio returns 'Pool' capitalized
    const listA = tvlDataA?.Pool ?? [];
    const listB = tvlDataB?.Pool ?? [];

    const toCard = (p: any, src?: 'new'): PoolCard => {
      const day0 = Number(p.poolDayData?.[0]?.volumeUSD ?? 0);
      const day1 = Number(p.poolDayData?.[1]?.volumeUSD ?? 0);

      const totalValueLocked = Number(p.totalValueLockedUSD ?? 0);
      const feeTierBips = Number(p.feeTier ?? 0);
      const feeTierPercent = Number((feeTierBips / 10_000).toFixed(2));
      const feeRate = feeTierBips / 1_000_000;
      const fees1d = day0 * feeRate;
      const apr = totalValueLocked > 0 ? (fees1d / totalValueLocked) * 365 : 0;

      const changePct = day1 > 0 ? (((day0 - day1) / day1) * 100).toFixed(2) : '0.00';

      return {
        id: p.id,
        token0Id: p.token0.id,
        token1Id: p.token1.id,
        token0Symbol: p.token0.symbol,
        token1Symbol: p.token1.symbol,
        pair: `${p.token0.symbol}/${p.token1.symbol}`,
        feeTier: feeTierPercent,
        feeTierBips,
        change: `${Number(changePct) >= 0 ? '+' : ''}${changePct}%`,
        totalValueLocked,
        volume: day0,
        apr: `${(apr * 100).toFixed(2)}%`,
        src,
      };
    };

    // Merge results and sort by TVL
    const merged = [...listA.map((p: any) => toCard(p)), ...listB.map((p: any) => toCard(p, 'new'))];

    const byId = new Map<string, PoolCard>();
    for (const c of merged) if (!byId.has(c.id)) byId.set(c.id, c);

    return [...byId.values()].sort((a, b) => b.totalValueLocked - a.totalValueLocked).slice(0, TOP_N);
  }, [tvlDataA, tvlDataB]);

  const handleConnectWallet = () => {
    if (typeof login === 'function') {
      login();
    }
  };

  const handleNewPosition = () => {
    router.push('/pools/new');
  };

  const routerPushNew = (pool: PoolCard) => {
    const base = `/pools/new?poolId=${pool.id}&tokenA=${pool.token0Id}&tokenB=${pool.token1Id}&fee=${pool.feeTierBips}`;
    const url = pool.src === 'new' ? `${base}&src=funnel-hip` : `${base}&src=funnel`;
    router.push(url);
  };

  const clickableProps = (pool: PoolCard) => ({
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => routerPushNew(pool),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        routerPushNew(pool);
      }
    },
    className:
      'cursor-pointer main-bg border border-default rounded-xl px-4 py-2.5 hover:border-gray-600 transition-colors',
  });

  const enableOneTxClaims = useCallback(async () => {
    try {
      if (!authenticated || !owner) return toast.error('Connect your wallet.');
      const provider = await getBrowserProvider();
      const signer = await provider.getSigner();

      const pmMain = new ethers.Contract(POSITION_MANAGER, PM_ERC721_ABI, signer);
      const pmNew = new ethers.Contract(POSITION_MANAGER_NEW, PM_ERC721_ABI, signer);

      const you = await signer.getAddress();
      const [okMain, okNew]: [boolean, boolean] = await Promise.all([
        pmMain.isApprovedForAll(you, MULTICALL3_ADDRESS),
        pmNew.isApprovedForAll(you, MULTICALL3_ADDRESS),
      ]);

      if (okMain && okNew) {
        toast.message('Multicall3 already approved for both managers.');
        return;
      }

      if (!okMain) {
        const tx = await pmMain.setApprovalForAll(MULTICALL3_ADDRESS, true);
        toast.message('Approving Multicall3 on PositionManager…');
        await tx.wait();
      }
      if (!okNew) {
        const tx2 = await pmNew.setApprovalForAll(MULTICALL3_ADDRESS, true);
        toast.message('Approving Multicall3 on PositionManagerNew…');
        await tx2.wait();
      }
      toast.success('One-time approval complete ✅');
    } catch (e: any) {
      toast.error(e?.shortMessage || e?.message || 'Approval failed.');
    }
  }, [authenticated, owner, getBrowserProvider]);

  return (
    <div className="relative z-10 h-full">
      <div className="lg:hidden">
        <PoolsMobileTabs
          activeTab={activeMobileTab}
          onSelect={handleMobileTabSelect}
        />
        <div className="m-3">
          {activeMobileTab === 'explore' ? (
            <MobileExploreTab
              isAuthenticated={authenticated}
              pools={topPoolsByTVL}
              onConnect={handleConnectWallet}
              onNewPosition={handleNewPosition}
              onSelectPool={routerPushNew}
              onViewPositions={() => handleMobileTabSelect('positions')}
            />
          ) : (
            <MobilePositionsTab
              isAuthenticated={authenticated}
              positions={positions}
              filteredPositions={filteredPositions}
              selectedStatuses={selectedStatuses}
              selectedTokens={selectedTokens}
              tokenOptions={tokenFilterOptions}
              onStatusesChange={setSelectedStatuses}
              onTokensChange={setSelectedTokens}
              onConnect={handleConnectWallet}
              onNewPosition={handleNewPosition}
            />
          )}
        </div>
      </div>

      <div className="hidden lg:block">
        {authenticated ? (
          <div className="relative z-10 h-full py-14">
            <div className="mx-auto max-w-6xl px-6">
              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="min-w-0">
                  <div className="border-default rounded-xl border p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <h2 className="text-xl font-semibold">YOUR POSITIONS</h2>
                      <div className="flex gap-3">
                        {claimable.count !== 0 && (
                          <button
                            // onClick={handleClaimAllOneTx}
                            onClick={() => setClaimAllModal(true)}
                            disabled={claiming}
                            className="flex h-7 items-center justify-center gap-2 rounded border border-white/10 bg-gradient-to-r from-[#000B3D] to-[#0020B0] px-3 py-2 text-xs font-bold text-white transition-all duration-300 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                            <img
                              src="/assets/icons/reward/asterisk.svg"
                              alt="Claim Fees"
                              className="h-2.5 w-2.5"
                            />
                            {claiming ? 'Claiming…' : 'Claim All Fees'}
                          </button>
                        )}
                        {tokenFilterOptions.length > 0 && (
                          <CheckDropdown
                            options={tokenFilterOptions}
                            selected={selectedTokens}
                            placeholder="Tokens"
                            onChange={setSelectedTokens}
                            width="w-40"
                          />
                        )}
                        <CheckDropdown
                          options={[
                            {
                              value: 'IN RANGE',
                              label: 'In Range',
                              color: '#00FF26',
                            },
                            {
                              value: 'OUT OF RANGE',
                              label: 'Out of Range',
                              color: '#FF3B3B',
                            },
                            {
                              value: 'CLOSED',
                              label: 'Closed',
                              color: '#9CA3AF',
                            },
                          ]}
                          selected={selectedStatuses}
                          placeholder="Status"
                          onChange={setSelectedStatuses}
                          width="w-36"
                        />
                        {/* <button
                          onClick={handleNewPosition}
                          className="flex items-center gap-1 px-4 py-1 bg-white text-black rounded-md font-semibold text-xs"
                        >
                          <CirclePlus color="white" fill="black" size={16} />
                          New
                        </button> */}
                      </div>
                    </div>

                    {filteredPositions.length > 0 ? (
                      <PositionsList positions={filteredPositions} />
                    ) : positions.length === 0 ? (
                      <NoPositionsCard
                        onConnect={handleNewPosition}
                        connectLabel="New Positions"
                      />
                    ) : (
                      <div className="py-10 text-center text-sm text-white/50">
                        No positions match the selected filter.
                      </div>
                    )}
                  </div>
                </div>

                <aside className="space-y-8">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold">POOLS WITH VOLUME</h3>
                    </div>
                    <div className="space-y-3">
                      {poolsWithVolume.map((pool) => (
                        <div
                          key={pool.id}
                          {...clickableProps(pool)}>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center -space-x-3">
                              <div className="border-default grid place-items-center overflow-hidden rounded-full border">
                                <TokenIcon
                                  src={null}
                                  symbol={pool.token0Symbol}
                                  size={8}
                                />
                              </div>
                              <div className="border-default grid place-items-center overflow-hidden rounded-full border">
                                <TokenIcon
                                  src={null}
                                  symbol={pool.token1Symbol}
                                  size={8}
                                />
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="max-w-32 truncate text-sm font-semibold">{pool.pair}</span>
                                <span className="text-muted text-xs font-semibold">{pool.apr} APR</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex gap-2">
                                  <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                                    L {formatTokenValue(Number(pool.totalValueLocked), '0', 2)}
                                  </span>
                                  <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                                    V {formatTokenValue(Number(pool.volume), '0', 2)}
                                  </span>
                                </div>
                                <FeeTier fee={pool.feeTier} />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => router.push('/pools/explore')}
                      className="mt-3 flex w-full items-center justify-start gap-2 text-xs font-medium text-white/50 transition-all duration-200 hover:text-white">
                      EXPLORE MORE POOLS →
                    </button>
                  </div>

                  {/* Top by TVL */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold">TOP POOLS BY TVL</h3>
                    </div>
                    <div className="space-y-3">
                      {topPoolsByTVL.map((pool) => (
                        <div
                          key={pool.id}
                          {...clickableProps(pool)}>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center -space-x-3">
                              <div className="border-default grid place-items-center overflow-hidden rounded-full border">
                                <TokenIcon
                                  src={null}
                                  symbol={pool.token0Symbol}
                                  size={8}
                                />
                              </div>
                              <div className="border-default grid place-items-center overflow-hidden rounded-full border">
                                <TokenIcon
                                  src={null}
                                  symbol={pool.token1Symbol}
                                  size={8}
                                />
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="max-w-32 truncate text-sm font-semibold">{pool.pair}</span>
                                <span className="text-muted text-xs font-semibold">{pool.apr} APR</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex gap-2">
                                  <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                                    L {formatTokenValue(Number(pool.totalValueLocked), '0', 2)}
                                  </span>
                                  <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                                    V {formatTokenValue(Number(pool.volume), '0', 2)}
                                  </span>
                                </div>
                                <FeeTier fee={pool.feeTier} />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => router.push('/pools/explore')}
                      className="mt-3 flex w-full items-center justify-start gap-2 text-xs font-medium text-white/50 transition-all duration-200 hover:text-white">
                      EXPLORE MORE POOLS →
                    </button>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        ) : (
          <UnAuthenticatedCard />
        )}
      </div>
      <ClaimAllModal
        isOpen={claimAllModal}
        onClose={() => setClaimAllModal(false)}
        positions={positions}
        feesMap={feesMap}
        claimableIds={claimable.ids}
        handleClaimAllOneTx={handleClaimAllOneTx}
        claiming={claiming}
      />
    </div>
  );
};

export default DeFiDashboard;
