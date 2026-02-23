'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';
import { format, formatDistanceToNowStrict } from 'date-fns';

import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { envoiClient } from '@/lib/apolloClient';

import { formatTokenValue } from '@/utils/formatNumbers';
import { formatDuration, formatPercentage } from '@/helper/tokenHelper';
import { PnlRow } from '@/types/portfolio';
import { GET_ENVIO_TRADER_POSITIONS } from '@/app/graphql/queries';
import { useRouter } from 'next/navigation';
import { createPnlSorter } from '@/utils/helperFunctions';

import { Address, parseAbi, formatUnits } from 'viem';
import { getRegionalClient } from '@/components/profile/profileSummary.component';

export const EMPTY_ARRAY: string[] = [];

const ERC20_BALANCE_ABI = parseAbi([
  'function balanceOf(address) view returns (uint256)',
]);
const ERC20_DECIMALS_ABI = parseAbi([
  'function decimals() view returns (uint8)',
]);

async function fetchBalancesForTokens(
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

  const res = await client.multicall({ contracts, allowFailure: true });

  const out: Record<string, string> = {};
  res.forEach((r, i) => {
    const addr = tokenAddresses[i]!;
    out[addr] = r.status === 'success' ? (r.result as bigint).toString() : '0';
  });
  return out;
}

async function fetchDecimalsForTokens(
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

  const res = await client.multicall({ contracts, allowFailure: true });

  const out: Record<string, number> = {};
  res.forEach((r, i) => {
    const addr = tokenAddresses[i]!;
    out[addr] = r.status === 'success' ? Number(r.result as number) : 18;
  });
  return out;
}

export const PositionsTable = ({ searchTerm = '' }: { searchTerm?: string }) => {
  const stripEnvioPrefix = (id?: string | null): string => {
    if (!id) return '';
    const parts = id.split('-');
    const value = parts.length > 1 ? parts.slice(1).join('-') : id;
    return value.toLowerCase();
  };
  const router = useRouter();
  const { user, ready, authenticated, login } = usePrivy();
  const walletAddress = user?.wallet?.address as Address | undefined;

  const envPrefix = process.env.NEXT_PUBLIC_ENVIO_CHAIN_PREFIX ?? '999';
  const sentinelToken = '0x5555555555555555555555555555555555555555';
  const excludedTokenId = `${envPrefix}-${sentinelToken.toLowerCase()}`;

  const { data: envioPnlData, loading: envioLoading } = useQuery(
    GET_ENVIO_TRADER_POSITIONS,
    {
      client: envoiClient,
      variables: {
        trader: walletAddress ? walletAddress.toLowerCase() : '',
        excludeTokenId: excludedTokenId,
        first: 100,
      },
      skip: !walletAddress,
      fetchPolicy: 'network-only',
    },
  );

  const combinedData = useMemo(() => {
    if (!envioPnlData) return null;
    const activities = envioPnlData.TokenTraderActivity ?? [];
    if (!activities.length) return null;
    return {
      tokenTraderActivities: activities,
      bundles: envioPnlData.Bundle,
    };
  }, [envioPnlData]);

  const [balancesMap, setBalancesMap] = useState<Record<string, string>>({});
  const [decimalsMap, setDecimalsMap] = useState<Record<string, number>>({});
  const [balancesLoading, setBalancesLoading] = useState(false);

  useEffect(() => {
    const run = async () => {
      if (!walletAddress || !combinedData?.tokenTraderActivities?.length) {
        setBalancesMap({});
        setDecimalsMap({});
        return;
      }
      const activities: any[] = combinedData.tokenTraderActivities;
      const tokenAddresses = Array.from(
        new Set(
          activities
            .map((a) => stripEnvioPrefix(a?.token?.id))
            .filter((addr) => !!addr),
        ),
      ) as Address[];

      const initialDecimals: Record<string, number> = {};
      tokenAddresses.forEach((addr) => {
        const a = activities.find(
          (x) => stripEnvioPrefix(x?.token?.id) === addr,
        );
        const d = a?.token?.decimals;
        if (d !== undefined && d !== null) initialDecimals[addr] = Number(d);
      });
      const toFetchDecimals = tokenAddresses.filter(
        (addr) => initialDecimals[addr] === undefined,
      );

      setBalancesLoading(true);
      try {
        const [onchainBalances, fetchedDecimals] = await Promise.all([
          fetchBalancesForTokens(walletAddress, tokenAddresses),
          toFetchDecimals.length
            ? fetchDecimalsForTokens(toFetchDecimals)
            : Promise.resolve({} as Record<string, number>),
        ]);

        setBalancesMap(onchainBalances);
        setDecimalsMap({ ...initialDecimals, ...fetchedDecimals });
      } catch (e) {
        console.error('Failed fetching balances/decimals:', e);
      } finally {
        setBalancesLoading(false);
      }
    };
    run();
  }, [walletAddress, combinedData]);

  const tableData: any[] = useMemo(() => {
    const activities = combinedData?.tokenTraderActivities;
    const bundle = combinedData?.bundles?.[0];

    const ethPriceUSD = parseFloat(
      bundle?.ethPriceUSD || bundle?.ethPrice || '0',
    );

    if (!activities || ethPriceUSD === 0) {
      return [];
    }

    const rows = activities.map((activity: any) => {
      const tokenAddr = stripEnvioPrefix(activity.token.id) as string;

      const boughtUsdNum = parseFloat(activity.boughtUSD);
      const soldUsdNum = parseFloat(activity.soldUSD);

      const derivedEth = parseFloat(activity.token.derivedETH ?? '0');
      const currentTokenPrice = derivedEth * ethPriceUSD;

      const rawBalanceStr = balancesMap[tokenAddr] ?? '0';
      const decimals =
        decimalsMap[tokenAddr] ?? Number(activity.token.decimals ?? 18);

      let tokenBalance = 0;
      try {
        tokenBalance = Number(formatUnits(BigInt(rawBalanceStr), decimals));
      } catch {
        tokenBalance = 0;
      }

      const holdingUSD = tokenBalance * currentTokenPrice;

      // PNL uses on-chain holding instead of (bought - sold) heuristic
      const totalPNL_USD = soldUsdNum + holdingUSD - boughtUsdNum;

      let totalPNL_Pct = 0;
      if (boughtUsdNum > 0) {
        totalPNL_Pct = (totalPNL_USD / boughtUsdNum) * 100;
      }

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
          parseInt(activity.firstTxTimestamp, 10) * 1000,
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

        // === NEW: on-chain holdings ===
        remaining: {
          usdtAmount: formatTokenValue(holdingUSD),
          valueToken: formatTokenValue(tokenBalance),
          rawValue: holdingUSD,
          rawToken: rawBalanceStr, // exact bigint string if you need it later
          decimals,
        },
      };
    });

    rows.sort((a:any, b:any) => b?.remaining?.rawValue - a?.remaining?.rawValue);

    return rows;
  }, [combinedData, balancesMap, decimalsMap]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredData = useMemo(() => {
    if (!normalizedSearch) return tableData;
    return tableData.filter((row) =>
      [row.tokenSymbol, row.tokenName]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(normalizedSearch),
        ),
    );
  }, [tableData, normalizedSearch]);

  const columns: TableColumn<PnlRow>[] = useMemo(
    () => [
      {
        key: 'tokenName',
        header: 'Token',
        width: '1.5fr',
        align: 'mildlyLeft',
        render: (_: any, row: PnlRow) => {
          return (
            <div className="flex items-center gap-2 ml-5">
              <div>
                <TokenIcon src={row.imgURL} symbol={row.tokenSymbol} size={9} />
              </div>
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  {row.tokenSymbol}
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
        width: '1fr',
        sortable: true,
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
        width: '1fr',
        sortable: true,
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
        header: 'Holdings',
        width: '1fr',
        sortable: true,
        align: 'center',
        render: (_: any, row: PnlRow) => (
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
    [],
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
      data={filteredData}
      headerClassName="bg-black bg-opacity-20"
      emptyState={<TableEmptyState message="No Token Positions Available" />}
      className="w-full h-full"
      maxHeight="h-full"
      onRowClick={(row) => router.push(`/hype/token/${row.id}`)}
      skeletonVariant="default"
      loading={envioLoading || !ready}
    />
  );
};
