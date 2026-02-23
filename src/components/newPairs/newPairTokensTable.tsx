import { Star } from 'lucide-react';
import { Table, TableColumn } from '../common/table.component';
import { useRouter } from 'next/navigation';
import {
  NewPairRow,
  NewPairTokensTableProps,
  TokenRow,
} from '@/types/newPairTokens';
import { useEffect, useState } from 'react';
import {
  erc20Client,
  uniswapV2Client,
  uniswapV3Client,
} from '@/lib/apolloClient';
import { GET_TOKEN_HOLDER_COUNT_FOR_CARD } from '@/app/graphql/queries';
import { useLazyQuery, useQuery } from '@apollo/client';
import { getUserKey, useWhitelistStore } from '@/app/stores/whitelistStore';
import { usePrivy } from '@privy-io/react-auth';
import {
  calculatePercentageChange,
  formatAddressShort,
  formatValueWithSuffix,
} from '@/helper/tokenHelper';
import { formatDistanceToNowStrict } from 'date-fns';
import {
  GET_NEW_PAIRS_V3,
  GET_POOL_FIVE_MINUTE_DATA_V3,
  GET_POOL_ONE_HOUR_DATA_V3,
  GET_POOL_ONE_MINUTE_DATA_V3,
} from '@/app/graphql/new-pairs';
import { TokenIcon } from '../common/tokenIcon.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { Tooltip } from '../common/tooltip';
import { parseCurrency, parseHolders, sortWithNA } from '@/config/tableUtils';
import { formatTokenValue } from '@/utils/formatNumbers';
import { TimeframeFilter } from '@/hooks/timeframeFilter';
import AuditCell from '../common/auditLogs.component';
import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { AUTO_SLIPPAGE } from '../common/presetSettingsModal.component';
import { useTokenSwap } from '@/hooks/useTokenSwap';

export const EMPTY_ARRAY: string[] = [];

type TimeframeOption = '1M' | '5M' | '1H';

export const NewPairTokensTable: React.FC<NewPairTokensTableProps> = ({
  dataSourceType,
  buyAmount,
  setBuyAmount,
}) => {
  const router = useRouter();
  const { user } = usePrivy();
  const { authenticated } = usePrivy();
  const userKey = getUserKey(user);

  const { handleSwap, swappingTokenId, isAnyTokenSwapping } = useTokenSwap();
  const [selectedTimeframe, setSelectedTimeframe] =
    useState<TimeframeOption>('1M');

  const addToWhitelist = useWhitelistStore((s) => s.addToWhitelist);
  const removeFromWhitelist = useWhitelistStore((s) => s.removeFromWhitelist);
  const userWhitelist = useWhitelistStore((s) =>
    userKey ? s.whitelists[userKey] ?? EMPTY_ARRAY : EMPTY_ARRAY,
  );

  const [tableData, setTableData] = useState<TokenRow[]>([]);
  const [isCalculating, setIsCalculating] = useState(true);
  const { buyPresets, selectedBuyPreset } = usePresetSettingsStore();
  const slippage = Number(
    buyPresets[selectedBuyPreset]?.slippage || AUTO_SLIPPAGE,
  );

  const client = dataSourceType === 'v3' ? uniswapV3Client : uniswapV2Client;

  const {
    data: newPairsData,
    loading: loadingNewPairs,
    error,
  } = useQuery(GET_NEW_PAIRS_V3, {
    client,
    fetchPolicy: 'cache-first',
  });

  const [getHolderCount, { loading }] = useLazyQuery(
    GET_TOKEN_HOLDER_COUNT_FOR_CARD,
    {
      client: erc20Client,
    },
  );

  const [getPoolOneHourData] = useLazyQuery(GET_POOL_ONE_HOUR_DATA_V3, {
    client: uniswapV3Client,
    fetchPolicy: 'cache-first',
  });

  const [getPoolOneMinData] = useLazyQuery(GET_POOL_ONE_MINUTE_DATA_V3, {
    client: uniswapV3Client,
    fetchPolicy: 'cache-first',
  });

  const [getPoolFiveMinData] = useLazyQuery(GET_POOL_FIVE_MINUTE_DATA_V3, {
    client: uniswapV3Client,
    fetchPolicy: 'cache-first',
  });

  useEffect(() => {
    if (!newPairsData?.pools || !newPairsData.bundles?.[0]) return;
    const ethPrice = parseFloat(
      (dataSourceType === 'v3'
        ? newPairsData.bundles[0].ethPriceUSD
        : newPairsData.bundles[0].ethPrice) || '0',
    );

    setIsCalculating(true);

    (async () => {
      const rows: any = await Promise.all(
        newPairsData.pools.map(async (pool: any) => {
          const { token0, token1 } = pool;

          let baseToken = token0,
            quoteToken = token1;

          if (token0.symbol === 'WHYPE' || token1.symbol === 'WHYPE') {
            if (token1.symbol === 'WHYPE')
              (baseToken = token0), (quoteToken = token1);
            else (baseToken = token1), (quoteToken = token0);
          } else {
            const tvl0 = parseFloat(token0.totalValueLockedUSD) || 0;
            const tvl1 = parseFloat(token1.totalValueLockedUSD) || 0;
            if (tvl1 > tvl0) (baseToken = token1), (quoteToken = token0);
          }

          const holderRes = await getHolderCount({
            variables: { tokenId: baseToken.id },
          });

          const holders = Number(
            holderRes.data?.erc20Contract?.holderCount || '0',
          );

          // Fetch time-based data
          const hourData = await getPoolOneHourData({
            variables: { id: pool.id },
          });
          const hourDataItem = hourData.data?.poolHourDatas?.[0] || null;

          const oneMinData = await getPoolOneMinData({
            variables: { id: pool.id },
          });
          const oneMinDataItem =
            oneMinData.data?.poolOneMinuteDatas?.[0] || null;

          const fiveMinData = await getPoolFiveMinData({
            variables: { id: pool.id },
          });
          const fiveMinDataItem =
            fiveMinData.data?.poolFiveMinuteDatas?.[0] || null;

          let currentPriceUSD = 0;
          if (baseToken?.derivedETH > 0 && ethPrice > 0)
            currentPriceUSD = parseFloat(baseToken.derivedETH) * ethPrice;
          else if (
            oneMinDataItem?.close &&
            parseFloat(oneMinDataItem.close) > 0
          )
            currentPriceUSD = parseFloat(oneMinDataItem.close);
          else if (
            fiveMinDataItem?.close &&
            parseFloat(fiveMinDataItem.close) > 0
          )
            currentPriceUSD = parseFloat(fiveMinDataItem.close);
          else if (hourDataItem?.close && parseFloat(hourDataItem.close) > 0)
            currentPriceUSD = parseFloat(hourDataItem.close);

          const poolLiquidityUSD =
            dataSourceType === 'v3'
              ? parseFloat(pool.totalValueLockedUSD || '0')
              : parseFloat(pool.reserveUSD || '0');

          const currentLiqToken0Raw =
            dataSourceType === 'v3'
              ? pool.totalValueLockedToken0 || '0'
              : pool.reserve0 || '0';

          const currentLiqToken1Raw =
            dataSourceType === 'v3'
              ? pool.totalValueLockedToken1 || '0'
              : pool.reserve1 || '0';

          const supply =
            Number(baseToken.totalSupply) / 10 ** baseToken.decimals;

          const priceUSD = currentPriceUSD;
          const mcap = supply * priceUSD;
          const age = formatDistanceToNowStrict(
            new Date(Number(pool.createdAtTimestamp) * 1000),
            { addSuffix: true },
          );

          const vol1h = parseFloat(hourDataItem?.volumeUSD || '0');
          const txIn = parseInt(hourDataItem?.buyCount || '0');
          const txOut = parseInt(hourDataItem?.sellCount || '0');
          const txCount = txIn + txOut;

          const pct1M = calculatePercentageChange(
            oneMinDataItem?.open,
            oneMinDataItem?.close,
          );
          const pct5M = calculatePercentageChange(
            fiveMinDataItem?.open,
            fiveMinDataItem?.close,
          );
          const pct1H = calculatePercentageChange(
            hourDataItem?.open,
            hourDataItem?.close,
          );

          return {
            id: pool.id,
            iconUrl: null,
            tokenName: baseToken.name,
            quoteTokenName: quoteToken.name,
            quoteTokenSymbol: quoteToken.symbol,
            tokenSymbol: baseToken.symbol,
            address: baseToken.id,
            age,
            poolLiquidityUSD: formatValueWithSuffix(poolLiquidityUSD, 1, true),
            currentLiqToken0Raw: currentLiqToken0Raw,
            currentLiqToken1Raw: currentLiqToken1Raw,
            mcap: formatValueWithSuffix(mcap, 1, true),
            holders,
            txCount,
            txIn,
            txOut,
            vol1h: formatValueWithSuffix(vol1h, 1, true),
            price: formatTokenValue(priceUSD, '0.00'),
            pct1M: pct1M,
            pct5M: pct5M,
            pct1H: pct1H,
          };
        }),
      );
      setIsCalculating(false);
      setTableData(rows);
    })();
  }, [
    newPairsData,
    dataSourceType,
    getHolderCount,
    getPoolOneHourData,
    getPoolOneMinData,
    getPoolFiveMinData,
  ]);

  const columns: TableColumn[] = [
    {
      key: 'tokenName',
      header: 'TOKEN',
      width: '2.3fr',
      align: 'partiallyLeft',
      render: (_: any, row: TokenRow) => {
        const whitelisted = userWhitelist.includes(row.id);
        return (
          <div className="flex items-center gap-2">
            <TokenIcon src={row.iconUrl} symbol={row.tokenSymbol} size={9} />
            <div className="flex flex-col justify-center items-start">
              <div className="flex items-center gap-1">
                <p className="font-medium text-white text-base mr-1">
                  {row.tokenSymbol}
                </p>
                {/* <img
                  src="/assets/icons/explorer.svg"
                  alt="explore"
                  className="w-2.5 h-2.5"
                />
                <img
                  src="/assets/icons/screener.svg"
                  alt="explore"
                  className="w-2.5 h-2.5"
                />
                <img
                  src="/assets/icons/x.svg"
                  alt="explore"
                  className="w-2.5 h-2.5"
                /> */}
              </div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-muted">
                  {formatAddressShort(row.address)}
                </p>
                <CopyWithFeedback
                  textToCopy={row.address}
                  showMessage={false}
                />
                <Tooltip
                  key={`tooltip-${row.id}`}
                  text={
                    !authenticated
                      ? 'Login to whitelist'
                      : whitelisted
                      ? 'Remove from whitelist'
                      : 'Add to whitelist'
                  }
                >
                  <Star
                    size={12}
                    className={
                      (authenticated
                        ? 'cursor-pointer '
                        : 'cursor-not-allowed ') +
                      (whitelisted ? '' : 'text-muted')
                    }
                    fill={whitelisted ? '#FFD700' : 'none'}
                    strokeWidth={whitelisted ? 0 : 2}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!authenticated || !userKey) return;
                      if (whitelisted) {
                        removeFromWhitelist(userKey, row.id);
                      } else {
                        addToWhitelist(userKey, row.id);
                      }
                    }}
                  />
                </Tooltip>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'age',
      header: 'AGE',
      sortable: true,
      width: '0.8fr',
      align: 'center',
      render: (val: string) => (
        <div className="flex items-center justify-center">
          <span className="text-sm font-medium text-[#00FF00]">{val}</span>
        </div>
      ),
      sorter: (a, b) => sortWithNA(a.age, b.age, 'asc', parseCurrency),
    },
    {
      key: 'liq',
      header: 'LIQ',
      sortable: true,
      width: '1.5fr',
      align: 'center',
      render: (_: any, row: TokenRow) => (
        <div className="flex items-center justify-center text-sm gap-0.5">
          <span className="font-medium">{row.quoteTokenSymbol}</span>/
          <span className="font-medium">{row.poolLiquidityUSD}</span>
        </div>
      ),
      sorter: (a, b) =>
        sortWithNA(
          a.poolLiquidityUSD,
          b.poolLiquidityUSD,
          'asc',
          parseCurrency,
        ),
    },
    {
      key: 'mcap',
      header: 'MCAP',
      width: '1fr',
      align: 'center',
      sortable: true,
      render: (val: string) => (
        <span className="text-sm font-medium">{val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.mcap, b.mcap, 'asc', parseCurrency),
    },
    {
      key: 'holders',
      header: 'HOLDERS',
      sortable: true,
      width: '0.8fr',
      align: 'center',
      render: (val: number) => (
        <span className="text-sm font-medium">{val.toLocaleString()}</span>
      ),
      sorter: (a, b) => sortWithNA(a.holders, b.holders, 'asc', parseHolders),
    },
    {
      key: 'txCount',
      header: 'TX(1H)',
      width: '0.8fr',
      align: 'center',
      render: (_: any, row: TokenRow) => (
        <div className="flex flex-col items-center text-sm">
          <span className="font-medium">{row.txCount}</span>
          <span className="text-[10px]">
            <span className="text-[#00FF00]">{row.txIn}</span>/
            <span className="text-[#FF0000]">{row.txOut}</span>
          </span>
        </div>
      ),
      sorter: (a, b) => sortWithNA(a.txCount, b.txCount, 'asc'),
    },
    {
      key: 'vol1h',
      header: 'VOL(1H)',
      width: '1fr',
      align: 'center',
      sortable: true,
      render: (val: string) => (
        <span className="text-sm font-medium text-[#FBFF00]">{val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.vol1h, b.vol1h, 'asc', parseCurrency),
    },
    {
      key: 'price',
      header: 'PRICE',
      width: '1.2fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-sm font-medium">{`$${val}`}</span>
      ),
      sorter: (a, b) => sortWithNA(a.price, b.price, 'asc', parseCurrency),
    },
    {
      key: 'audit',
      header: 'Audit Log',
      width: '1fr',
      align: 'center',
      render: (_: any, row: NewPairRow) => (
        <div className="w-full h-full flex items-center justify-center">
          <AuditCell tokenId={row.address} />
        </div>
      ),
    },
    {
      key: 'pctChange',
      width: '0.8fr',
      align: 'right',
      sortable: true,
      header: (
        <TimeframeFilter
          selectedTimeframe={selectedTimeframe}
          onTimeframeChange={setSelectedTimeframe}
        />
      ),
      render: (_: any, row: TokenRow) => {
        let value: number;
        switch (selectedTimeframe) {
          case '5M':
            value = Number(row.pct5M);
            break;
          case '1H':
            value = Number(row.pct1H);
            break;
          case '1M':
          default:
            value = Number(row.pct1M);
            break;
        }
        const colorClass = value >= 0 ? 'text-[#00FF00]' : 'text-[#FF0000]';
        return (
          <span className={`text-sm font-medium ${colorClass}`}>
            {`${value >= 0 ? '+' : ''}${formatTokenValue(value)}%`}
          </span>
        );
      },

      sorter: (a, b) => {
        let aVal: number, bVal: number;
        switch (selectedTimeframe) {
          case '5M':
            aVal = a.pct5M;
            bVal = b.pct5M;
            break;
          case '1H':
            aVal = a.pct1H;
            bVal = b.pct1H;
            break;
          default:
            aVal = a.pct1M;
            bVal = b.pct1M;
            break;
        }
        return sortWithNA(aVal, bVal, 'asc');
      },
    },
    {
      key: 'action',
      header: 'ACTION',
      width: '1.2fr',
      align: 'partiallyRight',
      render: (_: any, row: TokenRow) => {
        const isThisSwapping = swappingTokenId === row.id;
        return (
          <div className="flex items-center justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (buyAmount && parseFloat(buyAmount) > 0) {
                  //@ts-expect-error : ignore
                  handleSwap(row.address, row.id, buyAmount, slippage, row.id);
                } else {
                  router.push(`/hype/token/${row.address}`);
                }
              }}
              disabled={isAnyTokenSwapping}
              className={`inline-flex items-center justify-center gap-0.5 px-1.5 py-1 transition-all duration-200 rounded-default text-xs font-medium ${
                isThisSwapping
                  ? 'bg-[#009118] opacity-70 !cursor-not-allowed'
                  : 'bg-[#00C220] hover:opacity-80 hover:scale-105 active:scale-95'
              }`}
            >
              {isThisSwapping ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                  <p className="font-bold text-sm text-black">BUYING...</p>
                </div>
              ) : (
                <>
                  <img
                    src="/assets/images/funnelButtonVarient.svg"
                    alt="Funnel"
                    className="w-4.5 h-4.5 object-contain mr-0.5"
                  />
                  {buyAmount && parseFloat(buyAmount) > 0 && (
                    <p className="font-bold text-sm text-black">
                      {formatTokenValue(Number(buyAmount))}
                    </p>
                  )}
                  <p className="font-bold text-sm text-black">
                    {buyAmount && parseFloat(buyAmount) > 0 ? 'HYPE' : 'BUY'}
                  </p>
                </>
              )}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={tableData}
      className="w-full h-full"
      headerClassName="bg-black bg-opacity-20"
      maxHeight="h-full"
      loading={loadingNewPairs || isCalculating}
      skeletonVariant="default"
      onRowClick={(row) =>
        router.push(`/hype/token/${row.address}?poolId=${row.id}`)
      }
    />
  );
};
