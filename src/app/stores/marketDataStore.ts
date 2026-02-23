//@ts-nocheck
'use client';
import { create } from 'zustand';
import {
  GET_ERC20_TOKEN_METADATA,
  GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV,
  GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV,
  GET_ETH_PRICE_BUNDLE_V3,
  GET_ETH_PRICE_BUNDLE_V2,
} from '@/app/graphql/queries'; // Adjust path as needed
import {
  erc20Client,
  newClientV3,
  newClientV2,
} from '@/lib/apolloClient'; // Adjust path

// Helper function to convert BigInt string to number, applying decimals
const formatBigIntToNumberForStore = (
  valueStrInput: string | undefined | { value?: string }, // Allow for object input
  decimals: number | undefined,
  tokenIdForLog: string = 'N/A', // For logging context
): number => {
  let valueStr: string | undefined;

  if (
    typeof valueStrInput === 'object' &&
    valueStrInput !== null &&
    'value' in valueStrInput
  ) {
    valueStr = valueStrInput.value;
  } else if (typeof valueStrInput === 'string') {
    valueStr = valueStrInput;
  } else {
    // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Input valueStr is undefined or not a string/object with value.`);
    return 0;
  }

  // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Effective valueStr: '${valueStr}', Input decimals: ${decimals}`);
  if (!valueStr || valueStr === '0' || decimals === undefined) {
    // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 1: Returning 0 (valueStr: ${valueStr}, decimals: ${decimals})`);
    return 0;
  }
  try {
    if (valueStr.includes('.')) {
      const num = parseFloat(valueStr);
      const result = isNaN(num) ? 0 : num;
      // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 2 (decimal string): Parsed to ${result}`);
      return result;
    }
    const val = BigInt(valueStr);
    if (val === BigInt(0)) {
      // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 3 (BigInt zero): Returning 0`);
      return 0;
    }
    const divisor = BigInt(10) ** BigInt(decimals);
    if (divisor === BigInt(0)) {
      // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 4 (Divisor zero): Returning 0`);
      return 0;
    }
    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    const result = Number((val * scaleFactor) / divisor) / Number(scaleFactor);
    // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 5 (BigInt calc): Result ${result}`);
    return result;
  } catch (e) {
    // console.error(`[Store MC Helper] Token: ${tokenIdForLog}, Error for valueStr: '${valueStr}', decimals: ${decimals}`, e);
    const num = parseFloat(valueStr); // Attempt parseFloat on the original string if BigInt failed
    const result = isNaN(num) ? 0 : num;
    // console.log(`[Store MC Helper] Token: ${tokenIdForLog}, Condition 6 (Catch fallback): Parsed to ${result}`);
    return result;
  }
};

interface MarketCapInfo {
  marketCapUSD: number | null;
  isLoading: boolean;
  error: string | null;
  debug?: {
    tokenId: string;
    dataSourceType: 'v2' | 'v3';
    rawTotalSupplyInput?: string | { value?: string }; // Store the input as received
    effectiveTotalSupplyStr?: string;
    decimals?: number;
    calculatedTotalSupplyNum?: number;
    rawDerivedETH?: string;
    calculatedDerivedETHNum?: number;
    rawEthPrice?: string;
    calculatedEthPriceNum?: number;
    finalCalculatedMC?: number;
  };
}

interface MarketDataState {
  marketCaps: Record<string, MarketCapInfo>;
  fetchMarketCap: (
    tokenId: string,
    dataSourceType: 'v2' | 'v3',
  ) => Promise<void>;
  getMarketCapInfo: (tokenId: string) => MarketCapInfo | undefined;
}

export const useMarketDataStore = create<MarketDataState>((set, get) => ({
  marketCaps: {},
  getMarketCapInfo: (tokenId: string) => {
    return get().marketCaps[tokenId];
  },
  fetchMarketCap: async (tokenId: string, dataSourceType: 'v2' | 'v3') => {
    if (!tokenId) {
      return;
    }

    const existingEntry = get().marketCaps[tokenId];
    if (
      existingEntry?.isLoading ||
      (existingEntry &&
        existingEntry.marketCapUSD !== null &&
        !existingEntry.error)
    ) {
      return;
    }

    set((state) => ({
      marketCaps: {
        ...state.marketCaps,
        [tokenId]: { marketCapUSD: null, isLoading: true, error: null },
      },
    }));

    let rawTotalSupplyInput: { value: any } | null,
      effectiveTotalSupplyStr,
      decimals,
      calculatedTotalSupplyNum,
      rawDerivedETH,
      calculatedDerivedETHNum,
      rawEthPrice,
      calculatedEthPriceNum;

    let finalCalculatedMC = 0;

    try {
      const { data: metadataData, error: metadataError } =
        await erc20Client.query({
          query: GET_ERC20_TOKEN_METADATA,
          variables: { tokenId },
          fetchPolicy: 'network-only',
        });
      if (metadataError)
        throw new Error(
          `ERC20 Metadata query failed: ${metadataError.message}`,
        );

      const tokenMetadata = metadataData?.erc20Contract;
      if (
        !tokenMetadata ||
        tokenMetadata.decimals === undefined ||
        tokenMetadata.decimals === null
      ) {
        throw new Error('Missing token metadata or decimals.');
      }

      rawTotalSupplyInput = tokenMetadata.totalSupply; // This might be an object or string

      // Determine the effective string for total supply
      if (
        typeof rawTotalSupplyInput === 'object' &&
        rawTotalSupplyInput !== null &&
        'value' in rawTotalSupplyInput &&
        typeof rawTotalSupplyInput.value === 'string'
      ) {
        effectiveTotalSupplyStr = rawTotalSupplyInput.value;
      } else if (typeof rawTotalSupplyInput === 'string') {
        effectiveTotalSupplyStr = rawTotalSupplyInput;
      } else {
        throw new Error(
          'Total supply from ERC20 metadata is in an unexpected format or missing.',
        );
      }

      decimals = parseInt(tokenMetadata.decimals);
      calculatedTotalSupplyNum = formatBigIntToNumberForStore(
        effectiveTotalSupplyStr,
        decimals,
        tokenId,
      );

      if (calculatedTotalSupplyNum === 0) {
        set((state) => ({
          marketCaps: {
            ...state.marketCaps,
            [tokenId]: {
              marketCapUSD: 0,
              isLoading: false,
              error: 'Processed total supply is 0',
              debug: {
                tokenId,
                dataSourceType,
                rawTotalSupplyInput,
                effectiveTotalSupplyStr,
                decimals,
                calculatedTotalSupplyNum,
                finalCalculatedMC: 0,
              },
            },
          },
        }));
        return;
      }

      const marketDetailQuery =
        dataSourceType === 'v3'
          ? GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV
          : GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV;
      const marketClient =
        dataSourceType === 'v3' ? newClientV3 : newClientV2;

      const { data: marketDetailData, error: marketDetailErr } =
        await marketClient.query({
          query: marketDetailQuery,
          variables: { tokenId },
          fetchPolicy: 'network-only',
        });
      if (marketDetailErr)
        throw new Error(
          `Market Detail (derivedETH) query failed: ${marketDetailErr.message}`,
        );
      rawDerivedETH = marketDetailData?.token?.derivedETH;
      calculatedDerivedETHNum = parseFloat(rawDerivedETH || '0');

      const ethPriceQuery =
        dataSourceType === 'v3'
          ? GET_ETH_PRICE_BUNDLE_V3
          : GET_ETH_PRICE_BUNDLE_V2;
      const { data: bundleData, error: bundleErr } = await marketClient.query({
        query: ethPriceQuery,
        fetchPolicy: 'network-only',
      });
      if (bundleErr)
        throw new Error(`ETH Price Bundle query failed: ${bundleErr.message}`);
      rawEthPrice =
        dataSourceType === 'v3'
          ? bundleData?.bundles?.[0]?.ethPriceUSD
          : bundleData?.bundles?.[0]?.ethPrice;
      calculatedEthPriceNum = parseFloat(rawEthPrice || '0');

      if (
        calculatedDerivedETHNum > 0 &&
        calculatedEthPriceNum > 0 &&
        calculatedTotalSupplyNum > 0
      ) {
        finalCalculatedMC =
          calculatedTotalSupplyNum *
          calculatedDerivedETHNum *
          calculatedEthPriceNum;
      } else {
        finalCalculatedMC = 0;
      }

      set((state) => ({
        marketCaps: {
          ...state.marketCaps,
          [tokenId]: {
            marketCapUSD: finalCalculatedMC,
            isLoading: false,
            error: null,
            debug: {
              tokenId,
              dataSourceType,
              rawTotalSupplyInput,
              effectiveTotalSupplyStr,
              decimals,
              calculatedTotalSupplyNum,
              rawDerivedETH,
              calculatedDerivedETHNum,
              rawEthPrice,
              calculatedEthPriceNum,
              finalCalculatedMC,
            },
          },
        },
      }));
    } catch (error: any) {
      set((state) => ({
        marketCaps: {
          ...state.marketCaps,
          [tokenId]: {
            marketCapUSD: null,
            isLoading: false,
            error: error.message,
            debug: {
              tokenId,
              dataSourceType,
              rawTotalSupplyInput,
              effectiveTotalSupplyStr,
              decimals,
              calculatedTotalSupplyNum,
              rawDerivedETH,
              calculatedDerivedETHNum,
              rawEthPrice,
              calculatedEthPriceNum,
              finalCalculatedMC,
            },
          },
        },
      }));
    }
  },
}));
