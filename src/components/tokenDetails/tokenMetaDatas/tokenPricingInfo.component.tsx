'use client';

import {
  GET_BUBBLEMAPS_TOKEN_AUDIT_INFO,
  GET_DEPLOYER_BALANCE,
  GET_ENVIO_TOKEN_HOLDER_LEADERBOARD,
  GET_ERC20_TOKEN_METADATA,
  GET_V3_POOL_DETAILS,
} from '@/app/graphql/queries';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { Tooltip } from '@/components/common/tooltip';
import { formatBigIntToNumber, formatNumberCompact } from '@/helper/tokenHelper';
import { useDexPaidStatus } from '@/hooks/useDexPaidStatus';
import { envoiClient, erc20Client } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { ContractAnalysisResponse, getContractFromHyperscan } from '@/utils/getContractFromHyperscan';
import { ApolloClient, DocumentNode, NormalizedCacheObject, useQuery } from '@apollo/client';
import { Info, ShieldCheck } from 'lucide-react';
import { useParams } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';

interface Balance {
  account: { id: string } | null;
  valueExact: string;
}

interface DeployerBalance {
  id: string;
  value: string;
  valueExact: string;
  account: { id: string };
  contract: { id: string };
}

interface TokenDayDataItem {
  priceUSD?: string;
  date?: string;
}

interface PoolDayDataItem {
  date?: string;
  token0CloseUSD?: string;
  token1CloseUSD?: string;
  token0OpenUSD?: string;
  token1OpenUSD?: string;
}

interface TokenData {
  id: string;
  name?: string;
  symbol?: string;
  derivedETH?: string;
  totalSupply?: string;
  decimals?: string;
  tokenDayData?: TokenDayDataItem[];
}

interface V3PoolData {
  id: string;
  deployer?: string;
  totalValueLockedUSD?: string;
  totalValueLockedETH?: string;
  token0: TokenData;
  token1: TokenData;
  feeTier?: string;
  totalValueLockedToken0?: string;
  totalValueLockedToken1?: string;
  createdAtTimestamp?: string;
  poolDayData?: PoolDayDataItem[];
}

interface V3MintData {
  id: string;
  amount0: string;
  amount1: string;
  timestamp: string;
  transaction: { id: string };
  origin: string;
}

interface BundleData {
  ethPrice?: string;
  ethPriceUSD?: string;
}

interface V3PoolDetailsData {
  Pool: V3PoolData[];
  Mint: V3MintData[];
  Bundle: BundleData[];
}

interface V3PoolDetailsVars {
  poolId: string;
}

interface PairDayDataItem {
  date?: string;
  token0CloseUsd?: string;
  token1CloseUsd?: string;
  token0HighUsd?: string;
  token1HighUsd?: string;
  token0LowUsd?: string;
  token1LowUsd?: string;
  token0OpenUsd?: string;
  token1OpenUsd?: string;
}

interface V2MintData {
  id: string;
  amount0: string;
  amount1: string;
  timestamp: string;
}

interface V2PairData {
  id: string;
  deployer?: string;
  reserveUSD?: string;
  token0: TokenData;
  token1: TokenData;
  reserve0?: string;
  reserve1?: string;
  mints: V2MintData[];
  pairDayData: PairDayDataItem[];
}

interface V2PairDetailsData {
  pairs: V2PairData[];
  bundles: BundleData[];
}

interface V2PairDetailsVars {
  pairId: string;
}

interface TokenPricingInfoProps {
  poolId: string;
  primaryTokenRef?: string;
  showLowerSectionOnly?: boolean;
}

function getHoldingRiskColor(percentage: number): string {
  if (percentage > 75) return 'text-[#FF0000]';
  if (percentage > 50) return 'text-[#FF5C00]';
  if (percentage > 25) return 'text-[#FEE440]';
  if (percentage > 0) return 'text-[#00C220]';
  return 'text-[#6B7280]';
}

function formatHoldingPct(rawPct: number): string {
  return `${formatTokenValue(rawPct, '0', 2)}%`;
}

export const TokenPricingInfo: React.FC<TokenPricingInfoProps> = ({
  poolId,
  primaryTokenRef,
  showLowerSectionOnly = false,
}) => {
  const [primaryTokenForStore, setPrimaryTokenForStore] = useState<TokenData | null>(null);
  const setTokenDetails = useTokenDetailsStore((state) => state.setTokenDetails);

  const [srcPoolType, setSrcPoolType] = useState<'v2' | 'v3'>('v3');
  const [primaryTokenAddress, setPrimaryTokenAddress] = useState<string | null>(null);
  const params = useParams();

  const [dexMarketCap, setDexMarketCap] = useState<number | null>(null);

  useEffect(() => {
    const TOKABU_EVM = '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a';
    const DEXSCREENER_PAIR_URL =
      'https://api.dexscreener.com/latest/dex/pairs/solana/ekv9hdumwqnxzgq5g6ge6bk1zrhkxyc2wnsfl94sqmlj';

    let cancelled = false;

    if (!primaryTokenAddress || primaryTokenAddress.toLowerCase() !== TOKABU_EVM) {
      setDexMarketCap(null);
      return;
    }

    type DexPairResp = {
      pair?: { marketCap?: number | string };
      pairs?: Array<{ marketCap?: number | string }>;
    };

    (async () => {
      try {
        const res = await fetch(DEXSCREENER_PAIR_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: DexPairResp = await res.json();

        const raw = data?.pair?.marketCap ?? (Array.isArray(data?.pairs) ? data.pairs[0]?.marketCap : null);

        const num = typeof raw === 'string' ? Number(raw) : (raw as number | null);

        if (!cancelled) {
          setDexMarketCap(Number.isFinite(num as number) ? (num as number) : null);
        }
      } catch (err) {
        if (!cancelled) setDexMarketCap(null);
        console.error('Dexscreener fetch failed:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [primaryTokenAddress]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const src = localStorage.getItem('ACTIVE_POOL_SRC') || '';
    setSrcPoolType(src === 'uniV2' ? 'v2' : 'v3');
  }, []);

  const [contractAnalysis, setContractAnalysis] = useState<ContractAnalysisResponse | null>(null);
  const [deployerAddress, setDeployerAddress] = useState<string | null>(null);

  const queryDocument: DocumentNode = GET_V3_POOL_DETAILS;

  const client: ApolloClient<NormalizedCacheObject> = envoiClient;

  const variables = { poolId };

  const { data, loading, error } = useQuery<
    V3PoolDetailsData | V2PairDetailsData,
    V3PoolDetailsVars | V2PairDetailsVars
  >(queryDocument, {
    client,
    variables,
    skip: !poolId,
  });

  const {
    data: auditData,
    loading: auditLoading,
    error: auditError,
  } = useQuery(GET_BUBBLEMAPS_TOKEN_AUDIT_INFO, {
    client: erc20Client,
    variables: { tokenId: primaryTokenAddress },
    skip: !primaryTokenAddress,
  });

  const {
    data: deployerBalanceData,
    loading: deployerBalanceLoading,
    error: deployerBalanceError,
  } = useQuery(GET_DEPLOYER_BALANCE, {
    client: erc20Client,
    variables: {
      deployerAddress: deployerAddress,
      contract: primaryTokenAddress,
    },
    skip: !deployerAddress || !primaryTokenAddress,
  });

  const { data: erc20Metadata } = useQuery(GET_ERC20_TOKEN_METADATA, {
    client: erc20Client,
    variables: { tokenId: primaryTokenAddress || '' },
    skip: !primaryTokenAddress,
  });

  const dexPaid = useDexPaidStatus(primaryTokenAddress || undefined, 'hyperevm');

  useEffect(() => {
    if (data) {
      let token0: TokenData | undefined;
      let token1: TokenData | undefined;
      let poolDeployer: string | undefined;

      if (srcPoolType === 'v3' && 'Pool' in data && (data as V3PoolDetailsData).Pool.length > 0) {
        token0 = (data as V3PoolDetailsData).Pool[0].token0;
        token1 = (data as V3PoolDetailsData).Pool[0].token1;
        poolDeployer = (data as V3PoolDetailsData).Pool[0].deployer;
      } else if (srcPoolType === 'v2' && 'pairs' in data && (data as V2PairDetailsData).pairs.length > 0) {
        token0 = (data as V2PairDetailsData).pairs[0].token0;
        token1 = (data as V2PairDetailsData).pairs[0].token1;
        poolDeployer = (data as V2PairDetailsData).pairs[0].deployer;
      }

      const chosenPrimaryToken =
        //@ts-expect-error : ignore this
        token0?.id.toLowerCase() === params?.tokenId?.toLowerCase() ? token0 : token1 || token0;

      setPrimaryTokenForStore(chosenPrimaryToken || null);
      setPrimaryTokenAddress(chosenPrimaryToken?.id || null);
      setDeployerAddress(poolDeployer || null);
    }
  }, [data, srcPoolType, primaryTokenRef, params.tokenId]);

  useEffect(() => {
    if (!primaryTokenAddress) return;
    setContractAnalysis(null);
    getContractFromHyperscan(primaryTokenAddress)
      .then(setContractAnalysis)
      .catch(() => setContractAnalysis(null));

    console.log('Fetching contract analysis for', primaryTokenAddress);
  }, [primaryTokenAddress]);

  let top10Pct: React.ReactNode = 'N/A';
  let top10PctColor = 'text-muted';
  let devHoldsPct: React.ReactNode = 'N/A';
  let devHoldsPctColor = 'text-muted';
  let burntPct: React.ReactNode = 'N/A';

  if (auditLoading || !primaryTokenAddress) {
    top10Pct = <InlineShimmer />;
    devHoldsPct = <InlineShimmer />;
    burntPct = <InlineShimmer />;
  } else if (
    auditError ||
    !auditData?.erc20Contract ||
    !auditData.erc20Contract.totalMintedExact ||
    !auditData.erc20Contract.totalSupply?.valueExact
  ) {
    top10Pct = <span className="text-gray-500">N/A</span>;
    devHoldsPct = <span className="text-[#00C220]">0.00%</span>;
    burntPct = <span className="text-gray-500">N/A</span>;
  } else {
    const totalSupply = BigInt(auditData.erc20Contract.totalSupply.valueExact);
    const totalMinted = BigInt(auditData.erc20Contract.totalMintedExact);

    if (totalSupply > BigInt(0)) {
      const top10Balances = auditData.erc20Contract.balances
        .filter((b: Balance) => b.account !== null)
        .slice(0, 10)
        .reduce((sum: bigint, b: Balance) => sum + BigInt(b.valueExact), BigInt(0));
      const top10PctNum = Number(Number(top10Balances * BigInt(10000)) / Number(totalSupply)) / 100;
      top10Pct = formatHoldingPct(top10PctNum);
      top10PctColor = getHoldingRiskColor(top10PctNum);

      if (deployerBalanceLoading) {
        devHoldsPct = <InlineShimmer />;
      } else if (
        deployerBalanceError ||
        !deployerBalanceData?.erc20Balances ||
        deployerBalanceData.erc20Balances.length === 0
      ) {
        devHoldsPct = <span className="text-[#00C220]">0.00%</span>;
      } else {
        const tokenBalance = deployerBalanceData.erc20Balances[0];

        if (!tokenBalance) {
          devHoldsPct = <span className="text-gray-500">0%</span>;
        } else {
          const deployerBalance = BigInt(tokenBalance.valueExact);
          const devHoldsPctNum = Number(Number(deployerBalance * BigInt(10000)) / Number(totalSupply)) / 100;
          devHoldsPct = formatHoldingPct(devHoldsPctNum);
          devHoldsPctColor = getHoldingRiskColor(devHoldsPctNum);
        }
      }
    }

    if (totalMinted > BigInt(0)) {
      const totalBurned = BigInt(auditData.erc20Contract.totalBurnedExact || '0');
      const burntPctNum = Number(Number(totalBurned * BigInt(10000)) / Number(totalMinted)) / 100;
      burntPct = formatHoldingPct(burntPctNum);
    } else {
      burntPct = '0.00%';
    }
  }
  const processedData = useMemo(() => {
    if (!data || !primaryTokenForStore) return null;

    let displayPoolData: V3PoolData | V2PairData | null = null;
    let displayInitialMint: V3MintData | V2MintData | null = null;
    let createdAtTimestamp: string | undefined;

    if (srcPoolType === 'v3' && 'Pool' in data && (data as V3PoolDetailsData).Pool.length > 0) {
      const v3Data = data as V3PoolDetailsData;
      displayPoolData = v3Data.Pool[0];
      displayInitialMint = v3Data.Mint?.[0];
      createdAtTimestamp = displayPoolData.createdAtTimestamp;
    } else if (srcPoolType === 'v2' && 'pairs' in data && (data as V2PairDetailsData).pairs.length > 0) {
      const v2Data = data as V2PairDetailsData;
      displayPoolData = v2Data.pairs[0];
      //@ts-expect-error : ignore this
      displayInitialMint = displayPoolData?.mints?.[0];
      createdAtTimestamp = displayInitialMint?.timestamp;
    }

    if (!displayPoolData || !primaryTokenForStore) return null;

    const pool = displayPoolData;
    const initialMint = displayInitialMint;

    const token0 = pool.token0;
    const token1 = pool.token1;

    const primaryToken = primaryTokenForStore;
    const secondaryToken = primaryToken?.id === token0?.id ? token1 : token0;

    const primaryTokenDecimals = parseInt(primaryToken.decimals || '18');
    const token0Decimals = parseInt(token0.decimals || '18');
    const token1Decimals = parseInt(token1.decimals || '18');

    const bundleForPool: BundleData | undefined =
      srcPoolType === 'v3' ? (data as V3PoolDetailsData)?.Bundle?.[0] : (data as V2PairDetailsData)?.bundles?.[0];
    const ethPrice = parseFloat((srcPoolType === 'v3' ? bundleForPool?.ethPriceUSD : bundleForPool?.ethPrice) || '0');

    const derivedETH = parseFloat(primaryToken.derivedETH || '0');

    console.log('primary token', primaryToken);

    let totalSupplyToUse = primaryToken.totalSupply || '0';

    if (auditData?.erc20Contract?.totalSupply?.valueExact && auditData.erc20Contract.totalSupply.valueExact !== '0') {
      totalSupplyToUse = auditData.erc20Contract.totalSupply.valueExact;
    }

    const totalSupply = parseFloat(totalSupplyToUse) / 10 ** primaryTokenDecimals;

    let currentPriceUSD = 0;
    if (srcPoolType === 'v2') {
      const pairDayData = (pool as V2PairData).pairDayData?.[0];
      const isPrimaryToken0 = primaryToken.id === token0.id;

      if (pairDayData) {
        const priceStr = isPrimaryToken0 ? pairDayData.token0CloseUsd : pairDayData.token1CloseUsd;
        if (priceStr && +priceStr > 0) {
          currentPriceUSD = +priceStr;
        }
      }

      if (currentPriceUSD === 0 && derivedETH && ethPrice > 0) {
        currentPriceUSD = derivedETH * ethPrice;
      }
    } else {
      currentPriceUSD = derivedETH * ethPrice;
    }

    const marketCap = totalSupply * currentPriceUSD;
    const marketCapDisplay = marketCap > 0 ? `$${formatNumberCompact(marketCap)}` : 'N/A';

    const totalSupplyDisplay = totalSupply;

    const poolLiquidityUSD =
      srcPoolType === 'v3' ? (pool as V3PoolData).totalValueLockedUSD : (pool as V2PairData).reserveUSD;

    const currentLiqToken0Raw =
      srcPoolType === 'v3' ? (pool as V3PoolData).totalValueLockedToken0 : (pool as V2PairData).reserve0;
    const currentLiqToken1Raw =
      srcPoolType === 'v3' ? (pool as V3PoolData).totalValueLockedToken1 : (pool as V2PairData).reserve1;

    const initialLiqToken0 = initialMint ? formatBigIntToNumber(initialMint.amount0, token0Decimals) : 0;
    const initialLiqToken1 = initialMint ? formatBigIntToNumber(initialMint.amount1, token1Decimals) : 0;
    const currentLiqToken0 = formatBigIntToNumber(currentLiqToken0Raw, token0Decimals);
    const currentLiqToken1 = formatBigIntToNumber(currentLiqToken1Raw, token1Decimals);

    let liqInitialPercentPrimary = 'N/A';
    const currentLiqPrimary = primaryToken.id === token0.id ? currentLiqToken0 : currentLiqToken1;
    const initialLiqPrimary = primaryToken.id === token0.id ? initialLiqToken0 : initialLiqToken1;

    if (initialLiqPrimary > 0 && !isNaN(currentLiqPrimary) && !isNaN(initialLiqPrimary)) {
      const percent = (currentLiqPrimary / initialLiqPrimary) * 100;
      liqInitialPercentPrimary = `${percent.toFixed(1)}%`;
    }

    const poolSrc = typeof window !== 'undefined' ? localStorage.getItem('ACTIVE_POOL_SRC') : null;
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
                : srcPoolType === 'v2'
                  ? 'Hyperswap v2'
                  : 'Hyperswap v3';

    const valueInPoolToken0USD = formatTokenValue(
      currentLiqToken0 * parseFloat(token0.derivedETH || '0') * ethPrice,
      'N/A',
    );

    const valueInPoolToken1USD = formatTokenValue(
      currentLiqToken1 * parseFloat(token1.derivedETH || '0') * ethPrice,
      'N/A',
    );

    const hypeValueToken0 = formatTokenValue(currentLiqToken0 * parseFloat(token0.derivedETH || '0'), 'N/A');

    const hypeValueToken1 = formatTokenValue(currentLiqToken1 * parseFloat(token1.derivedETH || '0'), 'N/A');

    return {
      token0,
      token1,
      primaryToken,
      secondaryToken,
      marketCapDisplay,
      poolLiquidityUSD,
      totalSupplyDisplay,
      poolId: displayPoolData.id,
      poolLabel,
      initialMint,
      ethPrice,
      token0Decimals,
      token1Decimals,
      valueInPoolToken0USD,
      valueInPoolToken1USD,
      hypeValueToken1,
      hypeValueToken0,
      currentLiqToken0Raw,
      currentLiqToken1Raw,
      holderCount: erc20Metadata?.erc20Contract?.holderCount,
      deployerAddress: erc20Metadata?.erc20Contract?.deployer?.id || displayPoolData.deployer,
      createdAtTimestamp,
      liqInitialPercentPrimary,
    };
  }, [data, srcPoolType, primaryTokenForStore, auditData, erc20Metadata]);

  const safeNumber = (value: string | number | null | undefined, fallback = 0): number => {
    if (value === null || value === undefined) return fallback;
    const parsed = typeof value === 'string' ? parseFloat(value) : Number(value ?? fallback);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const {
    data: holderLeaderboardData,
    loading: holderLeaderboardLoading,
    error: holderLeaderboardError,
  } = useQuery<any>(GET_ENVIO_TOKEN_HOLDER_LEADERBOARD, {
    client: envoiClient,
    variables: { tokenId: primaryTokenForStore?.id, limit: 1000 },
    skip: !primaryTokenForStore?.id,
    fetchPolicy: 'network-only',
  });

  const leaderboardToken = holderLeaderboardData?.Token?.[0];
  const leaderboardActivities = holderLeaderboardData?.TokenTraderActivity ?? [];
  const leaderboardHoldings = leaderboardActivities
    .map((activity: any) => safeNumber(activity.boughtTokenAmount) - safeNumber(activity.soldTokenAmount))
    .filter((net: any) => net > 0);
  const holderCountFromLeaderboard = leaderboardHoldings.length;

  useEffect(() => {
    if (processedData && processedData.primaryToken?.id) {
      setTokenDetails(processedData.primaryToken.id, processedData);
    }
  }, [processedData, setTokenDetails]);

  if (loading && !processedData)
    return (
      <div className="border-default animate-pulse space-y-6 border-b px-2 py-4">
        <div className="grid grid-cols-3">
          <div className="text-start">
            <div className="mb-2 h-3 w-16 rounded bg-[#2a2a2a]" />
            <div className="h-5 w-24 rounded bg-[#2a2a2a]" />
          </div>
          <div className="text-center">
            <div className="mx-auto mb-2 h-3 w-12 rounded bg-[#2a2a2a]" />
            <div className="mx-auto h-5 w-20 rounded bg-[#2a2a2a]" />
          </div>
          <div className="text-end">
            <div className="mb-2 ml-auto h-3 w-16 rounded bg-[#2a2a2a]" />
            <div className="ml-auto h-5 w-24 rounded bg-[#2a2a2a]" />
          </div>
        </div>
        <div className="mt-2 flex w-full flex-col gap-2">
          <div className="mb-1 flex items-center gap-1">
            <div className="h-4 w-4 rounded-full bg-[#2a2a2a]" />
            <div className="h-3 w-24 rounded bg-[#2a2a2a]" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="flex flex-col items-start">
              <div className="mb-1 h-3 w-12 rounded bg-[#2a2a2a]" />
              <div className="h-4 w-10 rounded bg-[#2a2a2a]" />
            </div>
            <div className="flex flex-col items-center">
              <div className="mb-1 h-3 w-16 rounded bg-[#2a2a2a]" />
              <div className="h-4 w-10 rounded bg-[#2a2a2a]" />
            </div>
            <div className="flex flex-col items-center">
              <div className="mb-1 h-3 w-16 rounded bg-[#2a2a2a]" />
              <div className="h-4 w-10 rounded bg-[#2a2a2a]" />
            </div>
            <div className="flex flex-col items-end">
              <div className="mb-1 h-3 w-12 rounded bg-[#2a2a2a]" />
              <div className="h-4 w-10 rounded bg-[#2a2a2a]" />
            </div>
          </div>
        </div>
      </div>
    );
  if (error) return <div className="p-4 text-center text-red-400">Error loading data: {error.message}</div>;

  if (!processedData) {
    return <div className="p-4 text-center text-gray-400">Pricing data not available.</div>;
  }

  const { marketCapDisplay, poolLiquidityUSD, totalSupplyDisplay } = processedData;

  if (showLowerSectionOnly && primaryTokenAddress !== '999-0xa35a81d33ebab7bf34833a206b87a46f543f9f7a') {
    return (
      <div className="border-default w-full space-y-4 border-b px-5 py-3 md:hidden">
        <div className="flex w-full flex-col gap-2 uppercase">
          <div className="-ml-[1px] flex items-center gap-1">
            <ShieldCheck size={13} />
            <h1 className="text-sm font-semibold uppercase">Security Audit</h1>
          </div>
          <div className="grid grid-cols-3">
            {/* <div className="text-start">
              <span className="text-muted flex items-center justify-start gap-1 text-xs font-medium">
                Top 10{' '}
                <Tooltip
                  text="% of tokens held by Top 10 wallets"
                  toolTipClassName="!text-[10px] !capitalize"
                  placement="topLeft">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>
              <p className={`text-xs font-semibold ${top10PctColor}`}>{top10Pct}</p>
            </div> */}
            <div className="text-center">
              <span className="text-muted flex items-center justify-center gap-1 text-xs font-medium">Dev Holds</span>
              <p className={`text-xs font-semibold text-[#00C220]`}>0.00%</p>
            </div>
            <div className="text-center">
              <span className="text-muted flex items-center justify-center gap-1 text-xs font-semibold">
                Contract
                <Tooltip
                  text="Contract Verified/Unverified"
                  placement="topRight"
                  toolTipClassName="!text-[10px] !capitalize">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>

              <p className="text-xs font-semibold">
                {contractAnalysis === null && <InlineShimmer />}
                {contractAnalysis?.isVerified === true && <span className="text-[#00C220]">TRUE</span>}
                {contractAnalysis?.isVerified === false && <span className="text-[#FF0000]">FALSE</span>}
              </p>
            </div>
            <div className="text-end">
              <span className="text-muted flex items-center justify-end gap-1 text-xs font-semibold">
                DEX PAID
                <Tooltip
                  text="Dexscreener Paid For. (Socials Updated)"
                  toolTipClassName="!text-[10px] !capitalize"
                  placement="topRight">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>
              <p className="text-xs font-semibold">
                {dexPaid === 'loading' && <InlineShimmer />}
                {dexPaid === true && <span className="text-[#00C220]">TRUE</span>}
                {dexPaid === false && <span className="text-[#FF0000]">FALSE</span>}
                {dexPaid === 'error' && <span className="text-[#6B7280]">N/A</span>}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-default w-full space-y-4 px-5 py-0 md:border-b md:py-4">
      {primaryTokenAddress !== '999-0xa35a81d33ebab7bf34833a206b87a46f543f9f7a' ? (
        <div className="mb-0 grid grid-cols-3 md:mb-4">
          <div className="text-start">
            <h1 className="text-muted text-xs font-medium uppercase">Mkt Cap</h1>
            <p className="text-xs font-semibold">{marketCapDisplay}</p>
          </div>
          <div className="text-center">
            <h1 className="text-muted text-xs font-medium uppercase">Liquidity</h1>
            <p className="text-xs font-semibold">{formatNumberCompact(poolLiquidityUSD ?? '')}</p>
          </div>
          <div className="text-end">
            <h1 className="text-muted text-xs font-medium uppercase">Supply</h1>
            <p className="text-xs font-semibold">{formatNumberCompact(String(totalSupplyDisplay))}</p>
          </div>
        </div>
      ) : (
        <div className="flex w-full items-start justify-between">
          <div className="flex min-w-[0px] shrink-0 flex-col items-end">
            <h1 className="text-muted text-xs font-medium whitespace-nowrap uppercase">MKT CAP</h1>
            <span className="mt-[1px] inline-flex items-center gap-1">
              <img
                src="/assets/images/sol.svg"
                alt=""
                className="h-4 w-4"
              />
              <p className="text-xs font-semibold">{formatNumberCompact(Number(dexMarketCap))}</p>
            </span>
          </div>

          <div className="flex min-w-[0px] shrink-0 flex-col items-end">
            <h1 className="text-muted text-xs font-medium whitespace-nowrap uppercase">BRIDGED&nbsp;IN</h1>
            <span className="mt-[1px] inline-flex items-center gap-1">
              <img
                src="/assets/images/mcap.svg"
                alt=""
                className="h-4 w-4"
              />
              <p className="text-xs font-semibold">{marketCapDisplay}</p>
            </span>
          </div>

          <div className="flex min-w-[0px] shrink-0 flex-col items-end">
            <h1 className="text-muted text-xs font-medium whitespace-nowrap uppercase">LIQ</h1>
            <p className="mt-[1px] text-xs font-semibold">{formatNumberCompact(poolLiquidityUSD ?? '')}</p>
          </div>

          <div className="flex min-w-[0px] shrink-0 flex-col items-end">
            <h1 className="text-muted text-xs font-medium whitespace-nowrap uppercase">SUPPLY</h1>
            <p className="mt-[1px] text-xs font-semibold">{formatNumberCompact(String(totalSupplyDisplay))}</p>
          </div>
        </div>
      )}
      {primaryTokenAddress !== '999-0xa35a81d33ebab7bf34833a206b87a46f543f9f7a' && (
        <div className="hidden w-full flex-col gap-2 uppercase md:flex">
          <div className="-ml-[1px] flex items-center gap-1">
            <ShieldCheck size={13} />
            <h1 className="text-xs font-semibold uppercase">Security Audit</h1>
          </div>
          <div className="grid grid-cols-3">
            {/* <div className="text-start">
              <span className="text-xxs text-muted flex items-center justify-start gap-1 font-medium">
                Top 10{' '}
                <Tooltip
                  text="% of tokens held by Top 10 wallets"
                  toolTipClassName="!text-[10px] !capitalize"
                  placement="topLeft">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>
              <p className={`text-xxs font-semibold ${top10PctColor}`}>{top10Pct}</p>
            </div> */}
            <div className="text-start">
              <span className="text-xxs text-muted flex items-center justify-start gap-1 font-medium">Dev Holds</span>
              <p className={`text-xxs font-semibold text-[#00C220]`}>0.00%</p>
            </div>
            <div className="text-center">
              <span className="text-xxs text-muted flex items-center justify-center gap-1 font-medium">
                Contract
                <Tooltip
                  text="Contract Verified/Unverified"
                  placement="topRight"
                  toolTipClassName="!text-[10px] !capitalize">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>

              <p className="text-xxs font-semibold">
                {contractAnalysis === null && <InlineShimmer />}
                {contractAnalysis?.isVerified === true && <span className="text-[#00C220]">TRUE</span>}
                {contractAnalysis?.isVerified === false && <span className="text-[#FF0000]">FALSE</span>}
              </p>
            </div>
            <div className="text-end">
              <span className="text-xxs text-muted flex items-center justify-end gap-1 font-medium">
                DEX PAID
                <Tooltip
                  text="Dexscreener Paid For. (Socials Updated)"
                  toolTipClassName="!text-[10px] !capitalize"
                  placement="topRight">
                  <Info
                    size={11}
                    className="text-muted cursor-pointer hover:!text-white"
                  />
                </Tooltip>
              </span>
              <p className="text-xxs font-semibold">
                {dexPaid === 'loading' && <InlineShimmer />}
                {dexPaid === true && <span className="text-[#00C220]">TRUE</span>}
                {dexPaid === false && <span className="text-[#FF0000]">FALSE</span>}
                {dexPaid === 'error' && <span className="text-[#6B7280]">N/A</span>}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
