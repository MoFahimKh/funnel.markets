'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { Star } from 'lucide-react';
import { useQuery } from '@apollo/client';
import {
  GET_RECENT_PNL_V2,
  GET_RECENT_PNL_V3,
} from '@/app/graphql/profilePageQueries';
import {
  newClientV2,
  kittenSwapV3ClientNew,
  hyperSwapV3ClientNew,
  funnelClient,
} from '@/lib/apolloClient';
import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { getUserKey, useWhitelistStore } from '@/app/stores/whitelistStore';
import { Tooltip } from '@/components/common/tooltip';
import { useRouter } from 'next/navigation';
import { formatTokenValue } from '@/utils/formatNumbers';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { PnlRow, PnlTableProps } from '@/types/portfolio';
import { formatPercentage, formatDuration } from '@/helper/tokenHelper';
import { createPnlSorter } from '@/utils/helperFunctions';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { usePrivy } from '@privy-io/react-auth';

import { Address, parseAbi, formatUnits } from 'viem';
import { getRegionalClient } from '../profileSummary.component';

const ERC20_BALANCE_ABI = parseAbi([
  'function balanceOf(address) view returns (uint256)',
]);
const ERC20_DECIMALS_ABI = parseAbi([
  'function decimals() view returns (uint8)',
]);

async function fetchErc20BalancesForHolder(
  holder: Address,
  tokenAddresses: Address[],
): Promise<Record<string, string>> {
  if (!holder || tokenAddresses.length === 0) return {};

  const client = getRegionalClient();

  const contracts = tokenAddresses.map((token) => ({
    address: token,
    abi: ERC20_BALANCE_ABI,
    functionName: 'balanceOf' as const,
    args: [holder],
  }));

  const results = await client.multicall({ contracts, allowFailure: true });
  const out: Record<string, string> = {};
  results.forEach((res, i) => {
    const addr = tokenAddresses[i];
    out[addr] =
      res.status === 'success' ? (res.result as bigint).toString() : '0';
  });
  return out;
}

async function fetchErc20DecimalsForTokens(
  tokenAddresses: Address[],
): Promise<Record<string, number>> {
  if (tokenAddresses.length === 0) return {};

  const client = getRegionalClient();

  const contracts = tokenAddresses.map((token) => ({
    address: token,
    abi: ERC20_DECIMALS_ABI,
    functionName: 'decimals' as const,
    args: [],
  }));

  const results = await client.multicall({ contracts, allowFailure: true });
  const out: Record<string, number> = {};
  results.forEach((res, i) => {
    const addr = tokenAddresses[i];
    out[addr] = res.status === 'success' ? Number(res.result as number) : 18; // sensible fallback
  });
  return out;
}

export const EMPTY_ARRAY: string[] = [];

const PnlTable = ({ user, hideSmallBalances }: PnlTableProps) => {
  const router = useRouter();
  const { ready, authenticated, login } = usePrivy();
  const userKey = getUserKey(user);
  const walletAddress = user?.wallet?.address;

  const addToWhitelist = useWhitelistStore((state) => state.addToWhitelist);
  const removeFromWhitelist = useWhitelistStore(
    (state) => state.removeFromWhitelist,
  );
  const userWhitelist = useWhitelistStore((state) =>
    userKey ? state.whitelists[userKey] ?? EMPTY_ARRAY : EMPTY_ARRAY,
  );

  const { loading: uniswapV3Loading, data: uniswapV3PnlData } = useQuery(
    GET_RECENT_PNL_V3,
    {
      client: hyperSwapV3ClientNew,
      variables: { traderAddress: walletAddress },
      skip: !walletAddress,
      fetchPolicy: 'network-only',
    },
  );

  const { loading: kittenLoading, data: kittenPnlData } = useQuery(
    GET_RECENT_PNL_V3,
    {
      client: kittenSwapV3ClientNew,
      variables: { traderAddress: walletAddress },
      skip: !walletAddress,
      fetchPolicy: 'network-only',
    },
  );

  const { loading: funLoading, data: funPnlData } = useQuery(
    GET_RECENT_PNL_V3,
    {
      client: funnelClient,
      variables: { traderAddress: walletAddress },
      skip: !walletAddress,
      fetchPolicy: 'network-only',
    },
  );

  const { loading: uniswapV2Loading, data: uniswapV2PnlData } = useQuery(
    GET_RECENT_PNL_V2,
    {
      client: newClientV2,
      variables: { trader: walletAddress },
      skip: !walletAddress,
      fetchPolicy: 'network-only',
    },
  );

  const combinedData = useMemo(() => {
    const uniswapV3Activities = uniswapV3PnlData?.tokenTraderActivities ?? [];
    const kittenActivities = kittenPnlData?.tokenTraderActivities ?? [];
    const funActivities = funPnlData?.tokenTraderActivities ?? [];
    const uniswapV2Activities =
      uniswapV2PnlData?.traderTokenStats_collection ?? [];

    if (
      uniswapV3Activities.length === 0 &&
      kittenActivities.length === 0 &&
      funActivities.length === 0 &&
      uniswapV2Activities.length === 0
    ) {
      return null;
    }

    const normalizedV2Activities = uniswapV2Activities.map((activity: any) => ({
      ...activity,
      holdingDurationSeconds: Number(activity.holdingDuration || '0'),
      lastTxTimestamp: activity.lastTxTimestamp,
    }));

    const aggregatedActivities = new Map<string, any>();
    const safeNumber = (value: string | undefined | null): number =>
      Number(value || '0');

    const processActivities = (activities: any[]) => {
      activities.forEach((activity) => {
        const tokenId = activity.token.id;
        if (!aggregatedActivities.has(tokenId)) {
          aggregatedActivities.set(tokenId, { ...activity });
        } else {
          const existing = aggregatedActivities.get(tokenId);
          existing.boughtUSD = (
            safeNumber(existing.boughtUSD) + safeNumber(activity.boughtUSD)
          ).toString();
          existing.soldUSD = (
            safeNumber(existing.soldUSD) + safeNumber(activity.soldUSD)
          ).toString();
          existing.boughtTokenAmount = (
            safeNumber(existing.boughtTokenAmount) +
            safeNumber(activity.boughtTokenAmount)
          ).toString();
          existing.soldTokenAmount = (
            safeNumber(existing.soldTokenAmount) +
            safeNumber(activity.soldTokenAmount)
          ).toString();
          existing.holdingDurationSeconds =
            (existing.holdingDurationSeconds || 0) +
            (activity.holdingDurationSeconds || 0);
          if (
            safeNumber(activity.firstTxTimestamp) <
            safeNumber(existing.firstTxTimestamp)
          ) {
            existing.firstTxTimestamp = activity.firstTxTimestamp;
          }
          if (
            safeNumber(activity.lastTxTimestamp) >
            safeNumber(existing.lastTxTimestamp)
          ) {
            existing.lastTxTimestamp = activity.lastTxTimestamp;
          }
        }
      });
    };

    processActivities(uniswapV3Activities);
    processActivities(kittenActivities);
    processActivities(normalizedV2Activities);
    processActivities(funActivities);

    const finalActivities = Array.from(aggregatedActivities.values());

    finalActivities.sort(
      (a, b) => Number(b.lastTxTimestamp) - Number(a.lastTxTimestamp),
    );

    return {
      tokenTraderActivities: finalActivities,
      bundles:
        uniswapV3PnlData?.bundles ||
        kittenPnlData?.bundles ||
        funPnlData?.bundles ||
        uniswapV2PnlData?.bundles,
    };
  }, [uniswapV3PnlData, kittenPnlData, uniswapV2PnlData, funPnlData]);

  // === NEW: on-chain balances & decimals state ===
  const [balancesMap, setBalancesMap] = useState<Record<string, string>>({});
  const [decimalsMap, setDecimalsMap] = useState<Record<string, number>>({});
  const [balancesLoading, setBalancesLoading] = useState(false);

  // === NEW: fetch multicall balances + decimals whenever activities / wallet change ===
  useEffect(() => {
    const run = async () => {
      if (!walletAddress || !combinedData?.tokenTraderActivities?.length) {
        setBalancesMap({});
        return;
      }

      const activities: any[] = combinedData.tokenTraderActivities;
      const tokenAddresses = Array.from(
        new Set(activities.map((a) => a?.token?.id).filter(Boolean)),
      ) as Address[];

      // Prefer decimals from activity token data if present; fetch the rest
      const initialDecimals: Record<string, number> = {};
      tokenAddresses.forEach((addr) => {
        const activity = activities.find((a) => a?.token?.id === addr);
        const d = activity?.token?.decimals;
        if (d !== undefined && d !== null) {
          initialDecimals[addr] = Number(d);
        }
      });
      const decimalsToFetch = tokenAddresses.filter(
        (addr) => initialDecimals[addr] === undefined,
      );

      setBalancesLoading(true);
      try {
        const [onchainBalances, fetchedDecimals] = await Promise.all([
          fetchErc20BalancesForHolder(walletAddress as Address, tokenAddresses),
          decimalsToFetch.length
            ? fetchErc20DecimalsForTokens(decimalsToFetch)
            : Promise.resolve({} as Record<string, number>),
        ]);

        setBalancesMap(onchainBalances);
        setDecimalsMap({ ...initialDecimals, ...fetchedDecimals });
      } catch (e) {
        console.error('Error fetching balances/decimals via multicall:', e);
      } finally {
        setBalancesLoading(false);
      }
    };

    run();
  }, [walletAddress, combinedData]);

  // === Build table rows; Remaining = on-chain balance ===
  const tableData: any[] = useMemo(() => {
    const activities = combinedData?.tokenTraderActivities;
    const bundle = combinedData?.bundles?.[0];

    const ethPriceUSD = parseFloat(
      bundle?.ethPriceUSD || bundle?.ethPrice || '0',
    );

    if (!activities || ethPriceUSD === 0) return [];

    const rows = activities.map((activity: any) => {
      const tokenAddr = activity.token.id as string;

      const boughtUsdNum = parseFloat(activity.boughtUSD);
      const soldUsdNum = parseFloat(activity.soldUSD);

      const rawBalanceStr = balancesMap[tokenAddr] ?? '0';
      const decimals =
        decimalsMap[tokenAddr] ?? Number(activity.token.decimals ?? 18);

      let tokenBalance = 0;
      try {
        tokenBalance = Number(formatUnits(BigInt(rawBalanceStr), decimals));
      } catch {
        tokenBalance = 0;
      }

      const derivedEth = parseFloat(activity.token.derivedETH ?? '0');
      const currentTokenPrice = derivedEth * ethPriceUSD;

      const remainingUSD = tokenBalance * currentTokenPrice;

      const totalPNL_USD = soldUsdNum + remainingUSD - boughtUsdNum;
      const totalPNL_Pct =
        boughtUsdNum > 0 ? (totalPNL_USD / boughtUsdNum) * 100 : 0;

      return {
        id: tokenAddr,
        tokenName: activity.token.name,
        imgURL: null,
        tokenSymbol: activity.token.symbol,
        tokenAddress: tokenAddr,
        lastActive: format(
          new Date(parseInt(activity.lastTxTimestamp, 10) * 1000),
          'dd/MM/yyyy',
        ),
        realizedProfit: {
          value: formatTokenValue(totalPNL_USD, '0.00'),
          rawValue: totalPNL_USD,
          pct: formatPercentage(totalPNL_Pct),
          isPositive: totalPNL_USD >= 0,
        },
        balance: 'N/A',
        firstTxTimestamp: formatDistanceToNowStrict(
          parseInt(activity.firstTxTimestamp) * 1000,
          { addSuffix: true },
        ),
        holdingDuration:
          activity.holdingDurationSeconds === 0
            ? '-'
            : formatDuration(activity.holdingDurationSeconds),
        bought: {
          usdtAmount: formatTokenValue(boughtUsdNum),
          valueToken: formatTokenValue(parseFloat(activity.boughtTokenAmount)),
          rawValue: boughtUsdNum,
        },
        sold: {
          usdtAmount: formatTokenValue(soldUsdNum),
          valueToken: formatTokenValue(parseFloat(activity.soldTokenAmount)),
          rawValue: soldUsdNum,
        },
        remaining: {
          usdtAmount: formatTokenValue(remainingUSD),
          valueToken: formatTokenValue(tokenBalance),
          rawValue: remainingUSD, // <-- numeric sort key
          rawToken: rawBalanceStr,
          decimals,
        },
      };
    });

    const filtered = hideSmallBalances
      ? rows.filter((r) =>
          (Number(r?.remaining?.usdtAmount) ?? 0) === 0 ? false : true,
        )
      : rows;

    filtered.sort(
      (a, b) => (b?.remaining?.rawValue ?? 0) - (a?.remaining?.rawValue ?? 0),
    );

    return filtered;
  }, [combinedData, balancesMap, decimalsMap, hideSmallBalances]);

  const columns: TableColumn<PnlRow>[] = useMemo(
    () => [
      {
        key: 'tokenName',
        header: 'Token',
        width: '1.5fr',
        align: 'mildlyLeft',
        render: (_: any, row: PnlRow) => {
          const whitelisted = userWhitelist.includes(row.id);
          return (
            <div className="flex items-center pl-4 gap-2">
              <Tooltip
                key={`tooltip-${row.id}`}
                placement="topLeft"
                text={
                  whitelisted ? 'Remove from whitelist' : 'Add to whitelist'
                }
              >
                <Star
                  size={18}
                  className={whitelisted ? '' : 'text-muted'}
                  fill={whitelisted ? '#FFD700' : 'none'}
                  strokeWidth={whitelisted ? 0 : 2}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!userKey) return;
                    if (whitelisted) {
                      removeFromWhitelist(userKey, row.id);
                    } else {
                      addToWhitelist(userKey, row.id);
                    }
                  }}
                />
              </Tooltip>
              <div>
                <TokenIcon
                  src={row.imgURL}
                  symbol={row.tokenSymbol}
                  size={10}
                />
              </div>
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  {row.tokenName}
                  <CopyWithFeedback
                    textToCopy={row.tokenAddress}
                    showMessage={false}
                    className="cursor-pointer relative top-0.5"
                  />
                </div>
                <div className="text-xs text-muted font-bold mt-1 tracking-wider">
                  {row.lastActive}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        key: 'bought.rawValue',
        header: 'Bought',
        sortable: true,
        width: '1fr',
        align: 'center',
        render: (_: any, row: PnlRow) => (
          <div className="flex flex-col items-center gap-1">
            <span className="font-medium text-sm">
              $ {row.bought.usdtAmount}
            </span>
            <span className="text-xs font-medium text-muted">
              {row.bought.valueToken} {row.tokenSymbol}
            </span>
          </div>
        ),
        sorter: createPnlSorter('bought.rawValue'),
      },
      {
        key: 'sold.rawValue',
        header: 'Sold',
        sortable: true,
        width: '1fr',
        align: 'center',
        render: (_: any, row: PnlRow) => (
          <div className="flex flex-col items-center gap-1">
            <span className="font-medium text-sm">$ {row.sold.usdtAmount}</span>
            <span className="text-xs font-medium text-muted">
              {row.sold.valueToken} {row.tokenSymbol}
            </span>
          </div>
        ),
        sorter: createPnlSorter('sold.rawValue'),
      },
      {
        key: 'remaining.rawValue',
        header: 'Remaining Tokens',
        sortable: true,
        width: '1fr',
        align: 'center',
        render: (_: any, row: any) => (
          <div className="flex flex-col items-center gap-1">
            <span className="font-medium text-white text-sm">
              $ {row.remaining.usdtAmount}
            </span>
            <span className="text-xs font-medium text-muted">
              {row.remaining.valueToken} {row.tokenSymbol}
            </span>
          </div>
        ),
        sorter: createPnlSorter('remaining.rawValue'),
      },
      {
        key: 'realizedProfit.rawValue',
        header: 'Total PNL',
        width: '1fr',
        sortable: true,
        align: 'center',
        render: (_: any, row: PnlRow) => {
          const textColor = row.realizedProfit.isPositive
            ? 'text-[#00FF00]'
            : 'text-[#FF0000]';
          return (
            <div className="flex flex-col items-center gap-1">
              <span className={`font-medium text-sm ${textColor}`}>
                $ {row.realizedProfit.value}
              </span>
              <span className={`text-xs ${textColor}`}>
                {row.realizedProfit.pct}
              </span>
            </div>
          );
        },
        sorter: createPnlSorter('realizedProfit.rawValue'),
      },
    ],
    [userWhitelist, userKey, addToWhitelist, removeFromWhitelist],
  );

  if (!authenticated && ready) {
    return (
      <div className="flex flex-col items-center justify-center h-[15rem] gap-3">
        <span className="text-muted text-sm font-medium uppercase">
          Please connect your wallet to view positions.
        </span>
        <button
          onClick={() => login()}
          className="border border-default px-3 py-1.5 rounded-default font-medium text-sm bg-black outline-none uppercase hover:opacity-80 transition-opacity duration-100"
        >
          Connect Wallet
        </button>
      </div>
    );
  }

  return (
    <Table
      columns={columns}
      data={tableData}
      emptyState={<TableEmptyState message="No recent PNL data available." />}
      headerClassName="bg-black bg-opacity-20"
      maxHeight="max-h-[21rem]"
      onRowClick={(row) => router.push(`/hype/token/${row.id}`)}
      loading={
        uniswapV3Loading ||
        kittenLoading ||
        uniswapV2Loading ||
        balancesLoading ||
        !ready
      }
      skeletonVariant="default"
    />
  );
};

export default PnlTable;
