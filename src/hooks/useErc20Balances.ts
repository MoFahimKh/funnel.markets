import { useQuery } from '@apollo/client';
import { GET_ERC20_BALANCES } from '@/app/graphql/profilePageQueries';
import { erc20Client } from '@/lib/apolloClient';
import { useMemo } from 'react';

interface Erc20Contract {
  id: string;
  decimals: number;
  symbol: string;
  name: string;
}

interface Erc20Balance {
  value: string;
  valueExact: string;
  contract: Erc20Contract;
}

interface GetErc20BalancesData {
  erc20Balances: Erc20Balance[];
}

export const useAllErc20Balances = (userAddress?: string) => {
  const { data, loading, error, refetch } = useQuery<GetErc20BalancesData, { account?: string }>(GET_ERC20_BALANCES, {
    variables: { account: userAddress?.toLowerCase() },
    skip: !userAddress,
    client: erc20Client,
    fetchPolicy: 'network-only',
  });

  const tokens = useMemo(
    () =>
      data?.erc20Balances?.map((b) => ({
        address: b.contract.id,
        balance: b.value,
        valueExact: b.valueExact,
        decimals: b.contract.decimals,
        name: b.contract.name,
        symbol: b.contract.symbol,
      })) || [],
    [data],
  );

  const nonzeroTokens = useMemo(
    () => tokens.filter((t) => parseFloat(t.balance) > 0),
    [tokens],
  );

  return {
    tokens: nonzeroTokens,
    loading,
    error,
    refetch,
  };
}; 