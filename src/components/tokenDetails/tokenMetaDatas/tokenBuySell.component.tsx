'use client';

import {
  GET_ETH_PRICE_BUNDLE_V2,
  GET_ETH_PRICE_BUNDLE_V3,
  GET_MY_V2_STATS,
  GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV,
  GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV,
  GET_TOP_POOL_FOR_PAIR,
} from '@/app/graphql/queries';
import { useChartRefreshStore } from '@/app/stores/chartStore';
import { usePresetAmountStore } from '@/app/stores/presetAmountStore';
import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { MAX_SLIPPAGE, MIN_SLIPPAGE } from '@/components/common/presetSettingsModal.component';
import { Tooltip } from '@/components/common/tooltip';
import {
  ERC20_ABI,
  FUNDEX_SWAPPER_ADDRESS,
  FUNDEX_SWAPPER_ADDRESS_NEW,
  getFeeTier,
  getFeeTierFromPool,
  HYPE_TOKEN_ADDRESS,
  HYPERSWAP_SWAPX_ROUTER,
  KITTENSWAP_SWAPPER_ADDRESS,
  PROJECTX_SWAPX_ROUTER,
} from '@/constants/constants';
import { KITTENSWAPX_ROUTER_ABI } from '@/constants/kittenswapXAbi';
import { SWAPX_ABI } from '@/constants/swapAbi';
import { trimToDecimals } from '@/helper/tokenHelper';
import { useBalance } from '@/hooks/useBalance';
import { envoiClient } from '@/lib/apolloClient';
import { handleMaxClick } from '@/utils/buySellToken';
import { formatPriceWithSubscript, formatTokenValue } from '@/utils/formatNumbers';
import { ApolloClient, DocumentNode, NormalizedCacheObject, useLazyQuery, useQuery } from '@apollo/client';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { Token } from '@uniswap/sdk-core';
import { encodeRouteToPath } from '@uniswap/v3-sdk';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, TrendingUp } from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';
import { QuickTrendSettingsModal } from './quickTrendSettings.component';

import { getRegionalClient } from '@/components/profile/profileSummary.component';
import { Address, formatUnits, parseAbi } from 'viem';

const ERC20_BAL_DEC_ABI = parseAbi([
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
]);

// --- SOR/UR bits (minimal) ---
const UNIVERSAL_ROUTER = '0xb9D15780A0D52466cd1782f949df7FADd6276e8a' as const;
const QUOTE_API = '/api/quote';
const PERMIT2 = '0x0aaB8348A3c0633e5e2a109585839454B6b41E30' as const;

const PERMIT2_ABI = [
  'function allowance(address owner,address token,address spender) view returns (uint160 amount,uint48 expiration,uint48 nonce)',
  'function approve(address token,address spender,uint160 amount,uint48 expiration)',
];

const ERC20_ABI_MIN = [
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 value) returns (bool)',
];

async function getProviderFromWallet(activeWallet: any) {
  const eip1193 = await activeWallet.getEthereumProvider();
  return new ethers.BrowserProvider(eip1193);
}

async function ensurePermit2Ready(activeWallet: any, token: string, need: bigint) {
  const provider = await getProviderFromWallet(activeWallet);
  const signer = await provider.getSigner();
  const owner = await signer.getAddress();

  const erc = new ethers.Contract(token, ERC20_ABI_MIN, signer);
  const cur: bigint = await erc.allowance(owner, PERMIT2);
  if (cur < need) {
    const txA = await erc.approve(PERMIT2, ethers.MaxUint256);
    await txA.wait();
  }

  const p2 = new ethers.Contract(PERMIT2, PERMIT2_ABI, signer);
  const info = await p2.allowance(owner, token, UNIVERSAL_ROUTER);
  if (info[0] < need) {
    //@ts-expect-error : ignore
    const max160 = (1n << 160n) - 1n;
    //@ts-expect-error : ignore
    const exp48 = (1n << 48n) - 1n;
    const tx = await p2.approve(token, UNIVERSAL_ROUTER, max160, Number(exp48));
    await tx.wait();
  }
}

async function fetchSorQuoteForFunnelHip(args: {
  activeWallet: any;
  tokenIn: string;
  tokenOut: string;
  amountHuman: string;
}) {
  const provider = await getProviderFromWallet(args.activeWallet);
  const signer = await provider.getSigner();
  const recipient = await signer.getAddress();

  const payload = {
    tokenIn: args.tokenIn,
    tokenOut: args.tokenOut,
    amount: (args.amountHuman || '0').trim(),
    exactIn: true,
    recipient,
    protocols: 'v3',
    chainId: 999, // Hyper EVM
  };

  const res = await fetch(QUOTE_API, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Quote API ${res.status}: ${await res.text()}`);
  return await res.json();
}

async function fetchOnchainTokenBalance(
  holder: Address,
  token: Address,
): Promise<{ raw: string; units: number; decimals: number }> {
  const client = getRegionalClient();

  const [balRes, decRes] = await client.multicall({
    allowFailure: true,
    contracts: [
      {
        address: token,
        abi: ERC20_BAL_DEC_ABI,
        functionName: 'balanceOf',
        args: [holder],
      },
      {
        address: token,
        abi: ERC20_BAL_DEC_ABI,
        functionName: 'decimals',
        args: [],
      },
    ],
  });

  const raw = balRes.status === 'success' ? (balRes.result as bigint).toString() : '0';
  const decimals = decRes.status === 'success' ? Number(decRes.result as number) : 18;

  let units = 0;
  try {
    units = Number(formatUnits(BigInt(raw), decimals));
  } catch {
    units = 0;
  }
  return { raw, units, decimals };
}

interface TokenBuySellProps {
  poolType: 'v2' | 'v3';
  poolId: string;
}

interface TokenMarketDetails {
  id: string;
  derivedETH?: string;
  decimals?: string;
}
interface TokenMarketQueryData {
  Token?: TokenMarketDetails[];
  token?: TokenMarketDetails;
}
interface TokenMarketQueryVars {
  tokenId: string;
}

type EthPriceBundleData = {
  Bundle?: Array<{ ethPriceUSD?: string; ethPrice?: string }>;
  bundles?: Array<{ ethPriceUSD?: string; ethPrice?: string }>;
};

const FEE_TIER_OVERRIDES: Record<string, number> = {
  '0xdffaa8a371788b549ad0188c944fcbcfdd80922c': 10000,
  '0x938acc3dc66bf11827a27bd39ba363a33838a3c9': 10000,
};

const isHypePool = (token0: string, token1: string) => {
  const h = HYPE_TOKEN_ADDRESS.toLowerCase();
  return token0.toLowerCase() === h || token1.toLowerCase() === h;
};

export const TokenBuySell: FC<TokenBuySellProps> = ({ poolType, poolId }) => {
  const {
    buyPresets,
    sellPresets,
    selectedBuyPreset,
    selectedSellPreset,
    setSelectedBuyPreset,
    setSelectedSellPreset,
    setBuySlippage,
    setSellSlippage,
  } = usePresetSettingsStore();

  const [selectedFilter, setSelectedFilter] = useState<'BUY' | 'SELL'>('BUY');
  const [usdToggle, setUsdToggle] = useState(false);
  const [selectedBuyType, setSelectedBuyType] = useState('BUY_NOW');
  const signalChartRefresh = useChartRefreshStore((s) => s.signalRefresh);
  const [poolTypeTx, setPoolTypeTx] = useState('');

  const [isSlippageOpen, setIsSlippageOpen] = useState(false);

  const [swapRouterAddress, setSwapRouterAddress] = useState(HYPERSWAP_SWAPX_ROUTER);
  const searchParams = useSearchParams();
  useEffect(() => {
    const srcRaw = (searchParams?.get('src') || localStorage.getItem('ACTIVE_POOL_SRC') || '').toString().toLowerCase();

    let resolvedLabel = 'uniV3';
    let resolvedRouter = HYPERSWAP_SWAPX_ROUTER;

    if (srcRaw.includes('kitten')) {
      resolvedLabel = 'kittenV3';
      resolvedRouter = KITTENSWAP_SWAPPER_ADDRESS;
    } else if (srcRaw.includes('projectx') || srcRaw.includes('project')) {
      resolvedLabel = 'projectXV3';
      resolvedRouter = PROJECTX_SWAPX_ROUTER;
    } else if (srcRaw.includes('funnel') || srcRaw.includes('fun')) {
      const isHip = srcRaw.includes('hip');
      resolvedLabel = isHip ? 'funnelv3hip1' : 'funnelv3';
      resolvedRouter = isHip ? FUNDEX_SWAPPER_ADDRESS_NEW : FUNDEX_SWAPPER_ADDRESS;
    } else if (srcRaw.includes('uni') || srcRaw.includes('hyper')) {
      resolvedLabel = 'uniV3';
      resolvedRouter = HYPERSWAP_SWAPX_ROUTER;
    }

    setPoolTypeTx(resolvedLabel);
    const isFunnelHip = poolTypeTx === 'funnelv3hip1';
    setSwapRouterAddress(resolvedRouter);
  }, [searchParams]);

  const isBuy = selectedFilter === 'BUY';
  const activePresetKey = isBuy ? selectedBuyPreset : selectedSellPreset;
  const activePresets = isBuy ? buyPresets : sellPresets;
  const setSlippageForPreset = isBuy ? setBuySlippage : setSellSlippage;

  const effectiveSlippage = activePresets[activePresetKey].slippage ?? '1';

  const [localSlippageInput, setLocalSlippageInput] = useState(activePresets[activePresetKey].slippage ?? '');

  useEffect(() => {
    setLocalSlippageInput(activePresets[activePresetKey].slippage ?? '');
  }, [activePresetKey, activePresets]);

  const [buySellSettingOpen, setBuySellSettingOpen] = useState(false);
  const tokenInfo = useTokenDetailsStore((state) => state.details);

  const [amount, setAmount] = useState('');
  const [isSwapping, setIsSwapping] = useState(false);

  const [hypePriceInUSD, setHypePriceInUSD] = useState<number | null>(null);
  const [tokenPriceInUSD, setTokenPriceInUSD] = useState<number | null>(null);

  const [editPresets, setEditPresets] = useState(false);
  const { buyPresetAmounts, sellPresetAmounts, setBuyPresetAmounts, setSellPresetAmounts } = usePresetAmountStore();

  const handlePresetValueChange = (newValue: string, index: number) => {
    if (selectedFilter === 'BUY') {
      const updatedBuyPresets = [...buyPresetAmounts];
      updatedBuyPresets[index] = newValue;
      setBuyPresetAmounts(updatedBuyPresets);
    } else {
      const updatedSellPresets = [...sellPresetAmounts];
      updatedSellPresets[index] = newValue;
      setSellPresetAmounts(updatedSellPresets);
    }
  };

  const [txError, setTxError] = useState<string | null>(null);
  const [txSuccessHash, setTxSuccessHash] = useState<string | null>(null);
  const [conversionRate, setConversionRate] = useState<string>('N/A');

  const { wallets } = useWallets();
  const activeWallet = useMemo(() => wallets[0], [wallets]);
  const { ready, authenticated } = usePrivy();
  const triggerActivityRefetch = useTokenDetailsStore((state) => state.triggerActivityRefetch);

  const params = useParams();

  const cleanAddress = (addr: string) => (addr?.includes('-') ? addr?.split('-')[1] : addr);

  const matchedToken = useMemo(() => {
    return tokenInfo?.[0]?.primaryToken;
  }, [tokenInfo]);

  const marketDetailQueryDoc: DocumentNode =
    poolType === 'v3' ? GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV : GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV;
  const marketClient: ApolloClient<NormalizedCacheObject> = envoiClient;
  const ethPriceQueryDoc: DocumentNode = poolType === 'v3' ? GET_ETH_PRICE_BUNDLE_V3 : GET_ETH_PRICE_BUNDLE_V2;

  const [fetchTokenPriceData] = useLazyQuery<TokenMarketQueryData, TokenMarketQueryVars>(marketDetailQueryDoc, {
    client: marketClient,
  });

  const [fetchEthPrice] = useLazyQuery<EthPriceBundleData>(ethPriceQueryDoc, {
    client: marketClient,
  });

  const KHYPE_POOL_IDS = new Set<string>(
    ['999-0x4deb9fff3a9f0c03951c58478b6036010b33dd56', '999-0x0aa69ed4001cb4a73d800f366ce1cd5b9e820357'].map((a) =>
      a.toLowerCase(),
    ),
  );
  const KHYPE_TOKEN_ADDRESS = '999-0xfd739d4e423301ce9385c1fb8850539d657c296d';
  const isKhypePool = KHYPE_POOL_IDS.has((poolId || '').toLowerCase());
  const baseAddress = isKhypePool ? KHYPE_TOKEN_ADDRESS : HYPE_TOKEN_ADDRESS;
  const baseSymbol = isKhypePool ? 'kHYPE' : 'HYPE';

  const { balance: fetchedHypeBalance, refetchBalance: refetchHypeBalance } = useBalance({
    tokenAddress: isKhypePool ? baseAddress : undefined,
    decimals: 18,
  });
  const { balance: fetchedTokenBalance, refetchBalance: refetchTokenBalance } = useBalance({
    tokenAddress: cleanAddress(matchedToken?.id),
    decimals: parseInt(matchedToken?.decimals || '18', 10),
  });

  const [onchainHoldingRaw, setOnchainHoldingRaw] = useState<string>('0');
  const [onchainHoldingUnits, setOnchainHoldingUnits] = useState<number>(0);
  const [onchainHoldingDecimals, setOnchainHoldingDecimals] = useState<number>(18);

  const userAddrLower = activeWallet?.address?.toLowerCase() as Address | undefined;
  const tokenAddrLower = matchedToken?.id?.toLowerCase() as Address | undefined;

  const refetchOnchainHolding = useCallback(async () => {
    if (!userAddrLower || !tokenAddrLower) {
      setOnchainHoldingRaw('0');
      setOnchainHoldingUnits(0);
      return;
    }
    try {
      //@ts-expect-error : ignore
      const res = await fetchOnchainTokenBalance(userAddrLower, cleanAddress(tokenAddrLower));
      setOnchainHoldingRaw(res.raw);
      setOnchainHoldingUnits(res.units);
      setOnchainHoldingDecimals(res.decimals);
    } catch (e) {
      console.error('on-chain holding fetch failed', e);
      setOnchainHoldingRaw('0');
      setOnchainHoldingUnits(0);
    }
  }, [userAddrLower, tokenAddrLower]);

  useEffect(() => {
    refetchOnchainHolding();
  }, [refetchOnchainHolding]);

  useEffect(() => {
    const calculateRate = async () => {
      if (!matchedToken?.id) return;
      setHypePriceInUSD(null);
      setTokenPriceInUSD(null);
      setConversionRate('N/A');

      try {
        const [tokenPriceResult, hypePriceResult, ethPriceResult] = await Promise.all([
          fetchTokenPriceData({
            variables: { tokenId: matchedToken.id },
          }),
          fetchTokenPriceData({ variables: { tokenId: baseAddress } }),
          fetchEthPrice(),
        ]);

        const getDerivedEth = (data?: TokenMarketQueryData) => {
          const token = data?.Token?.[0] ?? data?.token ?? (data as any)?.tokens?.[0];
          const derived = (token as any)?.derivedETH ?? (token as any)?.derivedEth ?? '0';
          const parsed = parseFloat(derived);
          return Number.isFinite(parsed) ? parsed : 0;
        };

        const getEthPrice = (data?: EthPriceBundleData) => {
          //@ts-expect-error : ignore
          const bundle = data?.Bundle_by_pk ?? (data as any)?.Bundle_by_pk;
          const price = (bundle as any)?.ethPriceUSD ?? (bundle as any)?.ethPrice ?? '0';
          const parsed = parseFloat(price);
          return Number.isFinite(parsed) ? parsed : 0;
        };
        console.log('Fetched prices:', hypePriceResult.data, tokenPriceResult.data, ethPriceResult.data);
        const ethPrice = getEthPrice(ethPriceResult.data);
        const tokenDerivedEth = getDerivedEth(tokenPriceResult.data);
        const hypeDerivedEth = getDerivedEth(hypePriceResult.data);

        if (ethPrice > 0 && tokenDerivedEth > 0 && hypeDerivedEth > 0) {
          const tokenPriceUSD = tokenDerivedEth * ethPrice;
          const hypePriceUSD = hypeDerivedEth * ethPrice;
          setTokenPriceInUSD(tokenPriceUSD);
          setHypePriceInUSD(hypePriceUSD);
          const rate = tokenPriceUSD / hypePriceUSD;
          console.log('Calculated conversion rate:', rate);
          setConversionRate(rate.toFixed(4));
        } else {
          setConversionRate('N/A');
        }
      } catch (e) {
        console.error('Failed to calculate conversion rate:', e);
        setConversionRate('Error');
        setHypePriceInUSD(null);
        setTokenPriceInUSD(null);
      }
    };
    calculateRate();
  }, [matchedToken, poolType, fetchTokenPriceData, fetchEthPrice, baseAddress]);

  const isAmountExceedingBalance = useMemo(() => {
    if (!amount || parseFloat(amount) <= 0) return false;
    const amountNum = parseFloat(amount);
    if (selectedFilter === 'BUY') {
      return fetchedHypeBalance !== null && amountNum > parseFloat(fetchedHypeBalance);
    } else {
      return fetchedTokenBalance !== null && amountNum > parseFloat(fetchedTokenBalance);
    }
  }, [amount, selectedFilter, fetchedHypeBalance, fetchedTokenBalance]);

  const handleSlippageInputChange = (value: string) => {
    setLocalSlippageInput(value);
    const num = parseFloat(value);
    if (value === '') {
      setSlippageForPreset(activePresetKey, null);
    } else if (!isNaN(num) && num >= MIN_SLIPPAGE && num <= MAX_SLIPPAGE) {
      setSlippageForPreset(activePresetKey, value);
    }
  };

  const userAddress = activeWallet?.address?.toLowerCase();
  const tokenId = matchedToken?.id?.toLowerCase();

  const [traderStatsData, setTraderStatsData] = useState<any>(null);
  const [traderStatsLoading, setTraderStatsLoading] = useState(false);
  const [traderStatsError, setTraderStatsError] = useState<any>(null);

  const getFeeTierPair = async (tokenA: string, tokenB: string): Promise<number> => {
    const vars = { tokenA: tokenA.toLowerCase(), tokenB: tokenB.toLowerCase() };

    const cached = envoiClient.readQuery<{ direct: any[]; reverse: any[] }>({
      query: GET_TOP_POOL_FOR_PAIR,
      variables: vars,
    });
    const cachedFee = cached?.direct?.[0]?.feeTier ?? cached?.reverse?.[0]?.feeTier;
    if (cachedFee) return Number(cachedFee);

    const {
      data: { direct, reverse },
    } = await envoiClient.query({
      query: GET_TOP_POOL_FOR_PAIR,
      variables: vars,
      fetchPolicy: 'network-only',
    });

    return Number(direct?.[0]?.feeTier ?? reverse?.[0]?.feeTier ?? 0);
  };

  const {
    data: v2TraderStatsData,
    loading: v2TraderStatsLoading,
    error: v2TraderStatsError,
    refetch: refetchV2TraderStats,
  } = useQuery(GET_MY_V2_STATS, {
    client: envoiClient,
    variables: {
      tokenId: tokenId?.startsWith('0x') ? `999-${tokenId}` : tokenId,
      traderAddress: userAddress?.toLowerCase(),
      limit: 15,
      offset: 0,
    },
    skip: !tokenId || !userAddress,
  });

  console.log('Envio Trader Stats arrived:', v2TraderStatsData);

  useEffect(() => {
    if (v2TraderStatsData) {
      console.log('Envio Trader Stats arrived:', v2TraderStatsData.TokenTraderActivity);
    }
  }, [v2TraderStatsData]);

  const refetchTraderStats = useCallback(async () => {
    if (!tokenId || !userAddress) return;

    setTraderStatsLoading(true);
    try {
      const result = await envoiClient.query({
        query: GET_MY_V2_STATS,
        variables: {
          tokenId: tokenId?.startsWith('0x') ? `999-${tokenId}` : tokenId,
          traderAddress: userAddress,
          limit: 15, // Match your aggregation limit
          offset: 0,
        },
        fetchPolicy: 'network-only',
      });

      // FIX: Store the whole array, not just index [0]
      const activities = result?.data?.TokenTraderActivity || [];

      setTraderStatsData({
        tokenTraderActivities: activities,
      });
    } catch (error) {
      setTraderStatsError(error);
    } finally {
      setTraderStatsLoading(false);
    }
  }, [tokenId, userAddress, envoiClient]);

  useEffect(() => {
    if (poolType === 'v3' && tokenId && userAddress) {
      refetchTraderStats();
    }
  }, [tokenId, userAddress, poolType, refetchTraderStats]);

  const effectiveTraderStatsData = poolType === 'v3' ? traderStatsData : v2TraderStatsData;
  const effectiveTraderStatsLoading = poolType === 'v3' ? traderStatsLoading : v2TraderStatsLoading;
  const effectiveTraderStatsError = poolType === 'v3' ? traderStatsError : v2TraderStatsError;

  // Initialize aggregation variables
  let bought = 0;
  let sold = 0;
  let holding = onchainHoldingUnits;
  let pnl = 0;
  let totalBoughtTokenAmount = 0;
  let totalSoldTokenAmount = 0;

  if (effectiveTraderStatsData) {
    // Get the array of activities from Envio or your local state
    const activities =
      effectiveTraderStatsData.TokenTraderActivity || effectiveTraderStatsData.tokenTraderActivities || [];

    if (activities.length > 0) {
      // Aggregate all 15 entries
      activities.forEach((stats: any) => {
        bought += Number(stats.boughtUSD || 0);
        sold += Number(stats.soldUSD || 0);
        totalBoughtTokenAmount += Number(stats.boughtTokenAmount || 0);
        totalSoldTokenAmount += Number(stats.soldTokenAmount || 0);
      });

      // Calculate Weighted Average Buy Price
      // (Total USD spent / Total Tokens bought)
      const weightedAvgBuyPrice = totalBoughtTokenAmount > 0 ? bought / totalBoughtTokenAmount : 0;

      if (tokenPriceInUSD) {
        const remainingValueUSD = holding * tokenPriceInUSD;

        // Realized PNL: (Sell Price - Buy Price) * Amount Sold
        // Since we aggregated total sold USD, we subtract the cost basis of those tokens
        const costOfSold = weightedAvgBuyPrice * totalSoldTokenAmount;
        const realizedPNL = sold - costOfSold;

        // Unrealized PNL: Current Value - Cost Basis of remaining tokens
        const costOfRemaining = weightedAvgBuyPrice * holding;
        const unrealizedPNL = remainingValueUSD - costOfRemaining;

        pnl = realizedPNL + unrealizedPNL;
      }
    }
  }

  const holdingUSD = holding * (tokenPriceInUSD || 0);
  const pnlSimple = sold + holdingUSD - bought;

  const [hoverOnHolding, setHoverOnHolding] = useState(false);

  const userDisplayStats = useMemo(() => {
    const safeHypePrice = hypePriceInUSD || 1;
    const holdingValueUSD = holdingUSD;

    return {
      boughtUSD: bought,
      soldUSD: sold,
      pnlUSD: pnlSimple,
      holdingRaw: holding,
      holdingUSD: holdingValueUSD,
      boughtHYPE: hypePriceInUSD ? bought / hypePriceInUSD : 0,
      soldHYPE: hypePriceInUSD ? sold / hypePriceInUSD : 0,
      pnlHYPE: hypePriceInUSD ? pnlSimple / hypePriceInUSD : 0,
      holdingHYPE: holdingValueUSD / safeHypePrice,
    };
  }, [bought, sold, pnlSimple, holding, holdingUSD, hypePriceInUSD]);

  const tabOptions = useMemo(() => {
    const isLoading =
      effectiveTraderStatsLoading || !effectiveTraderStatsData || hypePriceInUSD === null || tokenPriceInUSD === null;

    const formatDisplayValue = (usdValue: number, hypeValue: number, prefix = '$', suffix = '') => {
      if (isLoading) return <InlineShimmer />;
      if (usdToggle) {
        return `${formatTokenValue(hypeValue, '0.00', 3, 2)}`;
      }
      return `${prefix}${formatTokenValue(usdValue, '0.00', 2)}${suffix}`;
    };

    return [
      {
        label: 'Bought',
        value: formatDisplayValue(userDisplayStats.boughtUSD, userDisplayStats.boughtHYPE),
      },
      {
        label: 'Holding',
        value: isLoading ? (
          <InlineShimmer />
        ) : (
          <Tooltip
            text={formatTokenValue(userDisplayStats.holdingRaw, '0.00') + ' ' + matchedToken?.symbol}
            placement="top">
            <span>{formatDisplayValue(userDisplayStats.holdingUSD, userDisplayStats.holdingHYPE)}</span>
          </Tooltip>
        ),
      },
      {
        label: 'Sold',
        value: formatDisplayValue(userDisplayStats.soldUSD, userDisplayStats.soldHYPE),
      },
      {
        label: 'P&L',
        value: isLoading ? (
          <InlineShimmer />
        ) : (
          <Tooltip
            text={usdToggle ? `${userDisplayStats.pnlHYPE.toFixed(6)} HYPE` : `$ ${userDisplayStats.pnlUSD.toFixed(6)}`}
            placement="topRight">
            <span
              className={twMerge(userDisplayStats.pnlUSD >= 0 ? 'text-green-500' : 'text-red-500', 'cursor-pointer')}>
              {usdToggle
                ? `${formatTokenValue(Math.abs(userDisplayStats.pnlHYPE), '0.00', 2)}`
                : `$${formatTokenValue(Math.abs(userDisplayStats.pnlUSD), '0.00', 2)}`}
            </span>
          </Tooltip>
        ),
      },
    ];
  }, [
    effectiveTraderStatsLoading,
    effectiveTraderStatsData,
    usdToggle,
    userDisplayStats,
    hypePriceInUSD,
    tokenPriceInUSD,
    matchedToken?.symbol,
  ]);

  const handleSwap = useCallback(async () => {
    if (!activeWallet || !authenticated) return;

    if (!amount || +amount <= 0) {
      toast.error('Enter amount');
      return;
    }
    if (isAmountExceedingBalance) {
      toast.error('Insufficient balance');
      return;
    }
    if (!matchedToken?.id) {
      toast.error('Invalid token');
      return;
    }

    setIsSwapping(true);
    setTxError(null);
    setTxSuccessHash(null);

    try {
      const eip1193 = await activeWallet.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193);
      const signer = await provider.getSigner();
      const userAddr = await signer.getAddress();
      const chainId = Number((await provider.getNetwork()).chainId);

      const isBuy = selectedFilter === 'BUY';
      const tokenIn = isBuy ? cleanAddress(baseAddress) : cleanAddress(matchedToken.id!);
      const tokenOut = isBuy ? cleanAddress(matchedToken.id!) : cleanAddress(baseAddress);

      const inDecs = isBuy ? 18 : Number(matchedToken.decimals ?? '18');
      const outDecs = isBuy ? Number(matchedToken.decimals ?? '18') : 18;
      const amountIn = ethers.parseUnits(trimToDecimals(amount, inDecs), inDecs);

      const isTokenInNative = tokenIn.toLowerCase() === cleanAddress(HYPE_TOKEN_ADDRESS).toLowerCase();

      // ===== SOR path ONLY for funnel hip =====
      const isFunnelHip = poolTypeTx === 'funnelv3hip1';
      if (isFunnelHip) {
        try {
          // 1) fetch SOR quote → UR calldata
          const quote = await fetchSorQuoteForFunnelHip({
            activeWallet,
            tokenIn,
            tokenOut,
            amountHuman: amount,
          });

          const to = (quote?.methodParameters?.to ?? UNIVERSAL_ROUTER) as `0x${string}`;
          const calldata = quote?.methodParameters?.calldata as `0x${string}` | undefined;
          const valueHex = (quote?.methodParameters?.value ?? '0x0') as `0x${string}`;

          if (!calldata) throw new Error('SOR quote failed: empty calldata');

          // 2) If ERC-20 in, ensure Permit2 allowances
          if (!isTokenInNative) {
            await ensurePermit2Ready(activeWallet, tokenIn, amountIn);
          }

          // 3) Execute Universal Router plan
          const tx = await signer.sendTransaction({
            to,
            data: calldata,
            value: isTokenInNative ? valueHex : '0x0',
          });
          await tx.wait();

          toast.success(
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">Transaction successful!</span>
              <div className="flex gap-1">
                <p className="text-sm font-medium">Hash:</p>
                <a
                  href={`https://hyperevmscan.io/tx/${tx.hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer text-sm text-blue-400 underline hover:text-blue-300"
                  onClick={(e) => e.stopPropagation()}>
                  {tx.hash.substring(0, 6)}...
                  {tx.hash.substring(tx.hash.length - 4)}
                </a>
              </div>
            </div>,
          );
          setTxSuccessHash(tx.hash);

          if (refetchStatsTimeout.current) clearTimeout(refetchStatsTimeout.current);
          refetchStatsTimeout.current = setTimeout(() => {
            refetchHypeBalance();
            refetchTokenBalance();
            refetchTraderStats();
            refetchOnchainHolding();
          }, 2500);

          setTimeout(() => {
            signalChartRefresh();
            triggerActivityRefetch();
          }, 5000);

          setIsSwapping(false);
          return; // IMPORTANT: don't fall through to legacy path
        } catch (e: any) {
          toast.error(e?.message ?? 'SOR swap failed');
          setIsSwapping(false);
          return;
        }
      }
      // ===== end SOR path =====

      // ===== Legacy paths (unchanged) =====
      const routerAbi =
        swapRouterAddress === KITTENSWAP_SWAPPER_ADDRESS
          ? KITTENSWAPX_ROUTER_ABI
          : swapRouterAddress === PROJECTX_SWAPX_ROUTER
            ? SWAPX_ABI
            : SWAPX_ABI;
      const router = new ethers.Contract(swapRouterAddress, routerAbi, signer);

      if (!isTokenInNative) {
        const erc20 = new ethers.Contract(tokenIn, ERC20_ABI, signer);
        if ((await erc20.allowance(userAddr, swapRouterAddress)) < amountIn) {
          await (await erc20.approve(swapRouterAddress, ethers.MaxUint256)).wait();
        }
      }

      const t0 = (tokenInfo?.[0] as any)?.token0?.id?.toLowerCase();
      const t1 = (tokenInfo?.[0] as any)?.token1?.id?.toLowerCase();
      if (!t0 || !t1) throw new Error('Pool tokens unknown');

      const tokenInLower = tokenIn.toLowerCase();
      const tokenOutLower = tokenOut.toLowerCase();

      const connector = tokenInLower !== t0 && tokenOutLower !== t0 ? t0 : t1;
      const hypePool = t0 === baseAddress.toLowerCase() || t1 === baseAddress.toLowerCase();

      const deadline = Math.floor(Date.now() / 1e3) + 20 * 60;
      //@ts-expect-error : ignore
      const minOut = 0n;
      //@ts-expect-error : ignore
      let txValue = 0n;
      let calldata: `0x${string}`;

      if (hypePool) {
        if (poolTypeTx === 'uniV2') {
          calldata = router.interface.encodeFunctionData('swapV2ExactIn', [
            tokenIn,
            tokenOut,
            amountIn,
            minOut,
            poolId,
          ]) as `0x${string}`;
        } else {
          const rawFee =
            swapRouterAddress === KITTENSWAP_SWAPPER_ADDRESS
              ? getFeeTier(true, matchedToken.id)
              : (FEE_TIER_OVERRIDES[cleanAddress(poolId).toLowerCase()] ??
                (await getFeeTierFromPool(cleanAddress(poolId), provider)));

          const fee = typeof rawFee === 'bigint' ? Number(rawFee) : rawFee;

          calldata = router.interface.encodeFunctionData('swapV3ExactIn', [
            {
              tokenIn,
              tokenOut,
              fee,
              recipient: userAddr,
              deadline,
              amountIn,
              amountOutMinimum: minOut,
              sqrtPriceLimitX96: 0,
            },
          ]) as `0x${string}`;
        }
        if (isTokenInNative) txValue = amountIn;
      } else {
        if (poolTypeTx === 'uniV2') {
          const v2Path = [tokenIn, connector, tokenOut];
          calldata = router.interface.encodeFunctionData('swapV2MultiHopExactIn', [
            tokenIn,
            amountIn,
            minOut,
            v2Path,
            userAddr,
            deadline,
            await router.factoryV2(),
          ]) as `0x${string}`;
        } else {
          const feeA = await getFeeTierPair(tokenIn, connector);
          const uiFeeRaw = await getFeeTierFromPool(poolId, provider);
          const feeB = typeof uiFeeRaw === 'bigint' ? Number(uiFeeRaw) : uiFeeRaw;

          if (!feeA || !feeB) throw new Error('No route found');

          const tIn = new Token(chainId, tokenIn, inDecs);
          const tConn = new Token(chainId, connector, 18);
          const tOut = new Token(chainId, tokenOut, outDecs);

          const poolHop1 = {
            token0: tIn.sortsBefore(tConn) ? tIn : tConn,
            token1: tIn.sortsBefore(tConn) ? tConn : tIn,
            fee: feeA,
          };
          const poolHop2 = {
            token0: tConn.sortsBefore(tOut) ? tConn : tOut,
            token1: tConn.sortsBefore(tOut) ? tOut : tConn,
            fee: feeB,
          };

          const pathBytes = encodeRouteToPath(
            //@ts-expect-error : ignore
            { input: tIn, output: tOut, pools: [poolHop1, poolHop2] },
            false,
          ) as `0x${string}`;

          calldata = router.interface.encodeFunctionData('swapV3MultiHopExactIn', [
            {
              path: pathBytes,
              recipient: userAddr,
              deadline,
              amountIn,
              amountOutMinimum: minOut,
            },
          ]) as `0x${string}`;
        }
        if (isTokenInNative) txValue = amountIn;
      }

      const tx = await signer.sendTransaction({
        to: swapRouterAddress,
        data: calldata,
        value: txValue,
      });
      await tx.wait();

      toast.success(
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Transaction successful!</span>
          <div className="flex gap-1">
            <p className="text-sm font-medium">Hash:</p>
            <a
              href={`https://hyperevmscan.io/tx/${tx.hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer text-sm text-blue-400 underline hover:text-blue-300"
              onClick={(e) => e.stopPropagation()}>
              {tx.hash.substring(0, 6)}...
              {tx.hash.substring(tx.hash.length - 4)}
            </a>
          </div>
        </div>,
      );
      setTxSuccessHash(tx.hash);

      if (refetchStatsTimeout.current) clearTimeout(refetchStatsTimeout.current);
      refetchStatsTimeout.current = setTimeout(() => {
        refetchHypeBalance();
        refetchTokenBalance();
        refetchTraderStats();
        refetchOnchainHolding();
      }, 2500);

      setTimeout(() => {
        signalChartRefresh();
        triggerActivityRefetch();
      }, 5000);
    } catch (err: any) {
      if (err.code === 'ACTION_REJECTED') {
        toast.error('Transaction rejected by user');
      } else {
        toast.error(err.message ?? 'Swap failed');
      }
      setTxError(err.message ?? 'Reverted');
      console.error(err);
    } finally {
      setIsSwapping(false);
    }
  }, [
    amount,
    selectedFilter,
    activeWallet,
    authenticated,
    isAmountExceedingBalance,
    matchedToken,
    poolTypeTx,
    poolId,
    swapRouterAddress,
    tokenInfo,
    signalChartRefresh,
    triggerActivityRefetch,
    refetchHypeBalance,
    refetchTokenBalance,
    refetchTraderStats,
    refetchOnchainHolding,
    baseAddress,
  ]);

  const handlePresetClick = (value: string) => {
    if (editPresets) return;

    const pct = Number(value);
    if (!Number.isFinite(pct) || pct <= 0) {
      toast.error('Preset Amount Invalid.');
      return;
    }

    if (selectedFilter === 'BUY') {
      setAmount(value);
      return;
    }

    const decs = onchainHoldingDecimals ?? parseInt(matchedToken?.decimals || '18', 10);
    //@ts-expect-error : ignore
    let balRaw: bigint = 0n;
    try {
      balRaw = BigInt(onchainHoldingRaw || '0');
    } catch {
      //@ts-expect-error : ignore
      balRaw = 0n;
    }

    let amtRaw: bigint;
    switch (pct) {
      case 100:
        amtRaw = balRaw;
        break;
      case 75:
        //@ts-expect-error : ignore
        amtRaw = (balRaw * 3n) / 4n;
        break;
      case 50:
        //@ts-expect-error : ignore
        amtRaw = balRaw / 2n;
        break;
      case 25:
        //@ts-expect-error : ignore
        amtRaw = balRaw / 4n;
        break;
      default:
        //@ts-expect-error : ignore
        amtRaw = (balRaw * BigInt(pct)) / 100n;
    }

    const amountStr = formatUnits(amtRaw, decs);

    setAmount(amountStr);
  };

  const onMaxClick = useCallback(() => {
    if (selectedFilter === 'BUY') {
      if (isKhypePool) {
        if (fetchedHypeBalance) setAmount(fetchedHypeBalance);
      } else {
        handleMaxClick(selectedFilter, fetchedHypeBalance, setAmount, fetchedTokenBalance);
      }
    } else {
      handleMaxClick(selectedFilter, fetchedHypeBalance, setAmount, fetchedTokenBalance);
    }
  }, [selectedFilter, isKhypePool, fetchedHypeBalance, fetchedTokenBalance, setAmount]);

  const refetchStatsTimeout = useRef<NodeJS.Timeout | null>(null);

  return (
    <>
      <div className="border-default flex flex-col gap-2 border-b py-2">
        {authenticated && activeWallet && (
          <div className="border-default -my-2 grid grid-cols-4 border-t">
            {tabOptions.map((tab, idx) => (
              <div
                key={tab.label}
                className={twMerge(
                  'border-default relative flex flex-col items-center justify-center border-r bg-[#171717] py-1 md:py-1.5',
                )}>
                <span className="text-muted flex items-center gap-1 text-xs font-medium md:text-sm">
                  {tab.label}
                  {idx === 3 && (
                    <button
                      onClick={() => setUsdToggle((prev) => !prev)}
                      className="relative cursor-pointer">
                      {usdToggle ? (
                        <img
                          src="/assets/icons/tokenDetails/hypeToggle.svg"
                          alt="Toggle to USD"
                          className="h-4 w-4 object-contain"
                        />
                      ) : (
                        <img
                          src="/assets/icons/tokenDetails/usdToggle.svg"
                          alt="Toggle to HYPE"
                          className="h-4 w-4 object-contain"
                        />
                      )}
                    </button>
                  )}
                </span>
                <span
                  className={twMerge(
                    'mt-0.5 flex items-center gap-1 font-bold',
                    idx === 3 ? '' : 'text-white',
                    idx !== 3 ? 'text-xs md:text-sm' : 'text-[13px]',
                  )}>
                  {usdToggle && (
                    <img
                      src="/assets/icons/tokens/hype.svg"
                      alt=""
                      className="h-2 w-2 md:h-3 md:w-3"
                    />
                  )}{' '}
                  {tab.value}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="border-default grid grid-cols-2 border-t border-b font-medium">
          <button
            onClick={() => setSelectedFilter('BUY')}
            className={twMerge(
              'cursor-pointer py-2 text-center text-xs',
              selectedFilter === 'BUY' ? 'green bg-[#00c22063]' : 'text-muted',
            )}>
            BUY
          </button>
          <button
            onClick={() => setSelectedFilter('SELL')}
            className={twMerge(
              'cursor-pointer py-2 text-center text-xs',
              selectedFilter === 'SELL' ? 'text-red bg-[#ff000063]' : 'text-muted',
            )}>
            SELL
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between px-4 text-xs font-medium uppercase">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex items-center gap-1"
              onClick={() => setSelectedBuyType('BUY_NOW')}>
              <input
                type="radio"
                checked={selectedBuyType === 'BUY_NOW'}
                readOnly
              />
              <p>{selectedFilter === 'BUY' ? 'BUY NOW' : 'SELL NOW'}</p>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <p className="text-muted">
              BAL:{' '}
              {formatPriceWithSubscript(
                parseFloat((selectedFilter === 'BUY' ? fetchedHypeBalance : fetchedTokenBalance) || '0'),
                '0.0',
              ) ?? '0.00'}{' '}
              {selectedFilter === 'BUY' ? baseSymbol : matchedToken?.symbol}
            </p>
            <button
              onClick={onMaxClick}
              disabled={selectedFilter === 'BUY' ? !fetchedHypeBalance : !fetchedTokenBalance}
              className="border-default card-bg text-xxs rounded-default border px-1.5 py-0.5 font-medium text-white uppercase disabled:cursor-not-allowed disabled:opacity-50">
              max
            </button>
          </div>
        </div>

        <div className="mx-4 mb-2 flex flex-col space-y-0.5">
          <div className="flex items-center justify-between gap-2 rounded-t-md bg-[#1F1F1F] px-4 py-2">
            <p className="text-muted text-xs font-semibold">Amount</p>
            <input
              type="text"
              inputMode="decimal"
              className="w-full border-none bg-transparent px-2 py-1 text-right text-xs font-medium outline-none"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isSwapping}
            />
            <p className="text-muted text-xs font-semibold">
              {selectedFilter === 'BUY' ? baseSymbol : matchedToken?.symbol}
            </p>
          </div>
          <div className="border-default grid grid-cols-5 overflow-hidden rounded-b-md border text-xs font-medium">
            {(selectedFilter === 'BUY' ? buyPresetAmounts : sellPresetAmounts).map((value, index) => (
              <div
                key={index}
                className="border-default border-r py-1 text-center">
                {editPresets ? (
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => handlePresetValueChange(e.target.value, index)}
                    className="w-full bg-transparent text-center outline-none"
                  />
                ) : (
                  <p
                    className="cursor-pointer"
                    onClick={() => handlePresetClick(value)}>
                    {value}
                    {selectedFilter === 'SELL' ? '%' : ''}
                  </p>
                )}
              </div>
            ))}
            <div
              className="cursor-pointer bg-[#3E3E3E] py-1 text-center"
              onClick={() => setEditPresets((prev) => !prev)}>
              <p>{editPresets ? 'Done' : 'Edit'}</p>
            </div>
          </div>
        </div>

        <p className="text-muted px-4 text-xs font-medium">
          1 {matchedToken?.symbol} = {conversionRate} {baseSymbol}
        </p>

        <button
          onClick={handleSwap}
          disabled={isSwapping || !activeWallet || !amount || isAmountExceedingBalance}
          className="mx-auto mt-1 mb-3 w-[91%] rounded-md bg-green-600 py-2 text-center text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-[#3E3E3E]">
          {isSwapping ? 'Processing...' : selectedFilter === 'BUY' ? 'BUY' : 'SELL'}
        </button>

        <div
          className="flex cursor-pointer items-center justify-between px-4"
          onClick={() => setIsSlippageOpen((open) => !open)}>
          <div className="flex items-center gap-1">
            <span className="card-bg rounded-default border-default h-4 w-4 border p-0.5">
              <TrendingUp className="h-full w-full" />
            </span>
            <p className="text-muted text-xs font-medium">
              Slippage{' '}
              <span className={effectiveSlippage !== '1' ? 'text-red' : 'text-green-500'}>{effectiveSlippage}%</span>
            </p>
          </div>
          {isSlippageOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </div>
        <AnimatePresence>
          {isSlippageOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                duration: 0.3,
                ease: 'easeInOut',
                opacity: { duration: 0.2 },
              }}
              className="overflow-hidden">
              <div className="mt-2 flex items-center justify-between gap-4 px-4 py-2">
                <button
                  type="button"
                  onClick={() => handleSlippageInputChange('')}
                  className={twMerge(
                    'shrink-0 rounded-md border px-3 py-1.5 text-center text-xs font-medium transition-colors',
                    effectiveSlippage === '20'
                      ? 'border-white text-white'
                      : 'text-muted border-white/10 hover:border-white/50',
                  )}>
                  Auto 20%
                </button>
                <div className="relative w-full">
                  <input
                    type="number"
                    placeholder="Custom"
                    className="h-7.5 w-full rounded-md border border-white/10 bg-[#1F1F1F] px-2 pr-6 text-xs font-medium transition-colors outline-none focus:border-white/50"
                    value={localSlippageInput}
                    onChange={(e) => handleSlippageInputChange(e.target.value)}
                  />
                  <span className="text-muted absolute top-1/2 right-2 -translate-y-1/2 text-xs">%</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <QuickTrendSettingsModal
        buySellSettingOpen={buySellSettingOpen}
        setBuySellSettingOpen={setBuySellSettingOpen}
      />
    </>
  );
};
