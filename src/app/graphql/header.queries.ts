import { gql } from '@apollo/client';

// export const ENVIO_POOLS_BY_TOKEN_TEXT = gql`
//   query PoolsByTokenText($q: String!) {
//     Token(
//       where: { _or: [{ symbol: { _ilike: $q } }, { name: { _ilike: $q } }] }
//       order_by: { poolsAsToken0_aggregate: { count: desc } }
//     ) {
//       id
//       name
//       symbol
//       poolsAsToken0 {
//         id
//         dexName
//         version
//         tickSpacing
//         token0 {
//           id
//           name
//           symbol
//         }
//         token1 {
//           id
//           name
//           symbol
//         }
//       }
//       poolsAsToken1 {
//         id
//         dexName
//         version
//         tickSpacing
//         token0 {
//           id
//           name
//           symbol
//         }
//         token1 {
//           id
//           name
//           symbol
//         }
//       }
//     }
//   }
// `;

// export const ENVIO_POOLS_BY_TOKEN_ADDRESS = gql`
//   query PoolsByTokenAddress($addr: String!) {
//     Token(where: { id: { _ilike: $addr } }, order_by: { poolsAsToken0_aggregate: { count: desc } }) {
//       id
//       name
//       symbol
//       poolsAsToken0 {
//         id
//         dexName
//         version
//         tickSpacing
//         token0 {
//           id
//           name
//           symbol
//         }
//         token1 {
//           id
//           name
//           symbol
//         }
//       }
//       poolsAsToken1 {
//         id
//         dexName
//         version
//         tickSpacing
//         token0 {
//           id
//           name
//           symbol
//         }
//         token1 {
//           id
//           name
//           symbol
//         }
//       }
//     }
//   }
// `;

export const ENVIO_POOL_SEARCH_BY_ADDRESS = gql`
  query EnvioPoolSearchByAddress($query: String!) {
    Pool(
      where: {
        _or: [{ token0: { id: { _eq: $query } } }, { token1: { id: { _eq: $query } } }, { id: { _eq: $query } }]
      }
      order_by: { totalValueLockedUSD: desc }
      limit: 20
    ) {
      id
      factoryAddress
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
    }
  }
`;

export const ENVIO_POOL_SEARCH_BY_TEXT = gql`
  query EnvioPoolSearchByText($query: String!) {
    Pool(
      where: {
        _or: [
          { token0: { symbol: { _ilike: $query } } }
          { token0: { name: { _ilike: $query } } }
          { token1: { symbol: { _ilike: $query } } }
          { token1: { name: { _ilike: $query } } }
        ]
      }
      order_by: { totalValueLockedUSD: desc }
      limit: 20
    ) {
      id
      factoryAddress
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
    }
  }
`;

export const GET_V3_POOL_HEADER_STATS_BY_ID = gql`
  query GetV3PoolHeaderStatsById($ids: [String!]!) {
    Pool(where: { id: { _in: $ids } }, limit: 1000) {
      id
      token0 {
        id
        symbol
        totalSupply
        decimals
      }
      token1 {
        id
        symbol
        totalSupply
        decimals
      }
      totalValueLockedUSD
      volumeUSD
      token0PriceUsd
      token1PriceUsd
      poolDayData(order_by: { date: desc }, limit: 1) {
        date
        tvlUSD
        volumeUSD
        token1OpenUSD
        token0OpenUSD
        token1CloseUSD
        token0CloseUSD
      }
    }
  }
`;
