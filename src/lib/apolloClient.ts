import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, NormalizedCacheObject } from '@apollo/client';

export const createApolloClient = (uri: string | undefined): ApolloClient<NormalizedCacheObject> => {
  if (!uri) {
    return new ApolloClient({
      link: new HttpLink({ uri: 'http://placeholder.invalid/graphql' }),
      cache: new InMemoryCache(),
      assumeImmutableResults: true,
    });
  }
  return new ApolloClient({
    link: new HttpLink({ uri }),
    cache: new InMemoryCache(),
    assumeImmutableResults: true,
  });
};

const uniV3Http = new HttpLink({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V3_SUBGRAPH_URL,
});

const uniV3HttpNew = new HttpLink({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V3_SUBGRAPH_URL_V6,
});

const kittenV3Http = new HttpLink({
  uri: process.env.NEXT_PUBLIC_KITTENSWAP_V3_SUBGRAPH_URL,
});

const kittenV3HttpNew = new HttpLink({
  uri: process.env.NEXT_PUBLIC_KITTENSWAP_V3_SUBGRAPH_URL_V6,
});

const projectXV3HttpNew = new HttpLink({
  uri: process.env.NEXT_PUBLIC_PROJECTX_V3_SUBGRAPH_URL,
});

const projectXV3Http = new HttpLink({
  uri: process.env.NEXT_PUBLIC_PROJECTX_V3_SUBGRAPH_URL,
});

const envioNewSubgraphUrl = process.env.NEXT_PUBLIC_ENVIO_NEW_URL;

export const funnelClientNew: ApolloClient<NormalizedCacheObject> = createApolloClient(envioNewSubgraphUrl);

const funnelV3LinkNew: ApolloLink =
  (funnelClientNew as any).link ?? new HttpLink({ uri: envioNewSubgraphUrl ?? 'http://placeholder.invalid/graphql' });

export const funnelClient: ApolloClient<NormalizedCacheObject> = createApolloClient(process.env.NEXT_PUBLIC_FUNNEL_URL);
export const envoiClient: ApolloClient<NormalizedCacheObject> = createApolloClient(envioNewSubgraphUrl);

const funnelV3Link: ApolloLink =
  (funnelClient as any).link ?? new HttpLink({ uri: process.env.NEXT_PUBLIC_FUNNEL_URL });

const getPoolSrc = () => (typeof window !== 'undefined' ? localStorage.getItem('ACTIVE_POOL_SRC') : null);

export const getPoolSrcNew = (): string | null => {
  if (typeof window === 'undefined') return null;

  const param = new URLSearchParams(window.location.search).get('src');
  if (param) {
    const lower = param.toLowerCase();
    if (lower.includes('hip') || lower.includes('v3hip')) return 'funnelv3Hip';
    if (lower.includes('kitten')) return 'kittenV3';
    if (lower.includes('projectx') || lower.includes('project')) return 'projectXV3';
    if (lower.includes('uni') || lower.includes('hyper')) return 'uniV3';
    if (lower.includes('envio')) return 'funnelV3';
    if (lower.includes('funnel')) return 'funnelV3';
  }

  const stored = (localStorage.getItem('ACTIVE_POOL_SRC') || '').toLowerCase();
  if (stored.includes('hip') || stored.includes('v3hip')) return 'funnelv3Hip';
  if (stored.includes('kitten')) return 'kittenV3';
  if (stored.includes('projectx') || stored.includes('project')) return 'projectXV3';
  if (stored.includes('uni') || stored.includes('hyper')) return 'uniV3';
  if (stored.includes('envio')) return 'funnelV3';
  if (stored.includes('funnel')) return 'funnelV3';

  return null;
};

const v3RouterLinkNew = ApolloLink.split(
  () => {
    const src = getPoolSrcNew();
    return src === 'kittenV3' || src === 'projectXV3' || src === 'funnelV3' || src === 'funV3' || src === 'funnelv3Hip';
  },
  ApolloLink.split(
    () => getPoolSrcNew() === 'projectXV3',
    projectXV3HttpNew,
    ApolloLink.split(
      () => getPoolSrcNew() === 'kittenV3',
      kittenV3HttpNew,
      ApolloLink.split(
        () => getPoolSrcNew() === 'funnelv3Hip',
        funnelV3LinkNew,
        ApolloLink.split(
          () => {
            const src = getPoolSrcNew();
            return src === 'funnelV3' || src === 'funV3';
          },
          funnelV3Link,
          uniV3HttpNew,
        ),
      ),
    ),
  ),
  uniV3HttpNew,
);

const v3RouterLink = ApolloLink.split(() => getPoolSrc() === 'kittenV3', kittenV3Http, uniV3Http);

export const hyperSwapV3Client = new ApolloClient({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V3_SUBGRAPH_URL,
  cache: new InMemoryCache(),
});

export const hyperSwapV3ClientNew = new ApolloClient({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V3_SUBGRAPH_URL_V6,
  cache: new InMemoryCache(),
});

export const uniswapV3Client = new ApolloClient({
  link: v3RouterLink,
  cache: new InMemoryCache(),
});

export const uniswapV2Client = new ApolloClient({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V2_SUBGRAPH_URL,
  cache: new InMemoryCache(),
});

export const newClientV2 = new ApolloClient({
  uri: process.env.NEXT_PUBLIC_UNISWAP_V2_SUBGRAPH_URL_V6,
  cache: new InMemoryCache(),
});

export const erc20Client = new ApolloClient({
  uri: process.env.NEXT_PUBLIC_ERC20_SUBGRAPH_URL,
  cache: new InMemoryCache(),
});

export const newClientV3 = new ApolloClient({
  link: v3RouterLinkNew,
  cache: new InMemoryCache(),
});

export const goldSkyNftClient: ApolloClient<NormalizedCacheObject> = createApolloClient(
  process.env.NEXT_PUBLIC_GOLDSKY_NFT_SUBGRAPH,
);

export const kittenSwapV3Client: ApolloClient<NormalizedCacheObject> = createApolloClient(
  process.env.NEXT_PUBLIC_KITTENSWAP_V3_SUBGRAPH_URL,
);

export const kittenSwapV3ClientNew: ApolloClient<NormalizedCacheObject> = createApolloClient(
  process.env.NEXT_PUBLIC_KITTENSWAP_V3_SUBGRAPH_URL_V6,
);

export const projectXV3Client: ApolloClient<NormalizedCacheObject> = createApolloClient(
  process.env.NEXT_PUBLIC_PROJECTX_V3_SUBGRAPH_URL,
);

export const envioClient: ApolloClient<NormalizedCacheObject> = createApolloClient(process.env.NEXT_PUBLIC_ENVIO_URL);
export const envioClientNew: ApolloClient<NormalizedCacheObject> = createApolloClient(
  process.env.NEXT_PUBLIC_ENVIO_NEW_URL,
);
