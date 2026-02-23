declare global {
  namespace NodeJS {
    interface ProcessEnv {
      readonly NODE_ENV: 'development' | 'production' | 'test';
      readonly NEXT_PUBLIC_PRIVY_APP_ID: string;
      readonly PRIVY_APP_SEC: string;
      readonly NEXT_PUBLIC_UNISWAP_V2_SUBGRAPH_URL: string;
      readonly NEXT_PUBLIC_UNISWAP_V3_SUBGRAPH_URL: string;
      readonly NEXT_PUBLIC_ERC20_SUBGRAPH_URL: string;
      readonly HASURA_ADMIN_SECRET: string;
      readonly NEXT_PUBLIC_HASURA_URL: string;
      readonly NEXT_PUBLIC_REFERRAL_BASE_URL : string
    }
  }
}

export {};
