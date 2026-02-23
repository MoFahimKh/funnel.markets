'use client';

import {
  GET_BUBBLEMAPS_TOKEN_AUDIT_INFO,
  GET_ENVIO_TOKEN_HOLDER_LEADERBOARD,
  GET_ERC20_TOKEN_METADATA,
  // GET_V3_TOKEN_DETAILS, // No longer needed separately
  // GET_V2_TOKEN_DETAILS, // No longer needed separately
  // GET_ETH_PRICE_BUNDLE_V3, // No longer needed separately
  // GET_ETH_PRICE_BUNDLE_V2, // No longer needed separately
  GET_V3_POOL_DETAILS,
} from '@/app/graphql/queries'; // Adjust path as needed
import { getUserKey, useWhitelistStore } from '@/app/stores/whitelistStore';
import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { Tooltip } from '@/components/common/tooltip';
import { EMPTY_ARRAY } from '@/components/trendingTokens/trendingTokensTable';
import { envoiClient, erc20Client } from '@/lib/apolloClient'; // Adjust path
import { formatTokenValue } from '@/utils/formatNumbers';
import parseEnvioAddress from '@/utils/parseEnvioAddress';
import { DocumentNode, useQuery } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';
import { ArrowUpRight, ChevronDown, Search, Star } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { TokenPricingInfo } from '../tokenMetaDatas/tokenPricingInfo.component';

// --- Helper Functions ---
const formatAddressShort = (address: string | undefined, chars = 5): string => {
  if (!address) return 'N/A';
  if (address.length <= chars * 2 + 2) return address;
  return `${address.substring(0, chars)}...${address.substring(address.length - chars)}`;
};

const formatPercent = (value: number | undefined, precision: number = 2, addPlusSign: boolean = false): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  const sign = addPlusSign && value > 0 ? '+' : '';
  return `${sign}${formatTokenValue(value, '0.00', precision)}%`;
};

const safeNumber = (value: string | number | null | undefined, fallback = 0): number => {
  if (value === null || value === undefined) return fallback;
  const parsed = typeof value === 'string' ? parseFloat(value) : Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// --- TypeScript Interfaces ---
interface TokenDayDataForPrice {
  date?: string;
  priceUSD?: string;
  open?: string;
  close?: string;
}

interface PoolDayDataForPrice {
  date?: string;
  token0CloseUSD?: string;
  token1CloseUSD?: string;
  token0OpenUSD?: string;
  token1OpenUSD?: string;
}
interface TokenDetailSimple {
  id: string;
  symbol?: string;
  name?: string;
  decimals?: string; // Added for consistency, though primarily from Erc20Metadata
  totalSupply?: string; // Added for consistency
  derivedETH?: string; // ADDED: From updated pool/pair queries
  tokenDayData?: TokenDayDataForPrice[]; // ADDED: From updated pool/pair queries (expecting first:1)
}
interface V3PoolForHeader {
  id: string;
  token0: TokenDetailSimple;
  token1: TokenDetailSimple;
  totalValueLockedUSD?: string; // For pool liquidity
  totalValueLockedETH?: string; // For pool liquidity
  createdAtTimestamp?: string; // For pool age
  poolDayData?: PoolDayDataForPrice[];
}
interface V2PairForHeader {
  id: string;
  token0: TokenDetailSimple;
  token1: TokenDetailSimple;
  reserveUSD?: string; // For pool liquidity
  // reserveETH?: string; // For pool liquidity (if available)
  createdAtTimestamp?: string; // Often derived from first mint for V2
  mints?: Array<{ timestamp: string }>; // For deriving V2 createdAtTimestamp
}
interface BundleDataV3 {
  ethPriceUSD?: string;
}
interface BundleDataV2 {
  ethPrice?: string;
}

interface V3PoolDetailQueryDataForHeader {
  Pool: V3PoolForHeader[];
  Bundle?: BundleDataV3[];
}
interface V2PairDetailQueryDataForHeader {
  pairs: V2PairForHeader[];
  bundles?: BundleDataV2[];
}
interface PoolDetailVarsForHeader {
  poolId?: string;
  pairId?: string;
}

interface Erc20Metadata {
  id: string;
  name?: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  holderCount?: string;
}
interface Erc20MetadataQueryData {
  erc20Contract?: Erc20Metadata;
}
interface Erc20MetadataQueryVars {
  tokenId: string;
}

interface Erc20Balance {
  id: string;
  valueExact: string;
  account?: { id: string };
  holder?: string;
}
interface Erc20BalancesQueryData {
  erc20Balances: Erc20Balance[];
}
interface Erc20BalancesQueryVars {
  tokenId: string;
  first: number;
}

interface AuditBalance {
  account: { id: string } | null;
  valueExact: string;
}

interface AuditData {
  erc20Contract?: {
    id: string;
    name?: string;
    symbol?: string;
    totalSupply?: {
      valueExact: string;
    };
    balances: AuditBalance[];
  };
}

interface AuditQueryVars {
  tokenId: string;
}

interface EnvioTokenMetadata {
  id: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  derivedETH?: string;
}

interface EnvioTokenTraderActivity {
  trader: string;
  boughtTokenAmount?: string;
  soldTokenAmount?: string;
}

interface EnvioHolderLeaderboardData {
  Token: EnvioTokenMetadata[];
  TokenTraderActivity: EnvioTokenTraderActivity[];
}

interface EnvioHolderLeaderboardVars {
  tokenId: string;
  limit?: number;
}

interface TokenInfoHeaderProps {
  poolId: string;
  poolType: 'v2' | 'v3';
  primaryTokenSymbolRef?: string;
}

export const TokenInfoHeader: React.FC<TokenInfoHeaderProps> = ({ poolId, primaryTokenSymbolRef }) => {
  const path = usePathname();

  const [poolType, setPoolType] = useState<'v2' | 'v3'>('v3');

  const [poolSrc, setPoolSrc] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const src = localStorage.getItem('ACTIVE_POOL_SRC');
      setPoolSrc(src || '');
      if (src === 'uniV2') setPoolType('v2');
      else setPoolType('v3');
    }
  }, []);

  const [featuredTokenDataFromPool, setFeaturedTokenDataFromPool] = useState<TokenDetailSimple | null>(null);

  const poolDetailQueryDoc: DocumentNode = GET_V3_POOL_DETAILS;
  const poolDetailClient = envoiClient;
  const poolDetailVars = { poolId };

  const {
    data: poolQueryData,
    loading: poolLoading,
    error: poolError,
  } = useQuery<V3PoolDetailQueryDataForHeader | V2PairDetailQueryDataForHeader, PoolDetailVarsForHeader>(
    poolDetailQueryDoc,
    {
      client: poolDetailClient,
      variables: poolDetailVars,
      skip: !poolId,
    },
  );

  useEffect(() => {
    if (poolQueryData) {
      let token0: TokenDetailSimple | undefined;
      let token1: TokenDetailSimple | undefined;
      if (poolType === 'v3' && 'Pool' in poolQueryData && poolQueryData.Pool.length > 0) {
        token0 = poolQueryData.Pool[0].token0;
        token1 = poolQueryData.Pool[0].token1;
      } else if (poolType === 'v2' && 'pairs' in poolQueryData && poolQueryData.pairs.length > 0) {
        token0 = poolQueryData.pairs[0].token0;
        token1 = poolQueryData.pairs[0].token1;
      }

      let chosenToken: TokenDetailSimple | undefined;
      if (primaryTokenSymbolRef && token0?.symbol === primaryTokenSymbolRef) {
        chosenToken = token0;
      } else if (token1) {
        chosenToken = token1;
      } else if (token0) {
        chosenToken = token0;
      }
      setFeaturedTokenDataFromPool(chosenToken || null);
    }
  }, [poolQueryData, poolType, primaryTokenSymbolRef]);

  const METADATA_OPTIONAL_IDS = new Set<string>(['0x8fdcac157fa99c67015a44f39b2662976bb90d68']);

  const featuredTokenId = featuredTokenDataFromPool?.id;

  const poolLabel =
    poolSrc === 'kittenV3'
      ? 'Kittenswap v3'
      : poolSrc === 'projectXV3'
        ? 'ProjectX v3'
        : poolSrc === 'funnelv3Hip'
          ? 'Funnel'
          : poolSrc === 'funnelv3'
            ? 'Funnel'
            : poolSrc === 'uniV3'
              ? 'Hyperswap v3'
              : poolType === 'v2'
                ? 'Hyperswap v2'
                : poolType === 'v3'
                  ? 'Hyperswap v3'
                  : 'Hyperswap v3';

  const {
    data: metadata,
    loading: metadataLoading,
    error: metadataError,
  } = useQuery<Erc20MetadataQueryData, Erc20MetadataQueryVars>(GET_ERC20_TOKEN_METADATA, {
    client: erc20Client,
    variables: { tokenId: featuredTokenId || '' },
    skip: !featuredTokenId,
  });

  const {
    data: auditData,
    loading: auditLoading,
    error: auditError,
  } = useQuery<AuditData, AuditQueryVars>(GET_BUBBLEMAPS_TOKEN_AUDIT_INFO, {
    client: erc20Client,
    variables: { tokenId: featuredTokenId || '' },
    skip: !featuredTokenId,
  });

  const normalizedTokenId = useMemo(() => (featuredTokenId ? featuredTokenId.toLowerCase() : ''), [featuredTokenId]);

  const {
    data: holderLeaderboardData,
    loading: holderLeaderboardLoading,
    error: holderLeaderboardError,
  } = useQuery<EnvioHolderLeaderboardData, EnvioHolderLeaderboardVars>(GET_ENVIO_TOKEN_HOLDER_LEADERBOARD, {
    client: envoiClient,
    variables: { tokenId: normalizedTokenId },
    skip: !normalizedTokenId,
    fetchPolicy: 'network-only',
  });

  const tokenDetails = useMemo(() => {
    if (!featuredTokenDataFromPool || !poolQueryData) return null;

    const tokenInfoFromPool = featuredTokenDataFromPool;
    const tokenInfoFromMetadata = metadata?.erc20Contract ?? null;

    const ethBundle = (poolQueryData as any)?.bundles?.[0];
    const ethPriceStr = poolType === 'v3' ? ethBundle?.ethPriceUSD : ethBundle?.ethPrice;
    const ethPrice = parseFloat(ethPriceStr || '0');

    // 1. Decimals & Price Logic
    const decimals = safeNumber(tokenInfoFromMetadata?.decimals || featuredTokenDataFromPool?.decimals, 18);

    let currentPriceUSD = 0;
    let priceChange24hPct = 0;
    let priceChangeColor: 'text-gray-400' | 'text-green-400' | 'text-red-400' = 'text-gray-400';

    if (poolType === 'v3') {
      const pool = (poolQueryData as V3PoolDetailQueryDataForHeader).Pool[0];
      const poolDay = pool?.poolDayData?.[0];
      const isToken0 = tokenInfoFromPool.id === pool?.token0?.id;
      const closeUSD = parseFloat(isToken0 ? poolDay?.token0CloseUSD || '0' : poolDay?.token1CloseUSD || '0');
      const openUSD = parseFloat(isToken0 ? poolDay?.token0OpenUSD || '0' : poolDay?.token1OpenUSD || '0');
      const derivedEth = parseFloat(tokenInfoFromPool.derivedETH || '0');
      currentPriceUSD = closeUSD || (derivedEth > 0 && ethPrice > 0 ? derivedEth * ethPrice : 0);
      if (openUSD && currentPriceUSD) priceChange24hPct = ((currentPriceUSD - openUSD) / openUSD) * 100;
    } else {
      const pair = (poolQueryData as V2PairDetailQueryDataForHeader).pairs[0];
      const day = (pair as any)?.pairDayData?.[0];
      const isToken0 = tokenInfoFromPool.id === pair?.token0?.id;
      const prefix = isToken0 ? 'token0' : 'token1';
      const closeField = day?.[`${prefix}CloseUsd`] ?? '0';
      const openField = day?.[`${prefix}OpenUsd`] ?? '0';
      const derivedEth = parseFloat(tokenInfoFromPool.derivedETH || '0');
      currentPriceUSD = parseFloat(closeField) || (derivedEth > 0 && ethPrice > 0 ? derivedEth * ethPrice : 0);
      const open = parseFloat(openField);
      if (open && currentPriceUSD) priceChange24hPct = ((currentPriceUSD - open) / open) * 100;
    }

    if (priceChange24hPct > 0) priceChangeColor = 'text-green-400';
    if (priceChange24hPct < 0) priceChangeColor = 'text-red-400';

    // 2. Total Supply Normalization (Handling BigInt)
    const rawTotalSupply =
      (metadata as any)?.erc20Contract?.totalSupply?.valueExact ||
      (holderLeaderboardData?.Token?.[0] as any)?.totalSupply;
    const totalSupplyNum = rawTotalSupply ? Number(BigInt(rawTotalSupply)) / Math.pow(10, decimals) : 0;

    // 3. Holder Calculations
    const leaderboardActivities = holderLeaderboardData?.TokenTraderActivity ?? [];

    // Normalize leaderboard balances to human units
    const leaderboardHoldings = leaderboardActivities
      .map((activity: any) => {
        const netRaw = safeNumber(activity.boughtTokenAmount) - safeNumber(activity.soldTokenAmount);
        return netRaw / Math.pow(10, decimals);
      })
      .filter((net) => net > 0);

    const holderCountFromLeaderboard = leaderboardHoldings.length;
    let top10HoldersPctNum: number | undefined = undefined;

    // Calculate Top 10 Percentage
    if (leaderboardHoldings.length > 0 && totalSupplyNum > 0) {
      const top10Held = leaderboardHoldings
        .sort((a, b) => b - a)
        .slice(0, 10)
        .reduce((sum, val) => sum + val, 0);

      // Multiply by 100 so 0.25 becomes 25.00%
      top10HoldersPctNum = (top10Held / totalSupplyNum) * 100;
    }
    // Fallback to Audit/BubbleMaps data
    else if (auditData?.erc20Contract?.balances && totalSupplyNum > 0) {
      try {
        const top10SupplyHuman = auditData.erc20Contract.balances
          .filter((b: AuditBalance) => b.account !== null)
          .slice(0, 10)
          .reduce((sum, b) => sum + Number(BigInt(b.valueExact)) / Math.pow(10, decimals), 0);

        top10HoldersPctNum = (top10SupplyHuman / totalSupplyNum) * 100;
      } catch (e) {
        top10HoldersPctNum = undefined;
      }
    }

    const name = tokenInfoFromMetadata?.name || tokenInfoFromPool.name || 'Unknown Token';
    const symbol = tokenInfoFromMetadata?.symbol || tokenInfoFromPool.symbol || 'N/A';
    const fullAddress = tokenInfoFromMetadata?.id || tokenInfoFromPool.id || '';

    return {
      name,
      symbol,
      poolId,
      poolIdShort: formatAddressShort(parseEnvioAddress(poolId)),
      addressShort: formatAddressShort(fullAddress),
      fullAddress,
      imageUrl: null,
      currentPriceFormatted:
        currentPriceUSD > 0
          ? `$${currentPriceUSD.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: currentPriceUSD < 0.01 ? 8 : currentPriceUSD < 1 ? 4 : 2,
            })}`
          : 'N/A',
      priceChange24hFormatted: formatPercent(priceChange24hPct, 2),
      priceChangeColor,
      top10HoldersPctFormatted: formatPercent(top10HoldersPctNum, 2),
      holderCountFormatted:
        holderCountFromLeaderboard > 0
          ? holderCountFromLeaderboard.toLocaleString()
          : tokenInfoFromMetadata?.holderCount
            ? parseInt(tokenInfoFromMetadata.holderCount).toLocaleString()
            : 'N/A',
      taxes: 'N/A',
    };
  }, [featuredTokenDataFromPool, metadata, auditData, poolQueryData, poolType, poolId, holderLeaderboardData]);

  const isLoading =
    poolLoading ||
    (!featuredTokenDataFromPool && !poolError) ||
    metadataLoading ||
    auditLoading ||
    holderLeaderboardLoading;

  const { authenticated, user } = usePrivy();
  const userKey = getUserKey(user);
  const addToWhitelist = useWhitelistStore((state) => state.addToWhitelist);
  const removeFromWhitelist = useWhitelistStore((state) => state.removeFromWhitelist);
  const userWhitelist = useWhitelistStore((state) =>
    userKey ? (state.whitelists[userKey] ?? EMPTY_ARRAY) : EMPTY_ARRAY,
  );
  const whitelisted = featuredTokenId && userWhitelist.includes(featuredTokenId);

  let token0: TokenDetailSimple | undefined = undefined;
  let token1: TokenDetailSimple | undefined = undefined;
  if (poolType === 'v3' && poolQueryData && 'Pool' in poolQueryData && poolQueryData.Pool.length > 0) {
    token0 = poolQueryData.Pool[0].token0 as TokenDetailSimple;
    token1 = poolQueryData.Pool[0].token1 as TokenDetailSimple;
  } else if (poolType === 'v2' && poolQueryData && 'pairs' in poolQueryData && poolQueryData.pairs.length > 0) {
    token0 = poolQueryData.pairs[0].token0 as TokenDetailSimple;
    token1 = poolQueryData.pairs[0].token1 as TokenDetailSimple;
  }

  if (isLoading && !tokenDetails) {
    return (
      <div className="flex animate-pulse items-center justify-between px-6 py-3">
        <div className="flex w-[40%] items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-[#2a2a2a]"></div>
          <div className="space-y-1.5">
            <div className="h-5 w-24 rounded bg-[#2a2a2a]"></div>
            <div className="h-3 w-32 rounded bg-[#2a2a2a]"></div>
          </div>
        </div>
        <div className="flex w-[60%] items-baseline-last justify-end gap-8">
          <div className="h-5 w-20 rounded bg-[#2a2a2a]"></div>
          <div className="h-5 w-10 rounded bg-[#2a2a2a]"></div>
          <div className="h-5 w-10 rounded bg-[#2a2a2a]"></div>
          <div className="h-5 w-10 rounded bg-[#2a2a2a]"></div>
        </div>
      </div>
    );
  }

  if (poolError) return <div className="py-4 text-center text-red-500">Error loading pool data.</div>;
  if (!featuredTokenDataFromPool && !poolLoading)
    return <div className="text-muted py-4 text-center">Could not identify token from pool.</div>;
  if (!tokenDetails) {
    let errorMsg = 'Token data not available. Check console for details.';
    if (metadataError) errorMsg = `Metadata Error: ${metadataError.message.substring(0, 50)}`;
    else if (auditError) errorMsg = `Audit Error: ${auditError.message.substring(0, 50)}`;
    else if (holderLeaderboardError) errorMsg = `Holders Error: ${holderLeaderboardError.message.substring(0, 50)}`;
    return <div className="py-4 text-center text-red-500">{errorMsg}</div>;
  }

  const poolUrl = `https://hyperevmscan.io/address/${tokenDetails.fullAddress}`;

  const cleanAddress = (addr: string) => (addr.includes('-') ? addr.split('-')[1] : addr);

  return (
    <div className="border-default flex flex-col items-start justify-between border-b px-2 py-3 md:flex-row md:items-center md:px-6">
      <div className="flex items-center gap-3">
        <TokenIcon
          src={tokenDetails.imageUrl}
          size={12}
          symbol={tokenDetails.symbol}
        />
        <div className="shrink-0 space-y-0.5">
          <div className="flex items-baseline gap-3 last:items-baseline">
            <Tooltip
              text={tokenDetails.name}
              placement="bottom">
              <h1 className="!max-w-[13rem] cursor-pointer !truncate text-sm font-semibold md:text-lg md:font-normal">
                {tokenDetails.name}
              </h1>
            </Tooltip>
            <p className="text-muted text-xs font-light md:text-sm">
              {token0?.symbol && token1?.symbol ? `${token0.symbol}/${token1.symbol}` : tokenDetails.symbol}
            </p>
            {poolLabel && (
              <a
                href={poolUrl ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className={twMerge('hidden md:block', poolUrl ? '' : 'pointer-events-none', 'shrink-0')}>
                <span
                  className={twMerge(
                    'ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
                    poolSrc === 'funnelv3' || poolSrc === 'funnelv3Hip'
                      ? 'h-[15px] bg-gradient-to-r from-[#0022FF] via-[#ffffffda] to-[#0022FF] px-[3px] font-bold text-[#000B3D]'
                      : poolSrc === 'projectXV3'
                        ? 'h-4 gap-1 bg-[#363636] px-1'
                        : poolSrc === 'kittenV3'
                          ? 'h-4 gap-1 bg-[#0F6F56] px-1'
                          : 'h-4 gap-1 bg-[#006616] px-1',
                  )}>
                  <img
                    src={
                      poolSrc === 'funnelv3' || poolSrc === 'funnelv3Hip'
                        ? '/assets/icons/header/fundex.svg'
                        : poolSrc === 'kittenV3'
                          ? '/assets/icons/header/kittenswap.png'
                          : poolSrc === 'projectXV3'
                            ? '/assets/icons/header/prjx.jpg'
                            : '/assets/icons/header/hyperswap.png'
                    }
                    alt=""
                    className="h-3 w-3 rounded-full"
                  />
                  <span className="text-[10px] font-medium tracking-wide uppercase">{poolLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </span>
              </a>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* <img
              src="/assets/icons/explorer.svg"
              alt="explore"
              className="w-3 h-3"
            />
            <img
              src="/assets/icons/screener.svg"
              alt="screener"
              className="w-3 h-3"
            />
            <img src="/assets/icons/x.svg" alt="twitter" className="w-3 h-3" /> */}
            <p className="text-muted text-xs font-medium">{tokenDetails.poolIdShort}</p>
            <div className="flex items-center">
              <CopyWithFeedback
                textToCopy={cleanAddress(tokenDetails.poolId)}
                successMessage="Address Copied!"
              />
              <p className="text-xxs mx-2 text-white/50">|</p>
              <Link
                href={`https://x.com/search?q=${tokenDetails.fullAddress}`}
                target="_blank">
                <Search
                  size={13}
                  className="text-muted cursor-pointer"
                />
              </Link>
              <p className="text-xxs mx-2 text-white/50">|</p>
              <Tooltip
                text={
                  !authenticated ? 'Login to whitelist' : whitelisted ? 'Remove from whitelist' : 'Add to whitelist'
                }>
                <Star
                  size={13}
                  className={
                    (authenticated ? 'cursor-pointer ' : 'cursor-not-allowed ') + (whitelisted ? '' : 'text-muted')
                  }
                  fill={whitelisted ? '#FFD700' : 'none'}
                  strokeWidth={whitelisted ? 0 : 2}
                  onClick={() => {
                    if (!authenticated || !userKey || !featuredTokenId) return;
                    if (whitelisted) {
                      removeFromWhitelist(userKey, featuredTokenId);
                    } else {
                      addToWhitelist(userKey, featuredTokenId);
                    }
                  }}
                />
              </Tooltip>
              <p className="text-xxs mx-2 text-white/50">|</p>
              <CopyWithFeedback
                textToCopy={`https://funnel.markets${path}`}
                successMessage="Url Copied!"
                shareIcon={true}
              />
              <p className="text-xxs mx-2 block text-white/50 md:hidden">|</p>
              {poolLabel && (
                <a
                  href={poolUrl ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={twMerge('block md:hidden', poolUrl ? '' : 'pointer-events-none', 'shrink-0')}>
                  <span
                    className={twMerge(
                      'ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
                      poolSrc === 'funnelv3' || poolSrc === 'funnelv3Hip'
                        ? 'h-[15px] bg-gradient-to-r from-[#0022FF] via-[#ffffffda] to-[#0022FF] px-[3px] font-bold text-[#000B3D]'
                        : poolSrc === 'projectXV3'
                          ? 'h-4 gap-1 bg-[#363636] px-1'
                          : poolSrc === 'kittenV3'
                            ? 'h-4 gap-1 bg-[#0F6F56] px-1'
                            : 'h-4 gap-1 bg-[#006616] px-1',
                    )}>
                    <img
                      src={
                        poolSrc === 'funnelv3' || poolSrc === 'funnelv3Hip'
                          ? '/assets/icons/header/fundex.svg'
                          : poolSrc === 'kittenV3'
                            ? '/assets/icons/header/kittenswap.png'
                            : poolSrc === 'projectXV3'
                              ? '/assets/icons/header/prjx.jpg'
                              : '/assets/icons/header/hyperswap.png'
                      }
                      alt=""
                      className="h-3 w-3 rounded-full"
                    />
                    <span className="text-[9px] font-medium tracking-wide uppercase">{poolLabel}</span>
                    <ArrowUpRight className="hidden h-3 w-3 md:block" />
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 flex w-full items-baseline justify-end gap-4 last:items-baseline md:mt-0 xl:gap-5 2xl:gap-8">
        <div className="flex flex-col items-center justify-between space-x-0.5 md:space-y-1">
          <p className="text-sm font-medium md:text-lg">{tokenDetails.currentPriceFormatted}</p>
          <div className={`flex items-center text-xs font-medium ${tokenDetails.priceChangeColor}`}>
            <p className="text-muted mr-1">24H</p>
            {parseFloat(tokenDetails.priceChange24hFormatted.replace('%', '')) !== 0 && (
              <ChevronDown
                size={13}
                className={
                  tokenDetails.priceChangeColor === 'text-red-400' ? 'text-red-400' : 'rotate-180 text-green-400'
                }
              />
            )}
            <span className="text-xs">{tokenDetails.priceChange24hFormatted}</span>
          </div>
        </div>
        {/* {featuredTokenId !== '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a' && (
          <div className="hidden flex-col items-center justify-between space-y-1 md:flex">
            <p className="text-muted text-xs font-medium">Top 10</p>
            <p className="text-base font-medium">{tokenDetails.top10HoldersPctFormatted}</p>
          </div>
        )} */}
        <div className="hidden flex-col items-center justify-between space-y-1 md:flex">
          <p className="text-muted text-xs font-medium">Holders</p>
          <p className="text-base font-medium">{tokenDetails.holderCountFormatted}</p>
        </div>
        <div className="block w-full md:hidden">
          <TokenPricingInfo
            poolId={poolId}
            primaryTokenRef={primaryTokenSymbolRef}
          />
        </div>
      </div>
    </div>
  );
};
