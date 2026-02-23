import { Position } from '@/app/(pages)/pools/page';

export const tokenData = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  name: `TOKEN ${String.fromCharCode(65 + (i % 26))}${
    Math.floor(i / 26) || ''
  }`, // Generates TOKEN A, TOKEN B,... TOKEN AA etc.
  logo: `/assets/icons/tokens/unknown.svg`, // Unique placeholder logos
  gmeds: `${Math.floor(Math.random() * 100) + 50} GMEDS...`,
  value_usd: `$${(Math.random() * 10).toFixed(2)}`,
  value_other: `$${(Math.random() * 10 + 1).toFixed(2)}K`,
}));

export const footerItems = [
  // {
  //   id: 'snipe',
  //   icon: '/assets/icons/footer/target.svg',
  //   label: 'SNIPE NEW',
  // },
  {
    id: 'holding',
    icon: '/assets/icons/footer/holding.svg',
    label: 'HOLDING',
  },
  {
    id: 'pnl',
    icon: '/assets/icons/footer/pnl.svg',
    label: 'PNL',
  },
];

export const rightItems = [
  {
    id: 'docs',
    icon: '/assets/icons/footer/docs.svg',
    link: 'https://docs.funnel.markets/',
  },
  {
    id: 'x',
    icon: '/assets/icons/footer/x.svg',
    link: 'https://x.com/funnel_markets',
  },
  {
    id: 'telegram',
    icon: '/assets/icons/footer/telegram.svg',
    link: 'https://t.me/funnelmarkets',
  },
];

type Activity = {
  time: string;
  type: 'BUY' | 'SELL';
  usdValue: number;
  tokenAmount: number;
  price: number;
  userAddress: string;
  txHash: string;
};

export const mockActivityData: Activity[] = [
  {
    time: '1s',
    type: 'SELL',
    usdValue: 0.2314,
    tokenAmount: 325.22,
    price: 0.013232,
    userAddress: '0232...1320',
    txHash: '$25',
  },
  {
    time: '2s',
    type: 'BUY',
    usdValue: 0.589,
    tokenAmount: 500.0,
    price: 0.01325,
    userAddress: '0xAB...CDEF',
    txHash: '$30',
  },
  {
    time: '5s',
    type: 'SELL',
    usdValue: 1.123,
    tokenAmount: 105.1,
    price: 0.0132,
    userAddress: '0123...ABCD',
    txHash: '$15',
  },
  {
    time: '10s',
    type: 'BUY',
    usdValue: 0.0987,
    tokenAmount: 75.5,
    price: 0.013255,
    userAddress: '0xFG...HIJK',
    txHash: '$5',
  },
  {
    time: '12s',
    type: 'SELL',
    usdValue: 0.675,
    tokenAmount: 450.0,
    price: 0.0131,
    userAddress: '0987...ZYXW',
    txHash: '$28',
  },
];

export const sampleTokens = [
  {
    id: 1,
    name: 'Ethereum',
    symbol: 'ETH',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: true,
  },
  {
    id: 2,
    name: 'USD Tether',
    symbol: 'USDT',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: false,
  },
  {
    id: 3,
    name: 'USD Coin',
    symbol: 'USDC',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: true,
  },
  {
    id: 4,
    name: 'Dai',
    symbol: 'DAI',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: false,
  },
  {
    id: 5,
    name: 'Wrapped Bitcoin',
    symbol: 'WBTC',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: false,
  },
  {
    id: 6,
    name: 'Buddy',
    symbol: 'BUDDY',
    image: '/assets/icons/tokens/buddy.jpeg',
    isFavorite: false,
  },
];

export const feeTiers: any = [
  {
    id: '9',
    fee: 0.0001,
    subtitle: 'Best for very stable pairs',
    tvl: '60.7%',
    apr: '0.5%',
  },
  {
    id: '8',
    fee: 0.0005,
    subtitle: 'Best for stable pairs',
    tvl: '77.8%',
  },
  {
    id: '7',
    fee: 0.003,
    subtitle: 'The % you will earn in fees',
    tvl: '80.2%',
    apr: '3.8%',
    badge: 'Highest TVL',
  },
  {
    id: '6',
    fee: 0.005,
    subtitle: 'The % you will earn in fees',
    tvl: '60.7%',
    apr: '4.13%',
  },
  {
    id: '5',
    fee: 0.006,
    subtitle: 'The % you will earn in fees',
    tvl: '60.7%',
  },
  {
    id: '4',
    fee: 0.03,
    subtitle: 'The % you will earn in fees',
    tvl: '60.7%',
  },
  {
    id: '3',
    fee: 0.3,
    subtitle: 'The % you will earn in fees',
    tvl: '60.7%',
  },
  {
    id: '2',
    fee: 0.05,
    subtitle: 'The % you will earn in fees',
    tvl: '60.7%',
  },
  {
    id: '1',
    fee: 0.1,
    subtitle: 'Best for exotic pairs',
    tvl: '33.6%',
  },
  {
    id: '10',
    fee: 0.01,
    subtitle: 'Best for exotic pairs',
    tvl: '33.6%',
  },
];

export const mockPositions: Position[] = [
  {
    id: '1',
    pair: 'USDT/ETH',
    version: 'v3',
    feeTier: '0.3%',
    status: 'OUT OF RANGE',
    positionValue: '$0.100',
    fees: '$0.00',
    apr: '5.4%',
    min: '2,552.96 USDC/ETH',
    max: '3,149.5 USDC/ETH',
    icons: [
      '/assets/icons/tokens/buddy.jpeg',
      '/assets/icons/tokens/usdhl.png',
    ],
  },
  {
    id: '2',
    pair: 'USDT/ETH',
    version: 'v3',
    feeTier: '0.3%',
    status: 'OUT OF RANGE',
    positionValue: '$0.100',
    fees: '$0.00',
    apr: '5.4%',
    min: '2,552.96 USDC/ETH',
    max: '3,149.5 USDC/ETH',
    icons: [
      '/assets/icons/tokens/buddy.jpeg',
      '/assets/icons/tokens/usdhl.png',
    ],
  },
];
