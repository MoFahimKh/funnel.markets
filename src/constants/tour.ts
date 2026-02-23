export type Step = {
  id: string;
  title: string;
  body: string;
  media?: {
    type: 'image' | 'video' | 'animation';
    src: string | any;
    alt?: string;
  };
  intro?: boolean;
  primaryCtaLabel?: string;
  docsHref?: string;
  previousUpdatesHref?: string;
  badgeText?: string;
  brandLogoSrc?: string;
};

export type Tour = {
  id: string;
  version: number;
  steps: Step[];
};

export const tours: Record<string, Tour> = {
  'feature-updates': {
    id: 'feature-updates',
    version: 2,
    steps: [
      {
        id: 'discover',
        intro: true,
        title: 'Discover new Tokens, Sponsor Listings & Earn Orderbook Fees',
        body: `Sponsor any token toward its Hyperliquid Spot listing and earn a perpetual share of Spot fees. Ownership updates dynamically as new sponsors join.

Once the target is met, Funnel instantly deploys the Spot market and HyperEVM pool.
  
Coming soon : Create listing campaigns and build a Spot war chest without bridging!`,
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/discover.webm',
          alt: 'Overview',
        },
        primaryCtaLabel: "LET'S GOOOOOOO!",
        badgeText: 'Funnel just updated!',
        brandLogoSrc: '/assets/images/funnelLogo.svg',
      },
      {
        id: 'swap',
        title: 'Swap',
        body: 'Smart-routed swaps across all HyperEVM DEXs for optimal execution.',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/swap2.mp4',
          alt: 'Swap',
        },
        previousUpdatesHref: '/changelog',
      },

      {
        id: 'pools',
        title: 'Pools',
        body: `Track performance, manage positions, and claim all fees instantly.

        Earn ~16% more fees in Support Pools, help tokens list on Hyperliquid Spot via Listing Pools, and LP into Hyperliquid-native tokens to activate their deflationary burn flywheel.
        `,
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/pools.webm',
          alt: 'Pools',
        },
        previousUpdatesHref: '/changelog',
      },

      {
        id: 'bridge',
        title: 'Bridge',
        body: "Bridge any token seamlessly from its home chain to Hyperliquid with 0 slippage and 0 fees — powered by Funnel's LayerZero integration.",
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/bridge.webm',
          alt: 'Swap',
        },
        previousUpdatesHref: '/changelog',
      },

      {
        id: 'points',
        title: 'EARN POINTS WHEN YOU TRADE, BRIDGE & LP ON FUNNEL',
        body: `A new era for our believers begins now. FUN Points are officially live. We're also rolling out Community Badges - ecosystem partnerships that unlock permanent point multipliers for all future rewards.`,
        media: {
          type: 'image',
          src: '/assets/images/featureUpdate/points.png',
          alt: 'Overview',
        },
        primaryCtaLabel: "LET'S GOOOOOOO!",
        previousUpdatesHref: '/changelog',
        badgeText: 'Funnel just updated!',
        brandLogoSrc: '/assets/images/funnelLogo.svg',
      },

      {
        id: 'referral',
        title: '3-Tier Referral Rewards',
        body: 'Get paid every time your network trades. 10% on Level 1, 2% on Level 2, 1% on Level 3 — uncapped, forever. Create your referral code now and start earning.',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/referral2.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },

      {
        id: 'trending',
        title: 'TRENDING',
        body: "See what's moving on the HyperEVM right now. Sort by volume, liquidity or trades and hit Instant Buy without opening a chart.",
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/trending.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },
      {
        id: 'search',
        title: 'Universal Search',
        body: 'Type a name, symbol or address. Instantly surface every pool on HyperEVM with live market cap, liquidity and 24h volume.',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/search.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },
      {
        id: 'deepdive',
        title: 'Deep-Dive Panel',
        body: 'Activity, Liquidity, Top Traders, Holders and Dev Token - serve up live tape, pool depth, whale ranks, holders spread and creator actions in a single click-through pane. Drill from raw fills to dev mints without ever leaving the chart.',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/deepDive.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },
      {
        id: 'bubblemaps',
        title: 'Bubble Maps',
        body: 'Visualize onchain connections. Uncover token ecosystems, wallet clusters, and hidden whales with interactive bubble maps.',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/bubbleMaps.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },

      {
        id: 'pnl',
        title: 'Real-Time PnL',
        body: 'Live realised and unrealised PnL, plus a rolling chart. Drill down by token or export the lot (CSV soon).',
        media: {
          type: 'video',
          src: '/assets/animations/featureUpdates/profile2.webm',
          alt: 'Pulse',
        },
        previousUpdatesHref: '/changelog',
      },
    ],
  },
};

export const getTour = (id: string) => tours[id];
