import { gql } from '@apollo/client';

export const GET_ERC20_TOKEN_DEPLOYER = gql`
  query GetErc20TokenDeployer($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      id
      deployer {
        id
      }
    }
  }
`;
// flywheel
export const GET_TOKENS_META_BY_IDS = gql`
  query GetTokensMetaByIds($ids: [String!]!) {
    Token(where: { id: { _in: $ids } }) {
      id
      symbol
      decimals
      derivedETH
      totalSupply
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TOKEN_BURN_EVENTS = gql`
  query GetTokenBurnEvents($tokenAddress: ID!) {
    transfers(
      where: { token: $tokenAddress, to: "0x0000000000000000000000000000000000000000" }
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      from {
        id
      }
      value # Amount of token burnt
      blockTimestamp
      transactionHash
    }
  }
`;

export const GET_V3_POOL_DETAILS = gql`
  query GetV3PoolDetails($poolId: String) {
    Pool(where: { id: { _eq: $poolId } }) {
      id
      deployer
      totalValueLockedUSD
      totalValueLockedETH
      poolDayData(order_by: { date: desc }, limit: 1) {
        token0CloseUSD
        token1CloseUSD
        token0HighUSD
        token1HighUSD
        token0LowUSD
        token1LowUSD
        token0OpenUSD
        token1OpenUSD
        date
      }
      token0 {
        id
        name
        symbol
        derivedETH
        decimals
        totalSupply
      }
      token1 {
        id
        name
        symbol
        derivedETH
        decimals
        totalSupply
      }
      feeTier
      totalValueLockedToken0
      totalValueLockedToken1
      createdAtTimestamp
    }
    Mint(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: asc }, limit: 1) {
      id
      amount0
      amount1
      timestamp
      transaction {
        id
      }
      origin
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_V2_PAIR_DETAILS = gql`
  query GetV2PairDetails($pairId: ID!) {
    pairs(where: { id: $pairId }) {
      id
      deployer
      reserveUSD
      pairDayData(first: 1, orderBy: date, orderDirection: desc) {
        token0CloseUsd
        token1CloseUsd
        date
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0OpenUsd
        token1OpenUsd
      }
      token0 {
        id
        name
        symbol
        derivedETH
        totalSupply
        decimals
      }
      token1 {
        id
        name
        symbol
        derivedETH
        totalSupply
        decimals
      }
      reserve0
      reserve1
      mints(first: 1, orderBy: timestamp, orderDirection: asc) {
        id
        amount0
        amount1
        timestamp
      }
    }
    bundles(first: 1) {
      ethPrice
    }
  }
`;

export const GET_TOKEN_HOLDER_COUNT = gql`
  query GetTokenHolderCount($tokenAddress: ID!) {
    # Adjust entity name 'erc20Contract' or 'token' based on your ERC20 subgraph schema
    erc20Contract(id: $tokenAddress) {
      id
      name
      symbol
      holderCount # Custom field: if it exists
    }
  }
`;

/**
 * Fetches the deployer address for a given token from the ERC20 subgraph.
 */
export const GET_TOKEN_DEPLOYER = gql`
  query GetTokenDeployer($tokenAddress: ID!) {
    # Adjust entity name 'erc20Contract' or 'token' based on your ERC20 subgraph schema
    erc20Contract(id: $tokenAddress) {
      id
      name
      deployer {
        # Assuming 'deployer' is a field on the token/contract entity
        id # Deployer's address
      }
    }
  }
`;

/**
 * Searches for tokens by name across different subgraphs.
 * Note: Run each part against its respective subgraph endpoint.
 */
export const GET_TOKENS_BY_NAME = gql`
  query GetTokensByName($nameQuery: String!) {
    # Part 1: Uniswap V2 (run against V2 subgraph)
    tokensV2: tokens(where: { name_contains_nocase: $nameQuery }, subgraphError: allow) {
      id
      name
      symbol
    }
    # Part 2: Uniswap V3 (run against V3 subgraph)
    # tokensV3: tokens(where: {name_contains_nocase: $nameQuery}, subgraphError: allow) {
    #   id
    #   name
    #   symbol
    # }
    # Part 3: ERC20 Subgraph (run against ERC20 subgraph)
    # erc20ContractsByName: erc20Contracts(where: {name_contains_nocase: $nameQuery}, subgraphError: allow) {
    #   id
    #   name
    #   symbol
    # }
  }
`;
// To use GET_TOKENS_BY_NAME effectively, you'll likely need to query each subgraph separately
// or structure it for a gateway if you have one.
// Example for V2 only:
export const GET_V2_TOKENS_BY_NAME = gql`
  query GetV2TokensByName($nameQuery: String!) {
    tokens(where: { name_contains_nocase: $nameQuery }, subgraphError: allow) {
      id
      name
      symbol
      derivedETH
    }
  }
`;

export const GET_V3_POOL_AGGREGATED_DATA = gql`
  query GetV3PoolAggregatedData(
    $poolId: ID!
    $dateAfter: Int
    $first: Int = 1
    $orderBy: String = "date"
    $orderDirection: String = "desc"
  ) {
    poolDayDatas(
      where: { pool: $poolId, date_gte: $dateAfter }
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      date
      pool {
        id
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
      txCount
      volumeToken0
      volumeToken1
      volumeUSD
      buyCount
      sellCount
    }
  }
`;

export const GET_V2_POOL_AGGREGATED_DATA = gql`
  query GetV2PoolAggregatedData(
    $pairId: ID!
    $dateAfter: Int # Timestamp in seconds
    $first: Int = 1
    $orderBy: String = "date"
    $orderDirection: String = "desc"
  ) {
    pairDayDatas(
      where: { pair: $pairId, date_gte: $dateAfter } # date_gte for "after or on this date"
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      date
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
      dailyTxns
      dailyVolumeUSD
      dailyVolumeToken0
      dailyVolumeToken1
      reserveUSD
      buyCount # Ensure this field exists on your V2 PairDayData entity
      sellCount # Ensure this field exists on your V2 PairDayData entity
    }
  }
`;

export const GET_TOKEN_PERIOD_STATS_V3 = gql`
  query GetTokenPeriodStatsV3($poolId: String) {
    Pool(where: { id: { _eq: $poolId } }) {
      id
      poolDayData(order_by: { date: desc }, limit: 1) {
        token0CloseUSD
        token0OpenUSD
        token0Price
        token1CloseUSD
        token1OpenUSD
        token1Price
        volumeUSD
        buyVolumeUSD
        sellVolumeUSD
        txCount
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
      poolHourData(order_by: { periodStartUnix: desc }, limit: 1) {
        token0CloseUSD
        token0OpenUSD
        token0Price
        token1CloseUSD
        token1OpenUSD
        token1Price
        volumeUSD
        buyVolumeUSD
        sellVolumeUSD
        txCount
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
      poolFiveMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
        token0CloseUSD
        token0OpenUSD
        token0Price
        token1CloseUSD
        token1OpenUSD
        token1Price
        volumeUSD
        buyVolumeUSD
        sellVolumeUSD
        txCount
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
      poolOneMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
        token0CloseUSD
        token0OpenUSD
        token0Price
        token1CloseUSD
        token1OpenUSD
        token1Price
        volumeUSD
        buyVolumeUSD
        sellVolumeUSD
        txCount
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
    }
  }
`;

export const GET_TOKEN_STATS = gql`
  query GetTokenPeriodStatsV3 {
    Bundle_by_pk(id: "999") {
      ethPriceUSD
    }
  }
`;

export const GET_TOKEN_PERIOD_STATS_V2 = gql`
  query GetTokenPeriodStatsV2($pairId: ID!) {
    pair(id: $pairId) {
      id
      pairDayData(orderBy: date, orderDirection: desc, first: 1) {
        token0OpenUsd
        token0CloseUsd
        token1OpenUsd
        token1CloseUsd
        dailyVolumeUSD
        buyVolumeUSD
        sellVolumeUSD
        dailyTxns
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
      pairHourData(orderBy: hourStartUnix, orderDirection: desc, first: 1) {
        token0OpenUsd
        token0CloseUsd
        token1OpenUsd
        token1CloseUsd
        hourlyVolumeUSD
        buyVolumeUSD
        sellVolumeUSD
        hourlyTxns
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
      pairFiveMinuteData(orderBy: startTimestamp, orderDirection: desc, first: 1) {
        token0OpenUsd
        token0CloseUsd
        token1OpenUsd
        token1CloseUsd
        fiveMinuteVolumeUSD
        buyVolumeUSD
        sellVolumeUSD
        fiveMinuteTxns
        buyCount
        sellCount
        makers
        buyers
        sellers
      }

      pairOneMinuteData(orderBy: startTimestamp, orderDirection: desc, first: 1) {
        token0OpenUsd
        token0CloseUsd
        token1OpenUsd
        token1CloseUsd
        oneMinuteVolumeUSD
        buyVolumeUSD
        sellVolumeUSD
        oneMinuteTxns
        buyCount
        sellCount
        makers
        buyers
        sellers
      }
    }
  }
`;

export const GET_V3_TRENDING_POOLS = gql`
  query GetV3TrendingPools($count: Int = 10, $dateAfter: Int) {
    poolDayDatas(first: $count, orderBy: volumeUSD, orderDirection: desc) {
      id
      date
      volumeUSD
      pool {
        id
        totalValueLockedUSD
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
        feeTier
      }
    }
  }
`;

/**
 * Fetches trending Uniswap V2 pairs based on daily volume.
 */
export const GET_V2_TRENDING_PAIRS = gql`
  query GetV2TrendingPairs($count: Int = 10, $dateAfter: Int) {
    pairDayDatas(
      first: $count
      orderBy: dailyVolumeUSD
      orderDirection: desc
      where: { date_gt: $dateAfter } # Filter for recent day data
    ) {
      id
      date
      dailyVolumeUSD
      pair {
        id
        reserveUSD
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
  }
`;

export const GET_V3_POOL_ACTIVITY = gql`
  query GetV3PoolActivity(
    $poolId: ID!
    $countPerType: Int = 10
    $orderBy: String = "timestamp"
    $orderDirection: String = "desc"
  ) {
    swaps(where: { pool: $poolId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $countPerType) {
      id
      timestamp
      amount0
      amount1
      amountUSD
      origin
      sqrtPriceX96
      tick
      transaction {
        id
      }
      # token0 {
      #   id
      # }
      # token1 {
      #   id
      # }
    }
  }
`;

export const GET_V2_PAIR_ACTIVITY = gql`
  query GetV2PairActivity(
    $pairId: ID!
    $countPerType: Int = 10
    $orderBy: String = "timestamp"
    $orderDirection: String = "desc"
  ) {
    swaps(where: { pair: $pairId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $countPerType) {
      id
      timestamp
      amount0In
      amount1In
      amount0Out
      amount1Out
      from
      amountUSD
      to
      sender
      transaction {
        id
        blockNumber
      }
      pair {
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
    mints(where: { pair: $pairId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $countPerType) {
      id
      timestamp
      amount0
      amount1
      # amountUSD # if available
      to # recipient of LP tokens
      sender # address that initiated the mint (often same as 'to')
      transaction {
        id
      }
      liquidity # Amount of LP tokens minted
    }
    burns(where: { pair: $pairId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $countPerType) {
      id
      timestamp
      amount0
      amount1
      # amountUSD # if available
      to # recipient of underlying tokens
      sender # address that initiated the burn
      transaction {
        id
      }
      liquidity # Amount of LP tokens burned
    }
  }
`;

export const GET_ENVIO_POOL_ACTIVITY = gql`
  query GetEnvioPoolActivity($poolId: String!, $swapLimit: Int = 100, $txLimit: Int = 50) {
    Swap(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: desc }, limit: $swapLimit) {
      id
      timestamp
      amount0
      amount1
      amountUSD
      origin
      sender
      recipient
      transaction_id
      transaction {
        id
      }
    }
    Mint(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: desc }, limit: $txLimit) {
      id
      timestamp
      origin
      sender
      amount
      amount0
      amount1
      amountUSD
      transaction_id
      transaction {
        id
      }
    }
    Burn(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: desc }, limit: $txLimit) {
      id
      timestamp
      origin
      owner
      amount
      amount0
      amount1
      amountUSD
      transaction_id
      transaction {
        id
      }
    }
  }
`;

// --- 💧 Liquidity Info & Advanced Token/Pool Stats ---

/**
 * Fetches mint and burn events for pools/pairs involving a specific token.
 * This can be data-intensive; apply filters and pagination.
 * Run V3 parts against V3 subgraph, V2 parts against V2 subgraph.
 */
export const GET_TOKEN_LIQUIDITY_EVENTS = gql`
  query GetTokenLiquidityEvents($tokenAddress: ID!, $countPerPool: Int = 5) {
    # For V3 Pools (run against V3 subgraph)
    v3PoolsAsToken0: pools(where: { token0: $tokenAddress }, first: $countPerPool, subgraphError: allow) {
      id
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
      mints(orderBy: timestamp, orderDirection: desc, first: $countPerPool) {
        id
        timestamp
        amount0
        amount1
        amount
        origin
        transaction {
          id
        }
      }
      burns(orderBy: timestamp, orderDirection: desc, first: $countPerPool) {
        id
        timestamp
        amount0
        amount1
        amount
        origin
        transaction {
          id
        }
      }
    }
    v3PoolsAsToken1: pools(where: { token1: $tokenAddress }, first: $countPerPool, subgraphError: allow) {
      id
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
      mints(orderBy: timestamp, orderDirection: desc, first: $countPerPool) {
        id
        timestamp
        amount0
        amount1
        amount
        origin
        transaction {
          id
        }
      }
      burns(orderBy: timestamp, orderDirection: desc, first: $countPerPool) {
        id
        timestamp
        amount0
        amount1
        amount
        origin
        transaction {
          id
        }
      }
    }
    # Add similar structure for V2 pairs if needed, querying against V2 subgraph
  }
`;

/**
 * Fetches aggregated liquidity for a specific token from V2 and V3 subgraphs.
 * You'll need to query each subgraph separately and combine results.
 */
export const GET_TOKEN_AGGREGATED_LIQUIDITY = gql`
  query GetTokenAggregatedLiquidity($tokenAddress: ID!) {
    # Part 1: Uniswap V3 Token Liquidity (run against V3 subgraph)
    tokenV3: token(id: $tokenAddress, subgraphError: allow) {
      id
      name
      symbol
      totalValueLockedUSD # Total USD liquidity for this token across V3
      totalValueLocked # Total amount of this token locked in V3
      derivedETH
    }
    # Part 2: Uniswap V2 Token Liquidity (run against V2 subgraph)
    # tokenV2: token(id: $tokenAddress, subgraphError: allow) {
    #   id
    #   name
    #   symbol
    #   totalLiquidity # Total amount of this token locked in V2 (in token's own units)
    #   derivedETH
    # }
    # Part 3: Bundle for ETH Price (run against respective subgraphs if needed for derivedETH conversion)
    # bundle: bundles(first: 1, subgraphError: allow) {
    #   ethPriceUSD
    # }
  }
`;
// Example for V3 only:
export const GET_V3_TOKEN_AGGREGATED_LIQUIDITY = gql`
  query GetV3TokenAggregatedLiquidity($tokenAddress: ID!) {
    token(id: $tokenAddress, subgraphError: allow) {
      id
      name
      symbol
      totalValueLockedUSD
      totalValueLocked
      derivedETH
      whitelistPools {
        id
      } # Pools this token is part of
    }
    bundle(id: "1", subgraphError: allow) {
      # id "1" is conventional for the main bundle
      ethPriceUSD
    }
  }
`;

/**
 * Fetches pool/pair participation count for a token.
 * Query V3 and V2 subgraphs separately and sum counts on the client.
 */
export const GET_TOKEN_PARTICIPATION_COUNT = gql`
  query GetTokenParticipationCount($tokenAddress: ID!) {
    # For V3 (run against V3 subgraph)
    v3PoolsAsToken0: pools(where: { token0: $tokenAddress }, subgraphError: allow) {
      id
    }
    v3PoolsAsToken1: pools(where: { token1: $tokenAddress }, subgraphError: allow) {
      id
    }
    # For V2 (run against V2 subgraph)
    # v2PairsAsToken0: pairs(where: {token0: $tokenAddress}, subgraphError: allow) { id }
    # v2PairsAsToken1: pairs(where: {token1: $tokenAddress}, subgraphError: allow) { id }
  }
`;

// --- 🧑‍💻 Dev Tokens (Tokens by a Deployer) ---

/**
 * Fetches ERC20 contracts deployed by a specific address from the ERC20 subgraph.
 */
export const GET_TOKENS_BY_DEPLOYER = gql`
  query GetTokensByDeployer($deployerAddress: ID!) {
    # Adjust entity name 'erc20Contracts' based on your ERC20 subgraph schema
    erc20Contracts(where: { deployer: $deployerAddress }, orderBy: blockTimestamp, orderDirection: desc) {
      id # Token address
      name
      symbol
      totalSupply
      # blockTimestamp # Assuming this is available for "CreatedAt" or "Last Token Deployed Time"
      # holderCount # If your custom "Holders" field is here
      # imageUrl # If this custom field exists
      # isMigrated # If this custom field exists
      deployer {
        id
      }
    }
  }
`;

/**
 * Fetches detailed information for a specific Uniswap V2 token.
 */
export const GET_V2_TOKEN_DETAILS = gql`
  query GetV2TokenDetails($tokenId: ID!) {
    token(id: $tokenId) {
      # Changed from tokens(where:) to token(id:) for single lookup
      id
      name
      symbol
      tradeVolumeUSD
      totalLiquidity # Total amount of this token in V2 LP (in token's own units)
      derivedETH
      # For 1h Vol, use tokenHourDatas
      hourData: tokenHourData(first: 24, orderBy: periodStartUnix, orderDirection: desc) {
        # last 24 hours
        id
        periodStartUnix
        priceUSD # Hourly price
        volumeUSD # Hourly volume
      }
    }
    bundle(id: "1") {
      # id "1" is conventional for the main bundle
      ethPriceUSD # For price context if converting derivedETH
    }
  }
`;

/**
 * Fetches detailed information for a specific Uniswap V3 token.
 */
export const GET_V3_TOKEN_DETAILS = gql`
  query GetV3TokenDetails($tokenId: ID!) {
    token(id: $tokenId) {
      # Changed from tokens(where:) to token(id:) for single lookup
      id
      name
      symbol
      totalValueLockedUSD
      totalValueLocked # Total amount of this token locked in V3 (in token's own units)
      derivedETH
      volumeUSD # Total volume for this token
      # For 1h Vol, use tokenHourDatas
      tokenHourData(first: 24, orderBy: periodStartUnix, orderDirection: desc) {
        # last 24 hours
        id
        periodStartUnix
        priceUSD # Hourly price
        volumeToken # Hourly volume in token units
        volumeUSD # Hourly volume in USD
      }
      whitelistPools {
        # Pools this token is a part of
        id
        token0 {
          id
          symbol
        }
        token1 {
          id
          symbol
        }
        totalValueLockedUSD
      }
    }
    bundle(id: "1") {
      ethPriceUSD
    }
  }
`;

export const GET_TRENDING_TOKENS_24H = gql`
  query GetTrendingTokens24H($count: Int = 12, $dateAfter: Int!) {
    tokenDayDatas(where: { date_gte: $dateAfter }, orderBy: volumeUSD, orderDirection: desc, first: $count) {
      id
      volumeUSD
      txCount
      open
      close
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
      }
    }
  }
`;

export const GET_TRENDING_TOKENS_1H = gql`
  query GetTrendingTokens1H($count: Int = 12, $timestampAfter: Int!) {
    tokenHourDatas(
      where: { periodStartUnix_gte: $timestampAfter }
      orderBy: volumeUSD
      orderDirection: desc
      first: $count
    ) {
      id
      volumeUSD
      txCount
      open
      close
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
      }
    }
  }
`;

export const GET_TRENDING_TOKENS_5M = gql`
  query GetTrendingTokens5M($count: Int = 12, $timestampAfter: Int!) {
    tokenFiveMinuteDatas(
      where: { periodStartUnix_gte: $timestampAfter }
      orderBy: volumeUSD
      orderDirection: desc
      first: $count
    ) {
      id
      volumeUSD
      open
      close
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
      }
    }
  }
`;

export const GET_TRENDING_TOKENS_1M = gql`
  query GetTrendingTokens1M($count: Int = 12, $timestampAfter: Int!) {
    tokenOneMinuteDatas(
      where: { periodStartUnix_gte: $timestampAfter }
      orderBy: volumeUSD
      orderDirection: desc
      first: $count
    ) {
      id
      volumeUSD
      open
      close
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
      }
    }
  }
`;

export const GET_V3_TRENDING_TOKENS_DATA = gql`
  query GetV3TrendingTokensData($count: Int = 20) {
    tokens(first: $count, orderBy: volumeUSD, orderDirection: desc) {
      id
      name
      symbol
      totalSupply
      derivedETH
      volumeUSD

      tokenDayData(orderBy: date, orderDirection: desc, first: 1) {
        date
        priceUSD
        open
        close
        volumeUSD
        txCount
      }
      tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        periodStartUnix
        open
        close
      }
      tokenFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        periodStartUnix
        open
        close
      }
      tokenOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        periodStartUnix
        open
        close
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_V2_TRENDING_TOKENS_DATA = gql`
  query GetV2TrendingTokensData($count: Int = 20) {
    tokens(first: $count, orderBy: tradeVolumeUSD, orderDirection: desc) {
      id
      name
      symbol
      totalSupply
      derivedETH
      tradeVolumeUSD
      totalLiquidity

      tokenDayData(orderBy: date, orderDirection: desc, first: 1) {
        date
        priceUSD
        dailyVolumeUSD
        dailyTxns
        open
        close
      }
      tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        periodStartUnix
        priceUSD
        open
        close
      }
      tokenFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        # Added
        periodStartUnix
        open
        close
      }
      tokenOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        # Added
        periodStartUnix
        open
        close
      }
    }
    bundles(first: 1) {
      ethPrice
    }
  }
`;

export const GET_V3_POOL_ACTIVITY_TABLE = gql`
  query GetV3PoolActivity(
    $poolId: ID!
    $first: Int = 10
    $orderBy: String = "timestamp"
    $orderDirection: String = "desc"
  ) {
    swaps(
      where: { pool: $poolId } # Use 'pool' not 'pool_'
      orderBy: $orderBy
      orderDirection: $orderDirection
      first: $first
    ) {
      id # Event ID
      timestamp
      amount0 # Net change for token0 in the pool. Negative if token0 sent to user, positive if token0 received from user.
      amount1 # Net change for token1 in the pool.
      amountUSD
      origin # Address that initiated the transaction
      sqrtPriceX96
      tick
      transaction {
        # Ethereum transaction details
        id # Transaction hash
        blockNumber
      }
      token0 {
        id
        name
        symbol
        decimals
      }
      token1 {
        id
        name
        symbol
        decimals
      }
    }
    mints(where: { pool: $poolId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id # Event ID
      timestamp
      amount0 # Amount of token0 deposited
      amount1 # Amount of token1 deposited
      amountUSD
      origin # Address that initiated the transaction
      transaction {
        id # Transaction hash
      }
      # token0 and token1 are not typically direct fields on mints, they are on the pool
    }
    burns(where: { pool: $poolId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id # Event ID
      timestamp
      amount0 # Amount of token0 withdrawn
      amount1 # Amount of token1 withdrawn
      amountUSD
      origin # Address that initiated the transaction
      transaction {
        id # Transaction hash
      }
      # token0 and token1 are not typically direct fields on burns, they are on the pool
    }
    # Fetch pool tokens once to get their details for mints/burns if needed
    pool(id: $poolId) {
      id
      token0 {
        id
        name
        symbol
        decimals
      }
      token1 {
        id
        name
        symbol
        decimals
      }
    }
  }
`;

export const GET_V3_POOL_LIQUIDITY_EVENTS = gql`
  query GetV3PoolLiquidityEvents(
    $poolId: ID!
    $first: Int = 10
    $orderBy: String = "timestamp"
    $orderDirection: String = "desc"
  ) {
    pool(id: $poolId) {
      id
      token0 {
        id
        name
        symbol
        decimals
      }
      token1 {
        id
        name
        symbol
        decimals
      }
      totalValueLockedUSD
    }
    mints(where: { pool: $poolId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id
      timestamp
      origin # User address
      amount # LP token amount
      amount0 # Amount of token0
      amount1 # Amount of token1
      amountUSD # USD value of this event
      transaction {
        id
      }
    }
    burns(where: { pool: $poolId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id
      timestamp
      origin # User address
      amount # LP token amount
      amount0 # Amount of token0
      amount1 # Amount of token1
      amountUSD # USD value of this event
      transaction {
        id
      }
    }
  }
`;

export const GET_V2_PAIR_LIQUIDITY_EVENTS = gql`
  query GetV2PairLiquidityEvents(
    $pairId: ID!
    $first: Int = 10
    $orderBy: String = "timestamp"
    $orderDirection: String = "desc"
  ) {
    pair(id: $pairId) {
      id
      token0 {
        id
        name
        symbol
        decimals
      }
      token1 {
        id
        name
        symbol
        decimals
      }
      reserveUSD # Current total LP of the pair (if needed for header)
    }
    mints(where: { pair: $pairId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id
      timestamp
      sender # User address (can also be 'to' or 'origin' depending on V2 subgraph specifics)
      liquidity # LP token amount
      amount0
      amount1
      amountUSD
      transaction {
        id
      }
    }
    burns(where: { pair: $pairId }, orderBy: $orderBy, orderDirection: $orderDirection, first: $first) {
      id
      timestamp
      sender # User address
      liquidity # LP token amount
      amount0
      amount1
      amountUSD
      transaction {
        id
      }
    }
  }
`;

export const GET_ENVIO_POOL_LIQUIDITY_EVENTS = gql`
  query GetEnvioPoolLiquidityEvents($poolId: String!, $limit: Int = 25) {
    pool: Pool_by_pk(id: $poolId) {
      id
      totalValueLockedUSD
      token0 {
        id
        name
        symbol
        decimals
      }
      token1 {
        id
        name
        symbol
        decimals
      }
    }
    mints: Mint(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: desc }, limit: $limit) {
      id
      timestamp
      origin
      sender
      amount
      amount0
      amount1
      amountUSD
      transaction_id
      transaction {
        id
      }
    }
    burns: Burn(where: { pool_id: { _eq: $poolId } }, order_by: { timestamp: desc }, limit: $limit) {
      id
      timestamp
      origin
      owner
      amount
      amount0
      amount1
      amountUSD
      transaction_id
      transaction {
        id
      }
    }
  }
`;

export const GET_V2_TRADER_TOKEN_STATS = gql`
  query GetV2TraderTokenStats($tokenId: String!, $first: Int = 15, $skip: Int = 0) {
    traderTokenStats_collection(
      where: { token: $tokenId }
      first: $first
      skip: $skip
      orderBy: pnlUSD
      orderDirection: desc
    ) {
      trader
      token {
        id
        derivedETH
      }
      boughtTokenAmount
      boughtUSD
      soldUSD
      soldTokenAmount
      pnlUSD
      pnlPercent
      holdingDuration
      avgBuyPrice
      avgSellPrice
      lastTxTimestamp
    }
    bundles(first: 1) {
      ethPrice # V2 uses ethPrice (USD per ETH)
    }
  }
`;

export const GET_MY_V2_STATS = gql`
  query GetV2TraderTokenStats($tokenId: String!, $traderAddress: String!, $limit: Int = 15, $offset: Int = 0) {
    TokenTraderActivity(
      where: { token_id: { _eq: $tokenId }, trader: { _eq: $traderAddress } }
      limit: $limit
      offset: $offset
    ) {
      trader
      token {
        id
      }
      boughtTokenAmount
      boughtUSD
      soldUSD
      soldTokenAmount
      pnlUSD
      pnlPercent
      avgPriceBought
      avgPriceSold
      lastTxTimestamp
    }
  }
`;

// For V3 Trader Stats, specific to a token
// The provided 'tokenTraderActivities' seems like it might be global or need token filtering.
// Assuming it can be filtered by a token context if not implicitly global for all tokens.
// If this query is specific to a *pool*, then poolId would be the variable.
// If it's specific to a *token*, then tokenId.
// Let's assume we need to filter tokenTraderActivities by a token.
// This is also hypothetical based on your subgraph's schema.
export const GET_V3_TRADER_TOKEN_STATS = gql`
  query GetV3TraderTokenStats($tokenId: String, $traderAddress: String, $first: Int = 15) {
    TokenTraderActivity(
      where: { token_id: { _eq: $tokenId }, trader: { _eq: $traderAddress } }
      limit: $first
      order_by: { pnlUSD: desc }
    ) {
      trader
      txCount
      buyCount
      soldUSD
      soldTokenAmount
      boughtTokenAmount
      boughtUSD
      avgPriceBought
      avgPriceSold
      firstTxTimestamp
      holdingDurationSeconds
      lastTxTimestamp
      pnlPercent
      pnlUSD
      sellCount
      token {
        derivedETH
      }
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_V3_TRADER_TOKEN_STATS_TOP = gql`
  query TopTokenTraders($tokenId: Bytes!, $first: Int = 15) {
    tokenTraderActivities(
      where: { token: $tokenId, pnlUSD_not: "0" }
      orderBy: pnlUSD
      orderDirection: desc
      first: $first
    ) {
      trader
      boughtUSD
      soldUSD
      pnlUSD
      pnlPercent
      holdingDurationSeconds
      boughtTokenAmount
      soldTokenAmount
    }
    token(id: $tokenId) {
      derivedETH
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_ENVIO_TOP_TOKEN_TRADERS = gql`
  query GetEnvioTopTokenTraders($tokenId: String!, $first: Int = 15) {
    TokenTraderActivity(
      where: { token_id: { _eq: $tokenId }, pnlUSD: { _neq: "0" } }
      order_by: { pnlUSD: desc }
      limit: $first
    ) {
      trader
      boughtUSD
      soldUSD
      pnlUSD
      pnlPercent
      holdingDurationSeconds
      boughtTokenAmount
      soldTokenAmount
      avgPriceBought
      avgPriceSold
      token {
        id
        derivedETH
      }
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_ENVIO_TRADER_POSITIONS = gql`
  query GetEnvioTraderPositions($trader: String!, $first: Int = 100, $excludeTokenId: String!) {
    Bundle(limit: 1) {
      ethPriceUSD
    }
    TokenTraderActivity(
      where: { trader: { _eq: $trader }, token_id: { _neq: $excludeTokenId } }
      order_by: { lastTxTimestamp: desc }
      limit: $first
    ) {
      token_id
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      holdingDurationSeconds
      token {
        id
        name
        symbol
        decimals
        derivedETH
      }
    }
  }
`;

export const GET_ENVIO_TOKEN_HOLDER_LEADERBOARD = gql`
  query GetEnvioTokenHolderLeaderboard($tokenId: String!) {
    Token(where: { id: { _eq: $tokenId } }) {
      id
      symbol
      decimals
      totalSupply
      derivedETH
    }
    TokenTraderActivity(where: { token_id: { _eq: $tokenId } }, order_by: { boughtTokenAmount: desc }) {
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

export const GET_ERC20_TOKEN_METADATA = gql`
  query GetErc20TokenMetadata($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      id
      name
      symbol
      decimals
      totalSupply {
        value
        valueExact
      }
      holderCount
      deployer {
        id
      }
    }
  }
`;

export const GET_TOP_ERC20_BALANCES = gql`
  query GetTopErc20Balances($tokenId: ID!, $first: Int = 25) {
    # Fetch e.g., top 25 holders
    erc20Balances(
      where: { contract: $tokenId, valueExact_gt: "0", account_not: null, account_: { id_not_contains: "0x20" } } # Ensure 'contract' is the correct field for token ID
      orderBy: valueExact # Order by raw balance amount
      orderDirection: desc
      first: $first
    ) {
      id # Usually holderAddress-tokenAddress
      account {
        # Assuming balance is linked to an account entity that has the holder's address
        id # Holder's address
      }
      value # Formatted value (string, might be scaled by decimals already)
      valueExact # Raw balance amount (BigInt string)
      contract {
        id
      } # Token contract address
    }
  }
`;

export const GET_DEPLOYER_TOKENS_EXTENDED = gql`
  query GetDeployerTokensExtended($deployerAddress: ID!, $first: Int = 100) {
    erc20Contracts(
      where: { deployer: $deployerAddress }
      first: $first
      orderBy: tokenCreatedAt # Assuming this field exists for sorting
      orderDirection: asc
    ) {
      id # Token address
      name
      symbol
      decimals
      totalSupply {
        value
      } # Raw BigInt string
      tokenCreatedAt # For 'Age' and 'Last Launched'
      holderCount # If available on this entity
    }
  }
`;

export const GET_TOKEN_MARKET_DETAILS_V3_FOR_DEV = gql`
  query GetTokenMarketDetailsV3ForDev($tokenId: String) {
    Token(where: { id: { _eq: $tokenId } }) {
      id
      derivedETH
      totalValueLockedUSD
      volumeUSD
      totalSupply
    }
  }
`;

export const GET_TOKEN_MARKET_DETAILS_V2_FOR_DEV = gql`
  query GetTokenMarketDetailsV2ForDev($tokenId: String) {
    Token(where: { id: { _eq: $tokenId } }) {
      id
      derivedETH
      totalSupply
    }
  }
`;

// Reusable ETH Price Bundle Queries (if not already defined)
export const GET_ETH_PRICE_BUNDLE_V3 = gql`
  query GetEthPriceBundleV3 {
    Bundle_by_pk(id: "999") {
      ethPriceUSD
    }
  }
`;

export const GET_ETH_PRICE_BUNDLE_V2 = gql`
  query GetEthPriceBundleV3 {
    Bundle_by_pk(id: "999") {
      ethPriceUSD
    }
  }
`;

export const GET_V3_POOL_HOUR_BARS = gql`
  query GetV3PoolHourBars($poolId: ID!, $fromTimestamp: Int!, $toTimestamp: Int!) {
    pool(id: $poolId) {
      id
      poolHourData(
        where: { periodStartUnix_gte: $fromTimestamp, periodStartUnix_lte: $toTimestamp }
        orderBy: periodStartUnix
        orderDirection: desc
        first: 1000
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
  }
`;

export const GET_V3_POOL_DAY_BARS = gql`
  query GetV3PoolDayBars($poolId: ID!, $fromTimestamp: Int!, $toTimestamp: Int!) {
    pool(id: $poolId) {
      id
      poolDayData(
        where: { date_gte: $fromTimestamp, date_lte: $toTimestamp }
        orderBy: date
        orderDirection: desc
        first: 1000
      ) {
        id
        date # time (timestamp for start of day)
        token0Price
        token1Price
        token0OpenUSD
        token1OpenUSD
        token0HighUSD
        token1HighUSD
        token0LowUSD
        token1LowUSD
        token0CloseUSD
        token1CloseUSD
        volumeUSD # volume
      }
    }
  }
`;

export const GET_V3_TOKEN_CHART_BARS = gql`
  query GetV3TokenChartBars($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pool(where: { id: { _eq: $poolId } }) {
      id
      poolHourData(
        where: { periodStartUnix: { _gte: $fromTimestamp, _lte: $toTimestamp } }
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
      poolDayData(
        where: { date: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { date: desc }
        limit: 1000
      ) {
        id
        date # time (timestamp for start of day)
        token0Price
        token1Price
        token0OpenUSD
        token1OpenUSD
        token0HighUSD
        token1HighUSD
        token0LowUSD
        token1LowUSD
        token0CloseUSD
        token1CloseUSD
        volumeUSD # volume
      }
    }
  }
`;
export const GET_V3_TOKEN_CHART_BARS_FIVE_MINUTE = gql`
  query GetV3PoolFiveMinuteData($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pool(where: { id: { _eq: $poolId } }) {
      id
      poolFiveMinuteData(
        where: { periodStartUnix: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { periodStartUnix: desc }
        limit: 1000
      ) {
        id
        periodStartUnix
        token0Price
        token1Price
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
  }
`;

export const GET_V3_TOKEN_CHART_BARS_ONE_MINUTE = gql`
  query GetV3PoolOneMinuteData($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pool(where: { id: { _eq: $poolId } }) {
      id
      poolOneMinuteData(
        where: { periodStartUnix: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { periodStartUnix: desc }
        limit: 1000
      ) {
        id
        periodStartUnix

        token0Price
        token1Price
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
  }
`;

export const GET_V2_TOKEN_CHART_BARS = gql`
  query GetV2TokenChartBars($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pair(where: { id: { _eq: $poolId } }) {
      id
      pairHourData(
        where: { hourStartUnix: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { hourStartUnix: desc }
        limit: 1000
      ) {
        id
        hourStartUnix

        hourlyVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
      pairFiveMinuteData(
        where: { startTimestamp: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { startTimestamp: desc }
        limit: 1000
      ) {
        id
        startTimestamp

        fiveMinuteVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
      pairOneMinuteData(
        where: { startTimestamp: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { startTimestamp: desc }
        limit: 1000
      ) {
        id
        startTimestamp

        oneMinuteVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
      pairDayData(
        where: { date: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { date: desc }
        limit: 1000
      ) {
        id
        date
        dailyVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
    }
  }
`;

export const GET_V2_TOKEN_CHART_BARS_FIVE_MINUTE = gql`
  query GetV2TokenChartBars($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pair(where: { id: { _eq: $poolId } }) {
      id

      pairFiveMinuteData(
        where: { startTimestamp: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { startTimestamp: desc }
        limit: 1000
      ) {
        id
        startTimestamp
        fiveMinuteVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
    }
  }
`;

export const GET_V2_TOKEN_CHART_BARS_ONE_MINUTE = gql`
  query GetV2TokenChartBars($poolId: String, $fromTimestamp: Int!, $toTimestamp: Int!) {
    Pair(where: { id: { _eq: $poolId } }) {
      id

      pairOneMinuteData(
        where: { startTimestamp: { _gte: $fromTimestamp, _lte: $toTimestamp } }
        order_by: { startTimestamp: desc }
        limit: 1000
      ) {
        id
        startTimestamp
        oneMinuteVolumeUSD
        token0OpenUsd
        token1OpenUsd
        token0HighUsd
        token1HighUsd
        token0LowUsd
        token1LowUsd
        token0CloseUsd
        token1CloseUsd
      }
    }
  }
`;

export const GET_HOMEPAGE_TOP_TOKENS_V3 = gql`
  query GetHomepageTopTokensV3($count: Int = 15) {
    tokens(
      first: $count
      orderBy: volumeUSD # Example: order by total volume
      orderDirection: desc
      where: { totalValueLockedUSD_gt: "1000", volumeUSD_gt: "100" } # Example filters
    ) {
      id
      name
      symbol
      decimals
      totalSupply
      derivedETH # For price calculation
      # holderCount # Include if your Token entity has this
      tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        id
        close # Can be used as current price
        open
        volumeUSD
        txCount
        # buyCount  # Include if your TokenHourData entity has this
        # sellCount # Include if your TokenHourData entity has this
      }
    }
    bundles(first: 1) {
      # Assuming bundle(id:"1") is standard for ETH price
      ethPriceUSD
    }
  }
`;

// For Homepage "Top Tokens" - V2
export const GET_HOMEPAGE_TOP_TOKENS_V2 = gql`
  query GetHomepageTopTokensV2($count: Int = 15) {
    tokens(
      first: $count
      orderBy: tradeVolumeUSD
      orderDirection: desc
      where: { totalLiquidity_gt: "100", tradeVolumeUSD_gt: "100" } # Example filters
    ) {
      id
      name
      symbol
      decimals
      totalSupply
      derivedETH
      # holderCount
      tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        id
        priceUSD # V2 tokenHourData often has priceUSD (which can be close)
        # open, close might not be available directly in USD
        volumeUSD # Or a V2 specific hourly volume field like hourlyVolumeUSD
        hourlyTxns
        # buyCount
        # sellCount
      }
    }
    bundles(first: 1) {
      ethPrice # V2 subgraphs often use 'ethPrice' for ETH price in USD
    }
  }
`;

// Query to get holder count for a specific token (if not on the Token entity)
export const GET_TOKEN_HOLDER_COUNT_FOR_CARD = gql`
  query GetTokenHolderCountForCard($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      # Or your specific ERC20 token entity name
      id
      holderCount
      tokenCreatedAt
    }
  }
`;

export const GET_BEST_V3_POOL_FOR_TOKEN_NEW = gql`
  query BestV3PoolForToken($tokenId: String!) {
    Pool(
      where: { _or: [{ token0: { id: { _eq: $tokenId } } }, { token1: { id: { _eq: $tokenId } } }] }
      order_by: { totalValueLockedUSD: desc }
      limit: 100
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

export const GET_TOP_V3_POOLS_FOR_TOKEN = gql`
  query GetTopV3PoolsForToken($tokenId: ID!, $count: Int = 1) {
    poolsAsToken0: pools(
      where: { token0: $tokenId }
      orderBy: totalValueLockedUSD
      orderDirection: desc
      first: $count
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }
    poolsAsToken1: pools(
      where: { token1: $tokenId }
      orderBy: totalValueLockedUSD
      orderDirection: desc
      first: $count
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }
  }
`;

export const GET_TOP_V3_POOLS_FOR_TOKENS_BATCH = gql`
  query GetTopV3PoolsForTokensBatch($tokenIds: [ID!]!, $first: Int = 1000, $skip: Int = 0) {
    poolsAsToken0: pools(
      where: { token0_in: $tokenIds }
      orderBy: totalValueLockedUSD
      orderDirection: desc
      first: $first
      skip: $skip
    ) {
      id
      totalValueLockedUSD
      createdAtTimestamp
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }
    poolsAsToken1: pools(
      where: { token1_in: $tokenIds }
      orderBy: totalValueLockedUSD
      orderDirection: desc
      first: $first
      skip: $skip
    ) {
      id
      totalValueLockedUSD
      createdAtTimestamp
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }
  }
`;

export const GET_TOP_V2_PAIRS_FOR_TOKENS_BATCH = gql`
  query GetTopV2PairsForTokensBatch($tokenIds: [ID!]!, $first: Int = 1000, $skip: Int = 0) {
    # token is **token0**
    pairsAsToken0: pairs(
      where: { token0_in: $tokenIds }
      orderBy: reserveUSD
      orderDirection: desc
      first: $first
      skip: $skip
    ) {
      id
      reserveUSD
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }

    # token is **token1**
    pairsAsToken1: pairs(
      where: { token1_in: $tokenIds }
      orderBy: reserveUSD
      orderDirection: desc
      first: $first
      skip: $skip
    ) {
      id
      reserveUSD
      token0 {
        id
        symbol
        name
      }
      token1 {
        id
        symbol
        name
      }
    }
  }
`;

export const GET_TRENDING_TABLE_TOKENS_V3 = gql`
  query GetTrendingTableTokensV3(
    $count: Int = 15
    $skip: Int = 0
    $where: TokenDayData_filter
    $orderBy: TokenDayData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    tokenDayDatas(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      id # tokenAddress-date
      date
      open
      close
      priceUSD
      volumeUSD
      txCount
      buyCount
      sellCount
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
        totalValueLockedUSD
        tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
        tokenFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
        tokenOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_ENVIO_TRENDING_POOLS = gql`
  query GetEnvioTrendingPools($count: Int = 25, $skip: Int = 0, $minDate: Int!) {
    PoolDayData(where: { date: { _gte: $minDate } }, order_by: { volumeUSD: desc }, limit: $count, offset: $skip) {
      id
      date
      volumeUSD
      feesUSD
      txCount
      tvlUSD
      token0OpenUSD
      token0CloseUSD
      token1OpenUSD
      token1CloseUSD
      pool {
        id
        feeTier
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
        poolHourData(order_by: { periodStartUnix: desc }, limit: 1) {
          id
          periodStartUnix
          token0OpenUSD
          token0CloseUSD
          token1OpenUSD
          token1CloseUSD
          tvlUSD
        }
        poolFiveMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
          id
          periodStartUnix
          token0OpenUSD
          token0CloseUSD
          token1OpenUSD
          token1CloseUSD
          tvlUSD
        }
        poolOneMinuteData(order_by: { periodStartUnix: desc }, limit: 1) {
          id
          periodStartUnix
          token0OpenUSD
          token0CloseUSD
          token1OpenUSD
          token1CloseUSD
          tvlUSD
        }
      }
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

const ENVIO_TRENDING_POOL_FRAGMENT = `
    id
    token0OpenUSD
    token0CloseUSD
    token1OpenUSD
    token1CloseUSD
    volumeUSD
    txCount
    pool {
      id
      feeTier
      token0 {
        id
        symbol
        decimals
      }
      token1 {
        id
        symbol
        decimals
      }
    }
`;

export const GET_ENVIO_TRENDING_POOLS_1M = gql`
  query GetEnvioTrendingPools1M($count: Int!, $timestampAfter: Int!) {
    PoolOneMinuteData(
      where: { periodStartUnix: { _gte: $timestampAfter } }
      order_by: { volumeUSD: desc }
      limit: $count
    ) {
      ${ENVIO_TRENDING_POOL_FRAGMENT}
    }
  }
`;

export const GET_ENVIO_TRENDING_POOLS_5M = gql`
  query GetEnvioTrendingPools5M($count: Int!, $timestampAfter: Int!) {
    PoolFiveMinuteData(
      where: { periodStartUnix: { _gte: $timestampAfter } }
      order_by: { volumeUSD: desc }
      limit: $count
    ) {
      ${ENVIO_TRENDING_POOL_FRAGMENT}
    }
  }
`;

export const GET_ENVIO_TRENDING_POOLS_1H = gql`
  query GetEnvioTrendingPools1H($count: Int!, $timestampAfter: Int!) {
    PoolHourData(
      where: { periodStartUnix: { _gte: $timestampAfter } }
      order_by: { volumeUSD: desc }
      limit: $count
    ) {
      ${ENVIO_TRENDING_POOL_FRAGMENT}
    }
  }
`;

export const GET_ENVIO_TRENDING_POOLS_24H = gql`
  query GetEnvioTrendingPools24H($count: Int!, $dateAfter: Int!) {
    PoolDayData(
      where: { date: { _gte: $dateAfter } }
      order_by: { volumeUSD: desc }
      limit: $count
    ) {
      ${ENVIO_TRENDING_POOL_FRAGMENT}
    }
  }
`;

export const GET_TRENDING_TABLE_POOLS_V3_FUNNEL_ALL = gql`
  query GetTrendingPoolsV3FunnelAll(
    $first: Int = 1000
    $skip: Int = 0
    $minTVL: BigDecimal = 0
    $orderBy: Pool_orderBy = totalValueLockedUSD
    $orderDirection: OrderDirection = desc
  ) {
    pools(
      first: $first
      skip: $skip
      orderBy: $orderBy
      orderDirection: $orderDirection
      where: { totalValueLockedUSD_gte: $minTVL }
    ) {
      id
      feeTier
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

      poolDayData(orderBy: date, orderDirection: desc, first: 1) {
        id
        date
        open
        close
        volumeUSD
        txCount
        tvlUSD
      }

      # Keep intraday snaps for your 1M/5M/1H % change
      poolHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        id
        periodStartUnix
        open
        close
        tvlUSD
      }
      poolFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        id
        periodStartUnix
        open
        close
        tvlUSD
      }
      poolOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        id
        periodStartUnix
        open
        close
        tvlUSD
      }
    }

    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TRENDING_TABLE_POOLS_V3 = gql`
  query GetTrendingTablePoolsV3(
    $count: Int = 15
    $skip: Int = 0
    $where: PoolDayData_filter
    $orderBy: PoolDayData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    poolDayDatas(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      id
      date
      open
      close
      volumeUSD
      txCount
      tvlUSD
      pool {
        id
        feeTier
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
        poolHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
        poolFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
        poolOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TRENDING_TABLE_POOLS_V3_FUNNEL = gql`
  query GetTrendingTablePoolsV3(
    $count: Int = 1000
    $skip: Int = 0
    $where: PoolDayData_filter
    $orderBy: PoolDayData_orderBy = tvlUSD
    $orderDirection: OrderDirection = desc
  ) {
    poolHourDatas(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      id
      open
      close
      volumeUSD
      txCount
      tvlUSD
      pool {
        id
        feeTier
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
        poolHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
        poolFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
        poolOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
          tvlUSD
        }
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TRENDING_TABLE_TOKENS_V3_SEARCH_NEW = gql`
  query GetTrendingTablePoolsV3New(
    $count: Int = 15
    $skip: Int = 0
    $where: Pool_filter
    $orderBy: Pool_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    pools(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      id
      volumeUSD
      token0 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
      }
      token1 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
      }
      poolHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        open
        close
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_PROJECTX_V3_POOLS_SEARCH = gql`
  query GetProjectXPools(
    $count: Int = 15
    $skip: Int = 0
    $where: Pool_filter
    $orderBy: Pool_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    pools(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      id
      volumeUSD
      token0 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
      }
      token1 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
      }
      poolHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
        open
        close
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TRENDING_TABLE_TOKENS_V3_SEARCH = gql`
  query GetTrendingTableTokensV3(
    $count: Int = 15
    $skip: Int = 0
    $where: TokenDayData_filter
    $orderBy: TokenDayData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    tokenDayDatas(where: $where, orderBy: $orderBy, orderDirection: $orderDirection, first: $count, skip: $skip) {
      volumeUSD
      token {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
        tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          open
          close
        }
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

// Optimized for TrendingTokensTable - V2
export const GET_TRENDING_TABLE_TOKENS_V2_SEARCH = gql`
  query GetTrendingTableTokensV2($count: Int = 15, $skip: Int = 0, $where: TokenDayData_filter) {
    tokenDayDatas(where: $where, orderBy: dailyTxns, orderDirection: desc, first: $count, skip: $skip) {
      priceUSD
      dailyVolumeUSD
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
        totalLiquidity
        tradeVolumeUSD
      }
    }
    bundles(first: 1) {
      ethPrice
    }
  }
`;

export const ENVIO_POOLS_BY_TOKEN_NAME = gql`
  query PoolsByTokenName($q: String!) {
    Token(where: { symbol: { _ilike: $q } }, order_by: { poolsAsToken0_aggregate: { count: desc } }) {
      id
      name
      symbol
      poolsAsToken0 {
        id
        dexName
        version
        tickSpacing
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
      poolsAsToken1 {
        id
        dexName
        version
        tickSpacing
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
  }
`;

export const GET_V2_PAIR_HEADER_STATS_BY_ID = gql`
  query GetV2PairHeaderStatsById($ids: [ID!]!) {
    pairs(where: { id_in: $ids }, first: 1000) {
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
      reserveUSD
      token0PriceUsd
      token1PriceUsd
      pairDayData(orderBy: date, orderDirection: desc, first: 1) {
        date
        reserveUSD
        dailyVolumeUSD
        token1OpenUsd
        token0OpenUsd
        token1CloseUsd
        token0CloseUsd
      }
    }
  }
`;

export const GET_TOKENS_DAYDATAS_BY_IDS_V3 = gql`
  query GetTokensDayDatasByIdsV3($ids: [String!]!, $dateAfter: Int!) {
    tokenDayDatas(where: { token_in: $ids, date_gte: $dateAfter }, orderBy: txCount, orderDirection: desc, first: 25) {
      id
      date
      open
      close
      priceUSD
      volumeUSD
      txCount
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
        totalValueLockedUSD
        tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
        tokenFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
        tokenOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          open
          close
        }
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TOKENS_DAYDATAS_BY_IDS_V2 = gql`
  query GetTokensDayDatasByIdsV2($ids: [String!]!, $dateAfter: Int!) {
    tokenDayDatas(
      where: { token_in: $ids, date_gte: $dateAfter }
      orderBy: dailyTxns
      orderDirection: desc
      first: 25
    ) {
      id
      date
      priceUSD
      dailyVolumeUSD
      dailyTxns
      token {
        id
        name
        symbol
        decimals
        totalSupply
        derivedETH
        totalLiquidity
        tradeVolumeUSD
        tokenHourData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          priceUSD
        }
        tokenFiveMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          priceUSD
        }
        tokenOneMinuteData(orderBy: periodStartUnix, orderDirection: desc, first: 1) {
          id
          periodStartUnix
          priceUSD
        }
      }
    }
    bundles(first: 1) {
      ethPrice
    }
  }
`;

export const GET_POOLS_FOR_TOKENS_V3 = gql`
  query GetPoolsForTokensV3($ids: [String!]!, $dateAfter: Int!) {
    pools0: pools(where: { token0_in: $ids }, orderBy: totalValueLockedUSD, orderDirection: desc, first: 50) {
      id
      totalValueLockedUSD
      token0 {
        id
        symbol
        decimals
        derivedETH
      }
      token1 {
        id
        symbol
        decimals
        derivedETH
      }
      day: poolDayData(where: { date_gte: $dateAfter }, orderBy: date, orderDirection: desc, first: 1) {
        token0CloseUSD
        token1CloseUSD
        token0OpenUSD
        token1OpenUSD
      }
    }
    pools1: pools(where: { token1_in: $ids }, orderBy: totalValueLockedUSD, orderDirection: desc, first: 50) {
      id
      token0 {
        id
        symbol
        decimals
        derivedETH
      }
      token1 {
        id
        symbol
        decimals
        derivedETH
      }
      day: poolDayData(where: { date_gte: $dateAfter }, orderBy: date, orderDirection: desc, first: 1) {
        token0CloseUSD
        token1CloseUSD
        token0OpenUSD
        token1OpenUSD
      }
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_POOLS_FOR_TOKENS_V2 = gql`
  query GetPoolsForTokensV2($ids: [String!]!, $dateAfter: Int!) {
    pools0: pools(where: { token0_in: $ids }, orderBy: reserveUSD, orderDirection: desc, first: 5) {
      id
      reserveUSD
      token0 {
        id
        symbol
        decimals
        derivedETH
      }
      token1 {
        id
        symbol
        decimals
        derivedETH
      }
      day: poolDayData(where: { date_gte: $dateAfter }, orderBy: date, orderDirection: desc, first: 1) {
        # singular
        date
        dailyVolumeUSD # ← keep this if your schema uses dailyVolumeUSD
        txCount
        token0CloseUsd
        token1CloseUsd
        token0OpenUsd
        token1OpenUsd
      }
    }

    pools1: pools(where: { token1_in: $ids }, orderBy: reserveUSD, orderDirection: desc, first: 5) {
      id
      reserveUSD
      token0 {
        id
        symbol
        decimals
        derivedETH
      }
      token1 {
        id
        symbol
        decimals
        derivedETH
      }
      day: poolDayData(where: { date_gte: $dateAfter }, orderBy: date, orderDirection: desc, first: 1) {
        # singular
        date
        dailyVolumeUSD
        txCount
        token0CloseUsd
        token1CloseUsd
        token0OpenUsd
        token1OpenUsd
      }
    }
    bundles(first: 1) {
      ethPrice
    }
  }
`;

export const GET_WALLET_BUYS_V3 = gql`
  query WalletBuysV3($wallet: String!, $poolAddr: String!, $first: Int = 1000, $skip: Int = 0) {
    Swap(
      where: { pool_id: { _eq: $poolAddr }, recipient: { _eq: $wallet } }
      order_by: { timestamp: desc }
      limit: $first
      offset: $skip
    ) {
      id
      timestamp
      amount0
      amount1
      amountUSD
      pool {
        token0Price
        token1Price
      }
      token0 {
        id
        decimals
      }
      token1 {
        id
        decimals
      }
    }
  }
`;

export const GET_WALLET_SELLS_V3 = gql`
  query WalletSellsV3($wallet: String!, $poolAddr: String!, $first: Int = 1000, $skip: Int = 0) {
    Swap(
      where: { pool_id: { _eq: $poolAddr }, origin: { _eq: $wallet } }
      order_by: { timestamp: desc }
      limit: $first
      offset: $skip
    ) {
      id
      timestamp
      amount0
      amount1
      amountUSD
      pool {
        token0Price
        token1Price
      }
      token0 {
        id
      }
      token1 {
        id
      }
    }
  }
`;

export const GET_WALLET_BUY_AND_SELLS_V2 = gql`
  query WalletSellsV2($wallet: String!, $poolAddr: String!, $first: Int = 1000, $skip: Int = 0) {
    Swap(
      where: { pair_id: { _eq: $poolAddr }, sender: { _eq: $wallet } }
      order_by: { timestamp: desc }
      limit: $first
      offset: $skip
    ) {
      id
      timestamp
      amount0In
      amount0Out
      amount1In
      amount1Out
      amountUSD
      pair {
        token0Price
        token1Price
        token0 {
          id
        }
        token1 {
          id
        }
      }
    }
  }
`;

export const GET_USER_REFERRALS = `query GetUserReferrals($privyId: String!) {
  user_profiles(where: {user_privy_id: {_eq: $privyId}}) {
    user_email
    joined_at
    referral_code
    user_wallets {
      wallet_address
      created_at
      updated_at
      user_id_fk
      wallet_id
    }
    directReferrals: user_profiles(order_by: {joined_at: asc}) {
      user_email
      joined_at
      referral_code
      user_wallets {
      wallet_address
      created_at
      updated_at
      user_id_fk
      wallet_id
    }
      indirectReferrals: user_profiles(order_by: {joined_at: asc}) {
        user_email
        joined_at
        referral_code
        user_wallets {
        wallet_address
        created_at
        updated_at
        user_id_fk
        wallet_id
    }
        furtherReferrals: user_profiles(order_by: {joined_at: asc}) {
          user_email
          joined_at
          referral_code
        }
      }
    }
  }
}`;

export const GET_USER_REFERRAL_CODE = `query GetUserReferralCode($privyId: String!) {
  user_profiles(where: {user_privy_id: {_eq: $privyId}}) {
    referral_code
    referred_by
    user_email
    user_points
    points_leaderboard {
      current_weekly_rank
      current_global_rank
    }
    joined_at
    user_privy_id
    user_telegram_id
  }
}`;
export const GET_TOP_POOL_FOR_PAIR = gql`
  query GetTopPoolForPair($tokenA: String!, $tokenB: String!) {
    direct: Pool(
      where: { token0_id: { _eq: $tokenA }, token1_id: { _eq: $tokenB } }
      order_by: [{ totalValueLockedUSD: desc }]
      limit: 1
    ) {
      feeTier
    }
    reverse: Pool(
      where: { token0_id: { _eq: $tokenB }, token1_id: { _eq: $tokenA } }
      order_by: [{ totalValueLockedUSD: desc }]
      limit: 1
    ) {
      feeTier
    }
  }
`;

export const GET_ALL_USER_REFERRALS = `query GetAllUserReferrals {
  user_profiles {
    user_email
    joined_at
    referral_code
    user_wallets {
      wallet_address
      created_at
      updated_at
      user_id_fk
      wallet_id
    }
    directReferrals: user_profiles(order_by: {joined_at: asc}) {
      user_email
      joined_at
      indirectReferrals: user_profiles(order_by: {joined_at: asc}) {
        user_email
        joined_at
        furtherReferrals: user_profiles(order_by: {joined_at: asc}) {
          user_email
          joined_at
        }
      }
    }
  }
}`;

export const GET_BUBBLEMAPS_TOKEN_AUDIT_INFO = gql`
  query GetBubbleMapsTokenAuditInfo($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      id
      name
      symbol
      holderCount
      deployer {
        id
      }
      deployerBalance {
        id
        value
        valueExact
      }
      totalSupply {
        value
        valueExact
      }
      totalMinted
      totalMintedExact
      totalBurned
      totalBurnedExact
      tokenCreatedAt
      balances(
        first: 11
        orderBy: value
        orderDirection: desc
        where: { value_gt: "0", account_not: null, account_: { id_not_contains: "0x20" } }
      ) {
        id
        account {
          id
        }
        value
        valueExact
      }
    }
  }
`;

export const GET_DEPLOYER_BALANCE = gql`
  query GetDeployerBalance($deployerAddress: ID!, $contract: ID) {
    erc20Balances(where: { account_: { id: $deployerAddress }, contract: $contract }) {
      id
      value
      valueExact
      account {
        id
      }
      contract {
        id
        decimals
      }
    }
  }
`;

export const GET_HOLDER_COUNTS = gql`
  query GetHolderCounts($tokenIds: [Bytes!]!) {
    erc20Contracts(where: { id_in: $tokenIds }) {
      id
      holderCount
      totalSupply {
        value
        valueExact
      }
    }
  }
`;

export const GET_USER_REFERRAL_CODE_BY_PRIVY_ID = `query GetUserReferralCode($privyId: String!) {
  user_profiles(where: {user_privy_id: {_eq: $privyId}}) {
    user_id
    referral_code
    referred_by
    user_email
    joined_at
    user_privy_id
    user_telegram_id
    user_fee_rebate
    user_claimed_fee_rebate
  }
}`;

export const GET_USER_REFERRAL_CODE_BY_USER_ID = `query GetUserReferralCode($userId: String!) {
  user_profiles(where: {user_id: {_eq: $userId}}) {
    referral_code
    referred_by
    user_email
    joined_at
    user_privy_id
    user_telegram_id
  }
}`;

export const GET_MULTIPLE_TOKENS_MARKET_DETAILS_V3 = gql`
  query GetMultipleTokensMarketDetailsV3($tokenIds: [ID!]!) {
    tokens(where: { id_in: $tokenIds }) {
      id
      derivedETH
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_HISTORICAL_REWARD_DATA = `
query GetHistoricalRewardData($_eq: String) {
  historical_user_data(where: {user_id: {_eq: $_eq}}) {
    fee_rebate
    id
    timestamp
    user_id
    created_at
  }
}
`;

export const GET_TOKEN_PNL_V3 = gql`
  query GetTokenPnlV3($traderAddress: String!, $id: Bytes = "") {
    bundles(first: 1) {
      ethPriceUSD
    }
    tokenTraderActivities(where: { trader: $traderAddress, token_: { id: $id } }) {
      id
      holdingDurationSeconds
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgPriceSold
      avgPriceBought
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      token {
        id
        decimals
        name
        symbol
        derivedETH
      }
    }
  }
`;

export const GET_TOKEN_PNL_V2 = gql`
  query GetTokenPnlV2($trader: Bytes = "", $id: ID = "") {
    bundles(first: 1) {
      ethPrice
    }
    traderTokenStats_collection(
      where: { trader: $trader, token_: { id: $id } }
      orderBy: lastTxTimestamp
      orderDirection: desc
      first: 100
    ) {
      id
      holdingDuration
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgSellPrice
      avgBuyPrice
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      token {
        id
        decimals
        name
        symbol
        derivedETH
      }
    }
  }
`;

export const GET_POOLS_WITH_VOLUME = gql`
  query PoolsWithVolume($limit: Int! = 5) {
    Pool(limit: $limit, order_by: { volumeUSD: desc }) {
      id
      feeTier
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      totalValueLockedUSD
      volumeUSD
      poolDayData(limit: 2, order_by: { date: desc }) {
        volumeUSD
      }
    }
  }
`;

export const GET_ALL_USER_NFTS = gql`
  query GetAllUserNfts($address: String!) {
    erc721Accounts(orderBy: balance, orderDirection: desc, where: { address: $address, balance_gt: 0 }) {
      address
      balance
      token {
        address
        name
        symbol
        id
      }
    }
  }
`;

export const GET_TRENDING_TOKENS = gql`
  query TrendingTokens($limit: Int! = 10) {
    Pool(limit: $limit, order_by: { volumeUSD: desc }) {
      id
      liquidity
      token0 {
        id
        symbol
        derivedETH
        totalSupply
        volumeUSD
        decimals
      }
      token1 {
        id
        symbol
        derivedETH
        totalSupply
        decimals
        volumeUSD
      }
      poolDayData(limit: 2, order_by: { date: desc }) {
        token0Price
        token1Price
      }
    }
    Bundle(limit: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_USER_CLAIMED_BADGES_QUERY = gql`
  query GetUserClaimedBadges($userAddress: String!) {
    user_badges(where: { wallet_address_used: { _eq: $userAddress } }) {
      badge_address
      badge_id
      claimed_at
      user_id
      wallet_address_used
    }
  }
`;

export const GET_TOKEN_IDENTIFIER_QUERY = gql`
  query GetTokenIdentifier($registry: String!, $owner: String!) {
    tokens(where: { owner: $owner, registry: $registry }, first: 1) {
      identifier
    }
  }
`;

export const GET_ALL_V3_POOLS_FUNNEL = gql`
  query GetAllPoolsFunnel($first: Int!, $skip: Int!) {
    pools(first: $first, skip: $skip, orderBy: totalValueLockedUSD, orderDirection: desc) {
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

      poolHourData(first: 48, orderBy: periodStartUnix, orderDirection: desc) {
        periodStartUnix
        volumeUSD
        feesUSD
        tvlUSD
      }
    }
  }
`;

export const GET_POOL_DAY_DATA = gql`
  query GetPoolDayData($limit: Int = 30) {
    UniswapDayData(
      limit: $limit
      order_by: { date: desc }
      where: { factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" } }
    ) {
      tvlUSD
      volumeUSD
      feesUSD
      date
    }
  }
`;

export const GET_INDIVIDUAL_POOL_DAY_DATA = gql`
  query GetIndividualPoolDayData($poolId: ID!, $days: Int!) {
    pool(id: $poolId) {
      id
      poolDayData(orderBy: date, orderDirection: desc, first: $days) {
        date
        tvlUSD
        volumeUSD
        feesUSD
        token0Price
        token1Price
      }
    }
  }
`;

export const GET_USER_POSITIONS_MIN = gql`
  query UserPositionsMin($owner: String!, $limit: Int = 50) {
    # Envio usually uses the exact schema name: Position
    Position(
      where: { owner: { _eq: $owner }, factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" } }
      limit: $limit
      order_by: { id: desc }
    ) {
      id
      pool {
        id
      }
    }
  }
`;

export const GET_TRENDING_POOLS_24H = gql`
  query GetTrendingPools24H(
    $count: Int! = 30
    $dateAfter: Int!
    $skip: Int = 0
    $orderBy: PoolDayData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    poolDayDatas(
      where: { date_gte: $dateAfter }
      orderBy: $orderBy
      orderDirection: $orderDirection
      first: $count
      skip: $skip
    ) {
      id
      date
      open
      close
      volumeUSD
      token1CloseUSD
      token0CloseUSD
      txCount
      tvlUSD
      pool {
        id
        feeTier
        token0Price
        token1Price
        token0 {
          id
          symbol
          decimals
        }
        token1 {
          id
          symbol
          decimals
        }
      }
    }
  }
`;

export const GET_TRENDING_POOLS_1H = gql`
  query GetTrendingPools1H(
    $count: Int! = 30
    $timestampAfter: Int!
    $skip: Int = 0
    $orderBy: PoolHourData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    poolHourDatas(
      where: { periodStartUnix_gte: $timestampAfter }
      orderBy: $orderBy
      orderDirection: $orderDirection
      first: $count
      skip: $skip
    ) {
      id
      periodStartUnix
      open
      close
      volumeUSD
      txCount
      token1CloseUSD
      token0CloseUSD
      tvlUSD
      pool {
        id
        feeTier
        token0Price
        token1Price
        token0 {
          id
          symbol
          decimals
        }
        token1 {
          id
          symbol
          decimals
        }
      }
    }
  }
`;

export const GET_TRENDING_POOLS_5M = gql`
  query GetTrendingPools5M(
    $count: Int! = 30
    $timestampAfter: Int!
    $skip: Int = 0
    $orderBy: PoolFiveMinuteData_orderBy = txCount
    $orderDirection: OrderDirection = desc
  ) {
    poolFiveMinuteDatas(
      where: { periodStartUnix_gte: $timestampAfter }
      orderBy: $orderBy
      orderDirection: $orderDirection
      first: $count
      skip: $skip
    ) {
      id
      periodStartUnix
      open
      close
      volumeUSD
      txCount
      token1CloseUSD
      token0CloseUSD
      tvlUSD
      pool {
        id
        feeTier
        token0Price
        token1Price
        token0 {
          id
          symbol
          decimals
        }
        token1 {
          id
          symbol
          decimals
        }
      }
    }
  }
`;

export const GET_TRENDING_POOLS_1M = gql`
  query GetTrendingPools1M($count: Int! = 30, $timestampAfter: Int!) {
    PoolOneMinuteData(
      where: { periodStartUnix: { _gte: $timestampAfter } }
      order_by: { txCount: desc }
      limit: $count
    ) {
      id
      periodStartUnix
      openPrice
      close
      volumeUSD
      token1CloseUSD
      token0CloseUSD
      txCount
      tvlUSD
      pool {
        id
        feeTier
        token0Price
        token1Price
        token0 {
          id
          symbol
          decimals
        }
        token1 {
          id
          symbol
          decimals
        }
      }
    }
  }
`;

export const GET_BEST_V3_POOL_FOR_TOKEN_ENVIO = gql`
  query BestV3PoolForToken($tokenId: String) {
    Pool(
      where: { _or: [{ token0_id: { _eq: $tokenId } }, { token1_id: { _eq: $tokenId } }] }
      order_by: { totalValueLockedUSD: desc }
      limit: 1000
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
