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
import { erc20Client, newClientV3, newClientV2, envioClient } from '@/lib/apolloClient';
import { formatDistanceToNowStrict } from 'date-fns';
import { parseCurrency, parseHolders, sortWithNA } from '@/config/tableUtils';

const formatBigIntToDecimal = (
  valueStr: string | undefined,
  decimals: number | undefined,
): number => {
  if (!valueStr || decimals === undefined) return 0;
  try {
    if (valueStr.includes('.')) {
      const num = parseFloat(valueStr);
      return isNaN(num) ? 0 : num;
    }
    const val = BigInt(valueStr);
    const divisor = BigInt(10) ** BigInt(decimals);
    const scaleFactor = BigInt(10) ** BigInt(18);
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
    .replace('months', 'Mo')
    .replace('month', 'Mo')
    .replace('years', 'Y')
    .replace('year', 'Y')
    .replace(/\s/g, '');
};

interface DeployerToken {
  id: string;
  name?: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: { value: string };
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
  volumeUSD?: string;
  totalSupply?: string;
}
interface TokenMarketDetailsV2 {
  id: string;
  derivedETH?: string;
  totalLiquidity?: string;
  tradeVolumeUSD?: string;
  totalSupply?: string;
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
  bundles: Array<{ ethPriceUSD?: string; ethPrice?: string }>;
}
interface EthPriceBundleV2Data {
  bundles: Array<{ ethPrice?: string; ethPriceUSD?: string }>;
}

type DevTokenRow = {
  id: string;
  iconUrl: string;
  token: string;
  age: string;
  migrated: boolean;
  mc: string;
  liq: string;
  holders: number | string;
  vol: string;
  mcapValueForSort?: number;
  createdAtTsForSort?: number;
};

interface DevTokenTableProps {
  deployerAddress: string;
}

export const DevTokenTable: React.FC<DevTokenTableProps> = ({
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
      variables: { deployerAddress: deployerAddress?.toLowerCase(), first: 50 },
      skip: !deployerAddress,
    },
  );

  const { data: ethPriceV3Data } = useQuery<EthPriceBundleV3Data>(
    GET_ETH_PRICE_BUNDLE_V3,
    { client: envioClient },
  );
  const { data: ethPriceV2Data } = useQuery<EthPriceBundleV2Data>(
    GET_ETH_PRICE_BUNDLE_V2,
    { client: envioClient },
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
        ethPriceV3Data?.bundles?.[0]?.ethPriceUSD ||
          ethPriceV3Data?.bundles?.[0]?.ethPrice ||
          '0',
      );
      const ethPriceUSDV2 = parseFloat(
        ethPriceV2Data?.bundles?.[0]?.ethPrice ||
          ethPriceV2Data?.bundles?.[0]?.ethPriceUSD ||
          '0',
      );

      const processTokens = async () => {
        const rows: DevTokenRow[] = [];
        let latestTimestamp = 0;
        let topMcap = -1;
        let topTokenSymbol = 'N/A';

        for (const token of deployerTokensData.erc20Contracts) {
          const decimals = parseInt(token.decimals || '18');
          const totalSupplyNum = token.totalSupply?.value;

          let mc = 0;
          let liq = 0;
          let vol = 0;
          let derivedETHStr: string | undefined;
          let v3Data, v2Data;

          try {
            const { data } = await getV3Details({
              variables: { tokenId: token.id },
            });
            v3Data = data;
            if (v3Data?.token) {
              derivedETHStr = v3Data.token.derivedETH;
              if (v3Data.token.totalValueLockedUSD)
                liq = parseFloat(v3Data.token.totalValueLockedUSD);
              if (v3Data.token.volumeUSD)
                vol = parseFloat(v3Data.token.volumeUSD);
            }
          } catch (e) {
            /* V3 fetch failed, continue to V2 */
          }

          if (!derivedETHStr) {
            try {
              const { data } = await getV2Details({
                variables: { tokenId: token.id },
              });
              v2Data = data;
              if (v2Data?.token) {
                derivedETHStr = v2Data.token.derivedETH;
                if (
                  v2Data.token.totalLiquidity &&
                  derivedETHStr &&
                  ethPriceUSDV2 > 0
                ) {
                  const nativeLiq = formatBigIntToDecimal(
                    v2Data.token.totalLiquidity,
                    decimals,
                  );
                  liq = nativeLiq * parseFloat(derivedETHStr) * ethPriceUSDV2;
                }
                if (vol === 0 && v2Data.token.tradeVolumeUSD) {
                  vol = parseFloat(v2Data.token.tradeVolumeUSD);
                }
              }
            } catch (e) {
              /* V2 fetch failed */
            }
          }

          const ethPriceToUse =
            ethPriceUSDV3 > 0 ? ethPriceUSDV3 : ethPriceUSDV2;

          //@ts-expect-error : ts no check

          if (derivedETHStr && ethPriceToUse > 0 && totalSupplyNum > 0) {
            //@ts-expect-error : ts no check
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
            iconUrl: '/assets/icons/tokens/pcat.svg',
            token: token.symbol || token.name || 'Unknown',
            age: formatAge(token.tokenCreatedAt),
            migrated: false,
            mc: formatCurrencyDisplay(mc),
            liq: formatCurrencyDisplay(liq),
            holders: token.holderCount ? parseInt(token.holderCount) : 'N/A',
            vol: formatCurrencyDisplay(vol),
            mcapValueForSort: mc,
            createdAtTsForSort: currentTokenTimestamp,
          });
        }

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
            src={'/assets/icons/tokens/unknown.svg'}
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
      sorter: (a, b) =>
        (a.createdAtTsForSort ?? 0) - (b.createdAtTsForSort ?? 0),
    },
    {
      key: 'mc',
      header: 'MC',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.mc, b.mc, 'asc', parseCurrency),
    },
    {
      key: 'liq',
      header: 'LIQ',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.liq, b.liq, 'asc', parseCurrency),
    },
    {
      key: 'holders',
      header: 'HOLDERS',
      sortable: true,
      width: '0.8fr',
      align: 'center',
      render: (val: number | string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.holders, b.holders, 'asc', parseHolders),
    },
    {
      key: 'vol',
      header: 'TOTAL VOL',
      sortable: true,
      width: '1fr',
      align: 'partiallyRight',
      render: (val: string) => (
        <span className="text-xs font-medium flex items-center justify-end">
          {val}
        </span>
      ),
      sorter: (a, b) => sortWithNA(a.vol, b.vol, 'asc', parseCurrency),
    },
  ];

  const isLoading =
    deployerTokensLoading ||
    (tableData.length === 0 && (v3DetailLoading || v2DetailLoading));

  if (deployerTokensError)
    return (
      <div className="text-center py-4 text-red-500">
        Error loading tokens: {deployerTokensError.message}
      </div>
    );

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-wrap items-center md:text-xs text-[11px] text-muted md:px-6 px-2 py-2">
        <div className="flex items-center gap-1 md:flex-row flex-col">
          <span className="font-medium uppercase">Total tokens</span>{' '}
          <span className="font-semibold text-white">
            ({headerStats.totalPairs})
          </span>
        </div>
        <p className="text-muted mx-3">|</p>
        <div className="flex items-center gap-1 md:flex-row flex-col">
          <span className="font-medium uppercase">Top mcap</span>{' '}
          <span className="font-semibold text-white">
            {headerStats.topMcapToken}
          </span>
        </div>
        <p className="text-muted mx-3">|</p>
        <div className="flex items-center gap-1 md:flex-row flex-col">
          <span className="font-medium uppercase">Last token launched</span>{' '}
          <span className="font-semibold text-[#00FF00]">
            {headerStats.lastLaunchedAgo} AGO
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Table
          columns={columns}
          data={tableData}
          headerClassName="bg-black bg-opacity-20"
          className="w-full h-full"
          maxHeight="h-full"
          loading={isLoading}
        />
      </div>
    </div>
  );
};
