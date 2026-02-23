import { gql } from '@apollo/client';

export const GET_TRENDING_LIST = gql`
  query GetTrendingListLite($funnelFactory: String!, $startTime: Int!) {
    FunnelPools: PoolDayData(
      where: { pool: { factoryAddress: { _eq: $funnelFactory } }, date: { _gte: $startTime } }
      order_by: { tvlUSD: desc }
      limit: 1000
    ) {
      ...PoolDayData
    }

    OtherPools: PoolDayData(
      where: { pool: { factoryAddress: { _neq: $funnelFactory } }, date: { _gte: $startTime } }
      order_by: { tvlUSD: desc }
      limit: 1000
    ) {
      ...PoolDayData
    }

    Bundle(limit: 1) {
      ethPriceUSD
    }
  }

  fragment PoolDayData on PoolDayData {
    id
    pool_id
    date
    volumeUSD
    txCount
    tvlUSD
    pool {
      id
      feeTier
      factoryAddress
      token0Price
      token1Price
      totalValueLockedUSD
      token0 {
        id
        symbol
        decimals
        derivedETH
        totalSupply
      }
      token1 {
        id
        symbol
        decimals
        derivedETH
        totalSupply
      }
    }
  }
`;

export const GET_ENVIO_TOKEN_HOLDER_LEADERBOARD = gql`
  query GetEnvioTokenHolderLeaderboard($tokenId: String!, $limit: Int = 1000) {
    TokenTraderActivity(where: { token_id: { _eq: $tokenId } }, order_by: { boughtTokenAmount: desc }, limit: $limit) {
      token_id
      trader
      boughtTokenAmount
      soldTokenAmount
      boughtUSD
      soldUSD
      pnlUSD
      avgPriceBought
      avgPriceSold
      lastTxTimestamp
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_POOL_HISTORY_BATCH = gql`
  query GetPoolHistoryBatch($poolIds: [String!]!) {
    Pool(where: { id: { _in: $poolIds } }) {
      id
      poolHourData(order_by: { periodStartUnix: desc }, limit: 1) {
        id
        periodStartUnix
        openPrice
        close
        tvlUSD
      }
      poolFiveMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
        id
        periodStartUnix
        openPrice
        close
        tvlUSD
      }
      poolOneMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
        id
        periodStartUnix
        openPrice
        close
        tvlUSD
      }
    }
  }
`;

export const FUNNEL_VAULT_DAILY_QUERY = `
  query FunnelVaultDaily($pool: String!) {
    FunnelVaultDailyData(
      where: { pool: { id: { _eq: $pool } } }
      order_by: { date: desc }
    ) {
      id
      addToPoolHIPCount
      totalAddToPoolHIPAmountUSD
      date
    }
  }
`;

export const POOLS_BY_TOKEN0 = `
  query PoolsByToken0($token: String!) {
    Pool(where: { token0: { id: { _eq: $token } } }, limit: 1000, order_by: { totalValueLockedUSD: desc }) { id }
  }
`;

export const POOLS_BY_TOKEN1 = `
  query PoolsByToken1($token: String!) {
    Pool(where: { token1: { id: { _eq: $token } } }, limit: 1000, order_by: { totalValueLockedUSD: desc }) { id }
  }
`;

export const POOLS_FOR_BATCH_TOKENS_QUERY = `
  query PoolsForBatchTokens($tokens: [String!]!) {
    Pool(
      where: {
        _or: [
          { token0: { id: { _in: $tokens } } },
          { token1: { id: { _in: $tokens } } }
        ]
      }
      limit: 1000,
      order_by: { totalValueLockedUSD: desc }
    ) {
      id
      token0 { id }
      token1 { id }
    }
  }
`;

export const BATCH_DAILY_DATA_QUERY = `
  query BatchDailyData($pools: [String!]!) {
    FunnelVaultDailyData(
      where: { pool: { id: { _in: $pools } } }
      limit: 10000 
    ) {
      pool { id }
      totalAddToPoolHIPAmountUSD
    }
  }
`;

export const GET_POOLS_BY_TOKEN_IDS = gql`
  query GetPoolsByTokenIds($tokenIds: [String!]) {
    Pool(
      where: { _or: [{ token0: { id: { _in: $tokenIds } } }, { token1: { id: { _in: $tokenIds } } }] }
      order_by: { totalValueLockedUSD: desc }
    ) {
      id
      token0Price
      token1Price
      buyCount
      sellCount
      volumeUSD
      txCount
      totalValueLockedUSD
      token0 {
        id
        symbol
        name
        decimals
        derivedETH
        totalSupply
      }
      token1 {
        id
        symbol
        name
        decimals
        derivedETH
        totalSupply
      }
    }
  }
`;

export const GET_BUNDLE = gql`
  query BundleQuery {
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;
