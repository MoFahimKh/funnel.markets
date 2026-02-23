'use client';

import React, { useEffect, useState } from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { useQuery, useLazyQuery } from '@apollo/client';
import {
  GET_DEPLOYER_TOKENS_EXTENDED,
  GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV,
  GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV,
  GET_ETH_PRICE_BUNDLE_V3,
  GET_ETH_PRICE_BUNDLE_V2,
} from '@/app/graphql/queries';
import { erc20Client, newClientV3, newClientV2 } from '@/lib/apolloClient';
import { formatDistanceToNowStrict } from 'date-fns';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';

// --- Helper Functions ---
const formatBigIntToDecimal = (
  valueStr: string | undefined,
  decimals: number | undefined,
  _precision: number = 2,
): number => {
  if (!valueStr || decimals === undefined) {
    return 0;
  }
  try {
    if (valueStr.includes('.')) {
      const num = parseFloat(valueStr);
      return isNaN(num) ? 0 : num;
    }

    const val = BigInt(valueStr);
    const divisor = BigInt(10) ** BigInt(decimals);

    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);

    const result = Number((val * scaleFactor) / divisor) / Number(scaleFactor);
    return result;
  } catch (e) {
    const num = parseFloat(valueStr);
    return isNaN(num) ? 0 : num;
  }
};

const formatCurrencyDisplay = (
  value: number | undefined,
  defaultVal = 'N/A',
): string => {
  if (value === undefined || isNaN(value)) return defaultVal;
  if (Math.abs(value) >= 1_000_000_000)
    return `$${(value / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(value) >= 1_000_000)
    return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
};

const formatAge = (timestampStr: string | undefined): string => {
  if (!timestampStr) return 'N/A';
  const timestamp = parseInt(timestampStr);
  if (isNaN(timestamp)) return 'N/A';
  return formatDistanceToNowStrict(new Date(timestamp * 1000), {
    addSuffix: false,
  })
    .replace('about ', '')
    .replace('minutes', 'M')
    .replace('minute', 'M')
    .replace('hours', 'H')
    .replace('hour', 'H')
    .replace('days', 'D')
    .replace('day', 'D')
    .replace('months', 'Mo') // Differentiate Month from Minute
    .replace('month', 'Mo')
    .replace('years', 'Y')
    .replace('year', 'Y')
    .replace(/\s/g, ''); // Remove spaces
};

// --- TypeScript Interfaces ---
interface DeployerToken {
  id: string;
  name?: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  tokenCreatedAt?: string;
  holderCount?: string;
}
interface DeployerTokensQueryData {
  erc20Contracts: DeployerToken[];
}
interface DeployerTokensQueryVars {
  deployerAddress: string;
  first: number;
}

interface TokenMarketDetailsV3 {
  id: string;
  derivedETH?: string;
  totalValueLockedUSD?: string;
  volumeUSD?: string; // Overall volume
  tokenHourData: Array<{ volumeUSD?: string }>;
}
interface TokenMarketDetailsV2 {
  id: string;
  derivedETH?: string;
  totalLiquidity?: string; // In native units
  tradeVolumeUSD?: string; // Overall volume
  tokenHourData: Array<{ volumeUSD?: string }>;
}
interface TokenMarketV3QueryData {
  token?: TokenMarketDetailsV3;
}
interface TokenMarketV2QueryData {
  token?: TokenMarketDetailsV2;
}
interface TokenMarketQueryVars {
  tokenId: string;
}

interface EthPriceBundleV3Data {
  bundles: Array<{ ethPriceUSD?: string }>;
}
interface EthPriceBundleV2Data {
  bundles: Array<{ ethPrice?: string }>;
}

type DevTokenRow = {
  id: string; // token id
  iconUrl: string;
  token: string; // symbol
  age: string;
  migrated: boolean; // Static false for now
  mc: string;
  liq: string;
  holders: number | string;
  vol1h: string;
  // For sorting/finding top MCAP
  mcapValueForSort?: number;
  createdAtTsForSort?: number;
};

interface DevTokenTableProps {
  deployerAddress: string;
}

const DeployedTokenTable: React.FC<DevTokenTableProps> = ({
  deployerAddress,
}) => {
  const [tableData, setTableData] = useState<DevTokenRow[]>([]);
  const [headerStats, setHeaderStats] = useState({
    totalPairs: 0,
    migratedCount: 0,
    nonMigratedCount: 0,
    topMcapToken: 'N/A',
    topMcapValue: 'N/A',
    lastLaunchedAgo: 'N/A',
  });

  const {
    data: deployerTokensData,
    loading: deployerTokensLoading,
    error: deployerTokensError,
  } = useQuery<DeployerTokensQueryData, DeployerTokensQueryVars>(
    GET_DEPLOYER_TOKENS_EXTENDED,
    {
      client: erc20Client,
      variables: { deployerAddress, first: 50 },
      skip: !deployerAddress,
    },
  );

  const { data: ethPriceV3Data } = useQuery<EthPriceBundleV3Data>(
    GET_ETH_PRICE_BUNDLE_V3,
    { client: newClientV3 },
  );
  const { data: ethPriceV2Data } = useQuery<EthPriceBundleV2Data>(
    GET_ETH_PRICE_BUNDLE_V2,
    { client: newClientV2 },
  );

  const [getV3Details, { loading: v3DetailLoading }] = useLazyQuery<
    TokenMarketV3QueryData,
    TokenMarketQueryVars
  >(GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV, { client: newClientV3 });
  const [getV2Details, { loading: v2DetailLoading }] = useLazyQuery<
    TokenMarketV2QueryData,
    TokenMarketQueryVars
  >(GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV, { client: newClientV2 });

  useEffect(() => {
    if (
      deployerTokensData?.erc20Contracts &&
      (ethPriceV3Data || ethPriceV2Data)
    ) {
      const ethPriceUSDV3 = parseFloat(
        ethPriceV3Data?.bundles?.[0]?.ethPriceUSD || '0',
      );
      const ethPriceUSDV2 = parseFloat(
        ethPriceV2Data?.bundles?.[0]?.ethPrice || '0',
      );

      const processTokens = async () => {
        const rows: DevTokenRow[] = [];
        let latestTimestamp = 0;
        let topMcap = -1;
        let topTokenSymbol = 'N/A';

        for (const token of deployerTokensData.erc20Contracts) {
          const decimals = parseInt(token.decimals || '18');
          const totalSupplyNum = formatBigIntToDecimal(
            //@ts-expect-error : ignore this
            token.totalSupply.value,
            decimals,
          ); // Get full precision for MC calc

          let mc = 0;
          let liq = 0;
          let vol1h = 0;
          let derivedETHStr: string | undefined;

          // Try V3 details first
          try {
            const { data: v3Data } = await getV3Details({
              variables: { tokenId: token.id },
            });
            if (v3Data?.token) {
              derivedETHStr = v3Data.token.derivedETH;
              if (v3Data.token.totalValueLockedUSD)
                liq = parseFloat(v3Data.token.totalValueLockedUSD);
              if (v3Data.token.tokenHourData?.[0]?.volumeUSD)
                vol1h = parseFloat(v3Data.token.tokenHourData[0].volumeUSD);
            }
          } catch (e) {
            /* console.warn(`Error fetching V3 details for ${token.symbol}: ${e}`) */
          }

          // If no V3 derivedETH, try V2 (or if other V3 data is missing and V2 might be better)
          if (!derivedETHStr) {
            try {
              const { data: v2Data } = await getV2Details({
                variables: { tokenId: token.id },
              });
              if (v2Data?.token) {
                derivedETHStr = v2Data.token.derivedETH;
                // For V2 liq, totalLiquidity is in native units
                if (
                  v2Data.token.totalLiquidity &&
                  derivedETHStr &&
                  ethPriceUSDV2 > 0
                ) {
                  const nativeLiq = formatBigIntToDecimal(
                    v2Data.token.totalLiquidity,
                    decimals,
                    18,
                  );
                  liq = nativeLiq * parseFloat(derivedETHStr) * ethPriceUSDV2;
                }
                if (!vol1h && v2Data.token.tokenHourData?.[0]?.volumeUSD) {
                  // Only use V2 vol if V3 vol wasn't found
                  vol1h = parseFloat(v2Data.token.tokenHourData[0].volumeUSD);
                }
              }
            } catch (e) {
              /* console.warn(`Error fetching V2 details for ${token.symbol}: ${e}`) */
            }
          }

          const ethPriceToUse =
            derivedETHStr && ethPriceUSDV3 > 0
              ? ethPriceUSDV3
              : derivedETHStr && ethPriceUSDV2 > 0
              ? ethPriceUSDV2
              : 0;

          if (derivedETHStr && ethPriceToUse > 0 && totalSupplyNum > 0) {
            mc = totalSupplyNum * parseFloat(derivedETHStr) * ethPriceToUse;
          }

          if (mc > topMcap) {
            topMcap = mc;
            topTokenSymbol = token.symbol || token.name || 'Unknown';
          }
          const currentTokenTimestamp = parseInt(token.tokenCreatedAt || '0');
          if (currentTokenTimestamp > latestTimestamp) {
            latestTimestamp = currentTokenTimestamp;
          }

          rows.push({
            id: token.id,
            iconUrl: '/assets/icons/tokens/pcat.svg', // Placeholder
            token: token.symbol || token.name || 'Unknown',
            age: formatAge(token.tokenCreatedAt),
            migrated: false,
            mc: formatCurrencyDisplay(mc),
            liq: formatCurrencyDisplay(liq),
            holders: token.holderCount ? parseInt(token.holderCount) : 'N/A',
            vol1h: formatCurrencyDisplay(vol1h),
            mcapValueForSort: mc,
            createdAtTsForSort: currentTokenTimestamp,
          });
        }

        // Sort by Market Cap descending after all data is fetched and processed
        rows.sort(
          (a, b) => (b.mcapValueForSort || 0) - (a.mcapValueForSort || 0),
        );
        setTableData(rows);

        setHeaderStats({
          totalPairs: rows.length,
          migratedCount: 0,
          nonMigratedCount: rows.length,
          topMcapToken: topTokenSymbol,
          topMcapValue: formatCurrencyDisplay(
            topMcap > -1 ? topMcap : undefined,
          ),
          lastLaunchedAgo:
            latestTimestamp > 0 ? formatAge(latestTimestamp.toString()) : 'N/A',
        });
      };

      processTokens();
    }
  }, [
    deployerTokensData,
    ethPriceV3Data,
    ethPriceV2Data,
    getV3Details,
    getV2Details,
  ]);

  const columns: TableColumn[] = [
    {
      key: 'token',
      header: 'TOKEN',
      width: '1.5fr',
      align: 'partiallyLeft',
      render: (_: any, row: DevTokenRow) => (
        <div className="flex items-center justify-start gap-2">
          <img
            src={row.iconUrl}
            alt={row.token}
            className="w-6 h-6 rounded-full"
          />
          <span className="text-xs font-medium">{row.token}</span>
        </div>
      ),
    },
    {
      key: 'age',
      header: 'AGE',
      sortable: true,
      align: 'left',
      width: '0.8fr',
      render: (val: string) => (
        <span className="text-xs font-medium text-[#00FF00]">{val}</span>
      ),
    },
    // {
    //   key: 'migrated',
    //   header: 'MIGRATED',
    //   width: '0.8fr',
    //   align: 'center',
    //   render: (val: boolean) => (
    //     <div className="flex items-center justify-center">
    //       {val ? (
    //         <Check
    //           className="bg-[#00FF00] p-0.5 rounded-full text-black"
    //           size={14}
    //           strokeWidth={7}
    //         />
    //       ) : (
    //         <X
    //           className="bg-[#FF0000] p-0.5 rounded-full text-black"
    //           size={14}
    //           strokeWidth={7}
    //         />
    //       )}
    //     </div>
    //   ),
    // },
    {
      key: 'mc',
      header: 'MC',
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'liq',
      header: 'LIQ',
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    }, // Removed static red color
    {
      key: 'holders',
      header: 'HOLDERS',
      width: '0.8fr',
      align: 'center',
      render: (val: number | string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'vol1h',
      header: '1H VOL',
      width: '1fr',
      align: 'partiallyRight',
      render: (val: string) => (
        <span className="text-xs font-medium flex items-center justify-end">
          {val}
        </span>
      ),
    },
  ];

  const isLoading =
    deployerTokensLoading ||
    (tableData.length === 0 && (v3DetailLoading || v2DetailLoading));

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center text-xs text-muted px-6 py-2">
        <div>
          <span className="font-medium uppercase">Total tokens</span>{' '}
          <span className="font-semibold text-white">
            ({headerStats.totalPairs})
          </span>
        </div>{' '}
        {/* Changed "Total pairs" to "Total tokens" */}
        <p className="text-muted mx-3">|</p>
        {/* <div>
          <span className="font-medium uppercase">Migrated</span>{' '}
          <span className="font-semibold text-[#00FF00]">
            {headerStats.migratedCount}
          </span>
        </div>
        <p className="text-muted mx-3">|</p>
        <div>
          <span className="font-medium uppercase">Non migrated</span>{' '}
          <span className="font-semibold text-[#FF0000]">
            {headerStats.nonMigratedCount}
          </span>
        </div> */}
        {/* <p className="text-muted mx-3">|</p> */}
        <div>
          <span className="font-medium uppercase">Top mcap</span>{' '}
          <span className="font-semibold text-white">
            {headerStats.topMcapToken}
          </span>{' '}
          {/* <span className="font-semibold text-white">
            ({headerStats.topMcapValue})
          </span> */}
        </div>
        <p className="text-muted mx-3">|</p>
        <div>
          <span className="font-medium uppercase">Last token launched</span>{' '}
          <span className="font-semibold text-[#00FF00]">
            {headerStats.lastLaunchedAgo} AGO
          </span>
        </div>
      </div>

      <Table
        columns={columns}
        data={tableData}
        headerClassName="bg-black bg-opacity-20"
        emptyState={<TableEmptyState message="No deployed tokens available." />}
        loading={isLoading}
        skeletonVariant="default"
      />
    </div>
  );
};

export default DeployedTokenTable;
