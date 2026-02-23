import { gql } from '@apollo/client';

export const GET_SWAPS_ORDER_HISTORY = gql`
  query swaps($limit: Int = 10, $offset: Int = 0, $where: Swap_bool_exp) {
    Swap(limit: $limit, offset: $offset, order_by: { timestamp: desc }, where: $where) {
      id
      amount0
      amount1
      amountUSD
      timestamp
      sender
      recipient
      token0 {
        id
        name
        symbol
      }
      token1 {
        id
        name
        symbol
      }
      transaction_id
    }
  }
`;

export const GET_TOKENS_BY_ADDRESSES = gql`
  query GetTokensByAddresses($addresses: [String!]!) {
    Token(where: { id: { _in: $addresses } }) {
      id
      name
      symbol
      decimals
    }
  }
`;

export const GET_POOL_FOR_PAIR = gql`
  query PoolForPair($t0: String!, $t1: String!) {
    Pool(where: { token0_id: { _eq: $t0 }, token1_id: { _eq: $t1 } }, limit: 1) {
      id
      feeTier
    }
  }
`;
export const GET_TOKENS_PRICES = gql`
  query TokenPrices($a: String!, $b: String!) {
    tokenA: Token_by_pk(id: $a) {
      id
      derivedETH
    }
    tokenB: Token_by_pk(id: $b) {
      id
      derivedETH
    }
  }
`;

export const GET_BUNDLE = gql`
  query GetBundle {
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;
export const GET_BEST_POOLS_FOR_SELECTED_TOKENS = gql`
  query BestV3PoolForToken($tokenId: String) {
    Pool(
      where: { _or: [{ token0_id: { _eq: $tokenId } }, { token1_id: { _eq: $tokenId } }] }
      limit: 1000
      order_by: { totalValueLockedUSD: desc }
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
    }
  }
`;

export const GET_POOL_HOUR_BARS = gql`
  query GetPoolHourBars($poolId: String!, $fromTimestamp: Int!) {
    PoolHourData(
      where: { _and: [{ pool_id: { _eq: $poolId } }, { periodStartUnix: { _gte: $fromTimestamp } }] }
      order_by: { periodStartUnix: desc }
      limit: 1000
    ) {
      id
      periodStartUnix
      token0OpenUSD
      token1OpenUSD
      token0HighUSD
      token1HighUSD
      token0LowUSD
      token1LowUSD
      token0CloseUSD
      token1CloseUSD
      volumeUSD
    }
  }
`;

export const GET_POOL_DAY_BARS = gql`
  query GetPoolDayBars($poolId: String!, $fromTimestamp: Int!) {
    PoolDayData(
      where: { _and: [{ pool_id: { _eq: $poolId } }, { date: { _gte: $fromTimestamp } }] }
      order_by: { date: desc }
      limit: 1000
    ) {
      id
      date
      token0OpenUSD
      token1OpenUSD
      token0HighUSD
      token1HighUSD
      token0LowUSD
      token1LowUSD
      token0CloseUSD
      token1CloseUSD
      volumeUSD
    }
  }
`;
