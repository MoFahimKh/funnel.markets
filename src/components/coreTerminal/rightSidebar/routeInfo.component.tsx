'use client';

import { useHyperliquidSpotLive } from '@/hooks/useHyperliquidSpot';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { Fuel, RefreshCcw } from 'lucide-react';
import msgpack from 'msgpack-lite';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

// ... (Existing Constants & DEX_LOGO_URLS - unchanged) ...
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';
const BRIDGE_DESTINATION = '0x2222222222222222222222222222222222222222';
const USDH_BRIDGE_DESTINATION = '0x2000000000000000000000000000000000000168';
const HYPEREVM_USDC = '0xb88339cb7199b77e23db6e890353e22632ba630f';

const DEX_LOGO_URLS: Record<string, string> = {
  hyperswap: 'https://liqd.ag/assets/dexes/hyperswap/hyperswap.jpg',
  hyperswapv3: 'https://liqd.ag/assets/dexes/hyperswap/hyperswap.jpg',
  hyperswapv4: 'https://liqd.ag/assets/dexes/hyperswap/hyperswap.jpg',
  hybra: 'https://liqd.ag/assets/dexes/hybra/hybra2.png',
  hybrav2: 'https://liqd.ag/assets/dexes/hybra/hybra2.png',
  hybrav3: 'https://liqd.ag/assets/dexes/hybra/hybra2.png',
  hybrav4: 'https://liqd.ag/assets/dexes/hybra/hybra2.png',
  laminar: 'https://liqd.ag/assets/dexes/laminar/laminar.png',
  laminarv2: 'https://liqd.ag/assets/dexes/laminar/laminar.png',
  laminarv3: 'https://liqd.ag/assets/dexes/laminar/laminar.png',
  kittenswap: 'https://liqd.ag/assets/dexes/kittenswap/kittenswap.png',
  kittenswapv3: 'https://liqd.ag/assets/dexes/kittenswap/kittenswap.png',
  kittenswapv4: 'https://liqd.ag/assets/dexes/kittenswap/kittenswap.png',
  liquidlaunch: 'https://liqd.ag/assets/dexes/liquidlaunch/liquidlaunch.svg',
  liquidcore: 'https://liqd.ag/assets/dexes/liquidlaunch/liquidlaunch.svg',
  hyperbrick: 'https://liqd.ag/assets/dexes/hyperbrick/hyperbrick.svg',
  valantis: 'https://liqd.ag/assets/dexes/valantis/valantis.svg',
  prjxv3: 'https://liqd.ag/assets/dexes/prjx/prjx.png',
  gliquid: 'https://icons.llamao.fi/icons/protocols/gliquid?w=48&h=48',
  gliquidv3: 'https://icons.llamao.fi/icons/protocols/gliquid?w=48&h=48',
  gliquidv4: 'https://icons.llamao.fi/icons/protocols/gliquid?w=48&h=48',
  ramses: 'https://liqd.ag/assets/dexes/ramses/ramses.svg',
  ramsesv3: 'https://liqd.ag/assets/dexes/ramses/ramses.svg',
  ramsesv4: 'https://liqd.ag/assets/dexes/ramses/ramses.svg',
  hypercat: 'https://liqd.ag/assets/dexes/hypercat/hypercat.svg',
  hxfinance: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Fhx-finance%2Fhx-finance.webp&w=1920&q=75',
  upheveal: 'https://liqd.ag/assets/dexes/upheaval/upheaval.svg',
  uphevealv3: 'https://liqd.ag/assets/dexes/upheaval/upheaval.svg',
  upheavalv3: 'https://liqd.ag/assets/dexes/upheaval/upheaval.svg',
  ultrasolid: 'https://liqd.ag/assets/dexes/ultrasolid/ultra-solid-cat-transparent.svg',
  ultrasolidv2: 'https://liqd.ag/assets/dexes/ultrasolid/ultra-solid-cat-transparent.svg',
  ultrasolidv3: 'https://liqd.ag/assets/dexes/ultrasolid/ultra-solid-cat-transparent.svg',
  curve: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Fcurve-finance%2Fcurve-finance.png&w=1920&q=75',
  funnel: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Ffunnel%2Ffunnel.png&w=1920&q=75',
  funnelv3: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Ffunnel%2Ffunnel.png&w=1920&q=75',
  hyperpie: 'https://liqd.ag/assets/dexes/hyperpie/hyperpie.png',
  nestexchange: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Fnest%2Fnest.png&w=1920&q=75',
  nestexchangev2: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Fnest%2Fnest.png&w=1920&q=75',
  nestexchangev3: 'https://liqd.ag/_next/image?url=%2Fassets%2Fdexes%2Fnest%2Fnest.png&w=1920&q=75',
};

// ... (Existing Helpers: normalizeDexKey, getDexLogo, splitProviderChain, getQuoteEvmAddress, RouteInfoCard) ...
const normalizeDexKey = (name: string) => name.replace(/[^a-z0-9]/gi, '').toLowerCase();

const getDexLogo = (name: string) => {
  const key = normalizeDexKey(name);
  return DEX_LOGO_URLS[key];
};

const splitProviderChain = (provider?: string) => {
  if (!provider) return [];
  return provider
    .split(/→|->/g)
    .map((segment) => segment.trim())
    .filter(Boolean);
};

function getQuoteEvmAddress(quoteSymbol: string, quoteToken: any) {
  if (quoteSymbol.toUpperCase() === 'USDC') return HYPEREVM_USDC;
  return quoteToken?.evmContract?.address;
}

type RouteVariant = 'best' | 'positive' | 'neutral' | 'negative';

const RouteInfoCard = ({
  amount,
  usdValue,
  gasFee,
  provider,
  variant,
  percentage,
  earnPoint,
  isSelected,
  onSelect,
}: any) => {
  const providerChain = splitProviderChain(provider);

  return (
    <div
      onClick={onSelect}
      className={twMerge(
        'rounded-default relative cursor-pointer border px-2 py-1.5 text-xs transition-all hover:border-white/20',
        variant === 'best' && 'border-[#00410e79] bg-[#00410e50]',
        variant === 'neutral' && 'border-[#2b2b2b] bg-[#0b1324]',
        isSelected && 'border-[#00FF26] bg-white/5 ring-1 ring-[#00FF26]/30',
      )}>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {amount && (
              <p className="text-[11px] font-bold text-white">
                {parseFloat(amount) < 0 ? amount : parseFloat(amount)?.toFixed(5)}
              </p>
            )}
            <p className="text-muted text-[10px] font-semibold capitalize">≈ {usdValue}</p>
          </div>
          <div className="flex items-center gap-2">
            {variant === 'best' && (
              <span className="rounded-default bg-[#00ff3756] px-2 py-0.5 text-[10px] font-bold text-[#00FF26]">
                BEST
              </span>
            )}
            {percentage && (
              <span
                className={twMerge(
                  'rounded-default px-2 py-0.5 text-[10px] font-bold',
                  percentage.startsWith('-') ? 'bg-[#7a0b0b51] text-[#FF0000]' : 'bg-[#00ff3756] text-[#00FF26]',
                )}>
                {percentage}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Fuel
              size={13}
              color="#727272"
            />
            <span className="text-muted text-[10px] font-semibold">{gasFee}</span>
          </div>
          <div className="flex items-center gap-1">
            {providerChain.length > 0 ? (
              providerChain.map((name: string, index: number) => {
                const logoSrc = getDexLogo(name);
                const displayName = name || 'Unknown';
                const logoNode = logoSrc ? (
                  <div
                    key={`${name}-${index}`}
                    className="group relative">
                    <img
                      src={logoSrc}
                      alt={`${displayName} logo`}
                      className="h-4 w-4 rounded-full border border-white/10 object-cover"
                    />
                    <span className="pointer-events-none absolute -top-5 right-0 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-semibold tracking-tight text-white uppercase opacity-0 transition-opacity group-hover:opacity-100">
                      {displayName}
                    </span>
                  </div>
                ) : (
                  <span
                    key={`${name}-${index}`}
                    className="text-muted text-[10px] font-semibold whitespace-nowrap">
                    {displayName}
                  </span>
                );

                return (
                  <div
                    key={`provider-${name}-${index}`}
                    className="flex items-center gap-1">
                    {index > 0 && <span className="text-xs text-white/40">→</span>}
                    {logoNode}
                  </div>
                );
              })
            ) : (
              <span className="text-muted text-[10px] font-semibold whitespace-nowrap">{provider}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RouteInfo = ({ selectedOption, authenticated, login, ticker, amountIn }: any) => {
  const marketData = useHyperliquidSpotLive(ticker);

  const marketDataRef = useRef(marketData);
  useEffect(() => {
    marketDataRef.current = marketData;
  }, [marketData]);

  const [liqdRoutes, setLiqdRoutes] = useState<any[]>([]);
  const [loadingLiqd, setLoadingLiqd] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const quote = (searchParams?.get('quote') || marketData?.quoteSymbol || 'USDC').toUpperCase();

  const quoteToken = marketData?.quoteToken;
  const quoteEvmAddress = useMemo(() => getQuoteEvmAddress(quote, quoteToken), [quote, quoteToken]);

  const { wallets } = useWallets();

  // ... (HL Constants: HL_L1_DOMAIN, HL_L1_TYPES) ...
  const HL_L1_DOMAIN = {
    name: 'Exchange',
    version: '1',
    chainId: 1337,
    verifyingContract: ethers.ZeroAddress,
  } as const;

  const HL_L1_TYPES = {
    Agent: [
      { name: 'source', type: 'string' },
      { name: 'connectionId', type: 'bytes32' },
    ],
  } as const;

  function u64be(n: number | bigint): Uint8Array {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setBigUint64(0, typeof n === 'bigint' ? n : BigInt(n), false);
    return new Uint8Array(buffer);
  }
  function quantizeToStep(value: number, step: number, mode: 'down' | 'up') {
    if (!step || step <= 0) return value;
    const q = value / step;
    const rounded = mode === 'up' ? Math.ceil(q) : Math.floor(q);
    return Number((rounded * step).toFixed(18));
  }
  function decimalsFromStep(step: number) {
    const s = step.toString();
    const i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }
  function addressToBytes(addr: string): Uint8Array {
    return ethers.getBytes(ethers.getAddress(addr));
  }
  function computeConnectionId(action: any, nonce: number, vaultAddress?: string | null, expiresAfter?: number | null) {
    // 1) msgpack(action)
    let data: any = msgpack.encode(action); // Uint8Array

    data = ethers.concat([data, u64be(nonce)]);
    if (!vaultAddress) {
      data = ethers.concat([data, Uint8Array.from([0x00])]);
    } else {
      data = ethers.concat([data, Uint8Array.from([0x01]), addressToBytes(vaultAddress)]);
    }
    if (expiresAfter != null) {
      data = ethers.concat([data, Uint8Array.from([0x00]), u64be(expiresAfter)]);
    }
    return ethers.keccak256(data);
  }

  const fetchLiqdRoutes = useCallback(async () => {
    const currentMarketData = marketDataRef.current;
    const mark = Number(currentMarketData?.mark);

    if (!currentMarketData?.address || !mark) {
      setLiqdRoutes([]);
      return;
    }

    if (!quoteEvmAddress) {
      setLiqdRoutes([]);
      return;
    }

    if (!amountIn || parseFloat(amountIn) <= 0) {
      setLiqdRoutes([]);
      return;
    }

    setLoadingLiqd(true);
    try {
      const baseAmt = parseFloat(amountIn);

      if (!Number.isFinite(baseAmt) || baseAmt <= 0) return;
      if (!Number.isFinite(mark) || mark <= 0) return;

      const inputAmount = selectedOption === 'BUY' ? baseAmt * mark : baseAmt;

      const inputToken = selectedOption === 'BUY' ? quoteEvmAddress : currentMarketData.address;
      const outputToken = selectedOption === 'BUY' ? currentMarketData.address : quoteEvmAddress;

      if (!inputToken || !outputToken) return;

      const [response, provider] = await Promise.all([
        fetch(
          `https://liqd.ag/api/swap/quote?inputToken=${inputToken}&outputToken=${outputToken}&amount=${inputAmount}&unwrapWHYPE=true`,
        ),
        new ethers.JsonRpcProvider('https://rpc.hyperliquid.xyz/evm'),
      ]);

      const data = await response.json();

      const feeData = await provider.getFeeData();
      const gasPrice = feeData.gasPrice ?? BigInt(100000000);

      if (data && data.success) {
        const hopSwaps = data.execution?.details?.hopSwaps || [];

        const hopsCount = hopSwaps.length || 1;
        const estimatedGasLimit = BigInt(150000 + hopsCount * 100000);

        const gasCostWei = gasPrice * estimatedGasLimit;
        const gasCostHype = ethers.formatEther(gasCostWei);

        const gasDisplay =
          parseFloat(gasCostHype) < 0.000001 ? '< 0.000001 HYPE' : `~${parseFloat(gasCostHype).toFixed(6)} HYPE`;

        const routePath = hopSwaps
          .map((hop: any) => hop[0]?.routerName)
          .filter(Boolean)
          .join(' → ');

        const amountOut = parseFloat(data.amountOut);

        setLiqdRoutes([
          {
            id: `liqd-${routePath}`,
            amount: `${amountOut.toFixed(6)} ${selectedOption === 'BUY' ? ticker : quote}`,
            usdValue:
              selectedOption === 'BUY'
                ? `$${(amountOut * mark).toFixed(2)}`
                : quote === 'USDH' || quote === 'USDT' || quote === 'USDC'
                  ? `$${amountOut.toFixed(2)}`
                  : `${amountOut.toFixed(2)} ${quote}`,
            gasFee: gasDisplay,
            provider: routePath || 'EVM Aggregator',
            percentage: `-${parseFloat(data.averagePriceImpact || '0').toFixed(2)}%`,
            netValue: selectedOption === 'BUY' ? amountOut * mark : amountOut,
            calldata: data.execution?.calldata,
            to: data.execution?.to,
            rawAmountIn: data.execution?.details?.amountIn,
          },
        ]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingLiqd(false);
    }
  }, [amountIn, ticker, selectedOption, quote, quoteEvmAddress]);

  useEffect(() => {
    if (!amountIn || parseFloat(amountIn) <= 0) return;
    const timer = setTimeout(() => fetchLiqdRoutes(), 500);
    return () => clearTimeout(timer);
  }, [fetchLiqdRoutes, amountIn, marketData?.address]);

  const hypercoreOutput = useMemo(() => {
    if (!amountIn || !marketData) return null;
    const baseAmt = parseFloat(amountIn);
    const mark = Number(marketData.mark);
    const feeMult = 0.999;
    if (!Number.isFinite(baseAmt) || baseAmt <= 0 || !Number.isFinite(mark) || mark <= 0) return null;

    const outBase = baseAmt * feeMult;
    const outQuote = baseAmt * mark * feeMult;

    const out = selectedOption === 'BUY' ? outBase : outQuote;

    return {
      id: 'hypercore',
      amount: `${selectedOption === 'BUY' ? outBase.toFixed(6) : outQuote.toFixed(4)} ${
        selectedOption === 'BUY' ? ticker : quote
      }`,
      usdValue: selectedOption === 'BUY' ? `$${(outBase * mark).toFixed(2)}` : `$${outQuote.toFixed(2)}`,
      netValue: selectedOption === 'BUY' ? outBase * mark : outQuote,
      provider: 'Hypercore',
      gasFee: '$0.00',
    };
  }, [amountIn, marketData, selectedOption, ticker, quote]);

  const allRoutes = useMemo(() => {
    const combined = [...liqdRoutes];
    if (hypercoreOutput) combined.push(hypercoreOutput);
    return combined
      .sort((a, b) => (b.netValue || 0) - (a.netValue || 0))
      .map((r, i) => ({ ...r, variant: i === 0 ? 'best' : ('neutral' as RouteVariant) }));
  }, [liqdRoutes, hypercoreOutput]);

  useEffect(() => {
    if (allRoutes.length > 0 && !selectedRouteId) setSelectedRouteId(allRoutes[0].id);
  }, [allRoutes, selectedRouteId]);

  // --- Helper Functions ---
  const bridgeToEvm = async (tokenString: string, amount: string, signer: any, quote?: string) => {
    const timestamp = Date.now();
    const domain = {
      name: 'HyperliquidSignTransaction',
      version: '1',
      chainId: 999,
      verifyingContract: ethers.ZeroAddress,
    };
    const types = {
      'HyperliquidTransaction:SendAsset': [
        { name: 'hyperliquidChain', type: 'string' },
        { name: 'destination', type: 'string' },
        { name: 'sourceDex', type: 'string' },
        { name: 'destinationDex', type: 'string' },
        { name: 'token', type: 'string' },
        { name: 'amount', type: 'string' },
        { name: 'fromSubAccount', type: 'string' },
        { name: 'nonce', type: 'uint64' },
      ],
    };
    const action = {
      hyperliquidChain: 'Mainnet',
      destination: quote === 'USDH' ? USDH_BRIDGE_DESTINATION : BRIDGE_DESTINATION,
      sourceDex: 'spot',
      destinationDex: 'spot',
      token: tokenString,
      amount: amount,
      fromSubAccount: '',
      nonce: timestamp,
    };
    const signatureHex = await signer.signTypedData(domain, types, action);
    const sig = ethers.Signature.from(signatureHex);
    const payload = {
      action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
      nonce: timestamp,
      signature: { r: sig.r, s: sig.s, v: sig.v },
      vaultAddress: null,
    };
    const res = await fetch(HL_EXCHANGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.status === 'err') throw new Error(result.response);
    return result;
  };

  const transferSpotToPerps = async (amount: string, signer: any, userAddress: string) => {
    const timestamp = Date.now();
    const domain = {
      name: 'HyperliquidSignTransaction',
      version: '1',
      chainId: 999,
      verifyingContract: ethers.ZeroAddress,
    };
    const types = {
      'HyperliquidTransaction:SendAsset': [
        { name: 'hyperliquidChain', type: 'string' },
        { name: 'destination', type: 'string' },
        { name: 'sourceDex', type: 'string' },
        { name: 'destinationDex', type: 'string' },
        { name: 'token', type: 'string' },
        { name: 'amount', type: 'string' },
        { name: 'fromSubAccount', type: 'string' },
        { name: 'nonce', type: 'uint64' },
      ],
    };
    const action = {
      hyperliquidChain: 'Mainnet',
      destination: userAddress, // Self transfer
      sourceDex: 'spot',
      destinationDex: '', // To Perps (empty string)
      token: 'USDC:0x6d1e7cde53ba9467b783cb7c530ce054', // USDC
      amount: amount,
      fromSubAccount: '',
      nonce: timestamp,
    };
    const signatureHex = await signer.signTypedData(domain, types, action);
    const sig = ethers.Signature.from(signatureHex);
    const payload = {
      action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
      nonce: timestamp,
      signature: { r: sig.r, s: sig.s, v: sig.v },
    };
    const res = await fetch(HL_EXCHANGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.status === 'err') throw new Error(result.response);
    return result;
  };

  const transferPerpsToBridge = async (amount: string, signer: any) => {
    const timestamp = Date.now();
    const domain = {
      name: 'HyperliquidSignTransaction',
      version: '1',
      chainId: 999,
      verifyingContract: ethers.ZeroAddress,
    };
    const types = {
      'HyperliquidTransaction:SendAsset': [
        { name: 'hyperliquidChain', type: 'string' },
        { name: 'destination', type: 'string' },
        { name: 'sourceDex', type: 'string' },
        { name: 'destinationDex', type: 'string' },
        { name: 'token', type: 'string' },
        { name: 'amount', type: 'string' },
        { name: 'fromSubAccount', type: 'string' },
        { name: 'nonce', type: 'uint64' },
      ],
    };
    const action = {
      hyperliquidChain: 'Mainnet',
      destination: '0x2000000000000000000000000000000000000000', // HyperEVM Bridge for USDC
      sourceDex: '', // From Perps
      destinationDex: 'spot',
      token: 'USDC',
      amount: amount,
      fromSubAccount: '',
      nonce: timestamp,
    };
    const signatureHex = await signer.signTypedData(domain, types, action);
    const sig = ethers.Signature.from(signatureHex);
    const payload = {
      action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
      nonce: timestamp,
      signature: { r: sig.r, s: sig.s, v: sig.v },
    };
    const res = await fetch(HL_EXCHANGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.status === 'err') throw new Error(result.response);
    return result;
  };

  function lotStepFromSzDecimals(szDecimals: number) {
    return Math.pow(10, -szDecimals);
  }
  function quantizeDown(value: number, step: number) {
    if (!step || step <= 0) return value;
    return Math.floor(value / step) * step;
  }
  function formatSize(value: number, szDecimals: number) {
    return trimZeros(value.toFixed(szDecimals));
  }
  function trimZeros(x: string) {
    if (!x.includes('.')) return x;
    return x.replace(/\.?0+$/, '').replace(/\.$/, '');
  }
  function toBridgeTokenString(sym: string, tokenId?: string | null) {
    if (!tokenId) throw new Error(`Missing tokenId for ${sym}`);
    return `${sym}:${tokenId}`;
  }

  const ensureEvmAllowance = async (
    tokenAddress: string,
    spenderAddress: string,
    amount: bigint,
    signer: ethers.Signer,
    userAddress: string,
  ) => {
    if (!tokenAddress || tokenAddress === ethers.ZeroAddress) return;

    const erc20Abi = [
      'function allowance(address owner, address spender) view returns (uint256)',
      'function approve(address spender, uint256 amount) returns (bool)',
    ];
    const tokenContract = new ethers.Contract(tokenAddress, erc20Abi, signer);

    try {
      const currentAllowance = await tokenContract.allowance(userAddress, spenderAddress);

      if (currentAllowance < amount) {
        toast.loading('Approving token for swap...', { id: 'swap-toast' });
        const tx = await tokenContract.approve(spenderAddress, ethers.MaxUint256);
        await tx.wait();
        toast.success('Approval Confirmed!', { id: 'swap-toast' });
      }
    } catch (e) {
      console.error(e);
      throw new Error('Failed to approve token');
    }
  };

  const handleExecuteOrder = async () => {
    const route = allRoutes.find((r) => r.id === selectedRouteId);
    if (!route || !amountIn || !marketData) return;

    setIsExecuting(true);
    const wallet = wallets[0];
    const userAddress = wallet?.address;
    const TOAST_ID = 'swap-toast';

    try {
      const provider = await wallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      if (route.id === 'hypercore') {
        const timestamp = Date.now();
        const agent = ethers.Wallet.createRandom();
        const agentAddress = ethers.getAddress(agent.address);
        const approvalNonce = timestamp;

        const approveDomain = {
          name: 'HyperliquidSignTransaction',
          version: '1',
          chainId: 999,
          verifyingContract: ethers.ZeroAddress,
        };
        const approveTypes = {
          'HyperliquidTransaction:ApproveAgent': [
            { name: 'hyperliquidChain', type: 'string' },
            { name: 'agentAddress', type: 'address' },
            { name: 'agentName', type: 'string' },
            { name: 'nonce', type: 'uint64' },
          ],
        };
        const approveAction = { hyperliquidChain: 'Mainnet', agentAddress, agentName: 'Funnel', nonce: approvalNonce };

        const approveSignatureHex = await signer.signTypedData(
          approveDomain as any,
          approveTypes as any,
          approveAction as any,
        );
        const approveSig = ethers.Signature.from(approveSignatureHex);
        const approveRes = await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { ...approveAction, signatureChainId: '0x3e7', type: 'approveAgent' },
            nonce: approvalNonce,
            signature: { r: approveSig.r, s: approveSig.s, v: approveSig.v },
            vaultAddress: null,
          }),
        });
        const approveResult = await approveRes.json();
        if (approveResult.status === 'err' && !String(approveResult.response || '').includes('already approved'))
          throw new Error(`Approval Failed: ${approveResult.response}`);

        await new Promise((resolve) => setTimeout(resolve, 1000));

        const orderNonce = timestamp + 1000;
        let assetIndex =
          typeof marketData.pairId === 'string' ? parseInt(marketData.pairId.replace('@', ''), 10) : marketData.pairId;
        if (assetIndex < 10000) assetIndex += 10000;

        const isBuy = selectedOption === 'BUY';
        const currentMark = Number(marketData?.mark);
        const tick = Number(marketData.tickSize ?? 0.01);
        const rawPrice = isBuy ? currentMark * 1.05 : currentMark * 0.95;
        const px = quantizeToStep(rawPrice, tick, isBuy ? 'up' : 'down');

        const pxDp = decimalsFromStep(tick);
        const priceFmt = trimZeros(px.toFixed(pxDp));
        const szDecimals = Number(marketData.szDecimals ?? 0);
        const step = lotStepFromSzDecimals(szDecimals);
        const rawBaseSize = Number(amountIn);
        const baseSize = quantizeDown(rawBaseSize, step);

        if (baseSize <= 0) throw new Error(`Order size is too small. Minimum is ${step} ${ticker}`);
        const sizeFmt = formatSize(baseSize, szDecimals);
        const expiresAfter = null;

        const orderAction = {
          type: 'order',
          orders: [
            { a: assetIndex, b: isBuy, p: trimZeros(priceFmt), s: sizeFmt, r: false, t: { limit: { tif: 'Gtc' } } },
          ],
          grouping: 'na',
        };
        const connectionId = computeConnectionId(orderAction, orderNonce, null, expiresAfter);
        const orderMessage = { source: 'a', connectionId };

        const sigHex = await agent.signTypedData(HL_L1_DOMAIN as any, HL_L1_TYPES as any, orderMessage as any);
        const sig = ethers.Signature.from(sigHex);

        const orderRes = await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: orderAction,
            nonce: orderNonce,
            signature: { r: sig.r, s: sig.s, v: sig.v },
            vaultAddress: null,
            ...(expiresAfter != null ? { expiresAfter } : {}),
          }),
        });
        const orderResult = await orderRes.json();
        if (orderResult.status === 'err') throw new Error(orderResult.response);
        const status = orderResult.response?.data?.statuses?.[0];
        if (status?.error) throw new Error(status.error);

        toast.success('Hyperliquid Order Placed!');
      } else {
        const baseAmt = Number(amountIn);
        const mark = Number(marketData?.mark);
        const evmDecimals = marketData.szDecimals || 18;

        if (!route.to || !route.calldata) throw new Error('Invalid EVM route data');

        if (selectedOption === 'BUY') {
          const buyAmountQuote = (baseAmt * mark).toFixed(6);

          if (quote === 'USDC') {
            toast.loading('Transferring Spot USDC to Perps...', { id: TOAST_ID });
            await transferSpotToPerps(buyAmountQuote, signer, userAddress);

            toast.loading('Bridging Perps USDC to HyperEVM...', { id: TOAST_ID });
            await transferPerpsToBridge(buyAmountQuote, signer);

            toast.loading('Please wait while we confirm USDC on HyperEVM', { id: TOAST_ID, duration: 100000 });
            await new Promise((r) => setTimeout(r, 100000));
          } else {
            toast.loading(`Bridging ${quote} to HyperEVM...`, { id: TOAST_ID });
            const tokenBridgeString = toBridgeTokenString(quote, marketData?.quoteToken?.tokenId);
            await bridgeToEvm(tokenBridgeString, buyAmountQuote, signer, quote);

            toast.loading('Bridge Success! Waiting for indexer...', { id: TOAST_ID });
            await new Promise((r) => setTimeout(r, 3000));
          }

          if (quoteEvmAddress) {
            const amountWei = ethers.parseUnits(buyAmountQuote, 6);
            await ensureEvmAllowance(quoteEvmAddress, route.to, amountWei, signer, userAddress);
          }

          toast.loading('Executing EVM Swap...', { id: TOAST_ID });
          const tx = await signer.sendTransaction({ to: route.to, data: route.calldata, value: 0 });
          const receipt = await tx.wait();
          if (receipt?.status === 1) toast.success('Bridged & Swapped Successfully!');
          else throw new Error('EVM Swap Reverted');
        } else {
          const isNativeHype = ticker === 'HYPE';
          const isUSDC = ticker === 'USDC';

          const evmDecimals = isNativeHype ? 18 : 6;

          if (!route.rawAmountIn) throw new Error('Invalid route data: missing amount');
          const amountWei = BigInt(route.rawAmountIn);

          const bridgeAmount = ethers.formatUnits(amountWei, evmDecimals);

          toast.loading(`Bridging ${bridgeAmount} ${ticker} to HyperEVM...`, { id: TOAST_ID });
          const tokenBridgeString = toBridgeTokenString(ticker, marketData?.tokenId);

          await bridgeToEvm(tokenBridgeString, bridgeAmount, signer);

          toast.loading('Bridge Success! Waiting for indexer...', { id: TOAST_ID });
          await new Promise((r) => setTimeout(r, 3000));

          const tokenEvmAddress = marketData.address;

          if (!isNativeHype && tokenEvmAddress) {
            await ensureEvmAllowance(tokenEvmAddress, route.to, amountWei, signer, userAddress);
          }

          toast.loading('Executing EVM Swap...', { id: TOAST_ID });
          const tx = await signer.sendTransaction({
            to: route.to,
            data: route.calldata,
            value: isNativeHype ? amountWei : 0,
          });

          const receipt = await tx.wait();
          if (receipt?.status === 1) toast.success('Swap & Bridge Complete!', { id: TOAST_ID });
          else throw new Error('EVM Transaction Reverted');
        }
      }
    } catch (e: any) {
      console.error('Execution Error:', e);
      toast.dismiss(TOAST_ID);
      if (e?.code === 'ACTION_REJECTED') toast.error('Transaction rejected by user');
      else toast.error(e.message || 'Trade failed. Please try again.');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="border-default border-b px-1.5 py-2">
      <div className="mb-2.5 flex items-start justify-between">
        <div>
          <p className="mb-1 text-sm font-bold tracking-tight text-white">Swap Routes</p>
          <p className="text-muted text-[10px] leading-tight font-medium">
            Comparing Hypercore vs HyperEVM Dex Routes <br />
            For Best Price
          </p>
        </div>
        <RefreshCcw
          onClick={fetchLiqdRoutes}
          color="#727272"
          className={twMerge('mt-1 mr-2 cursor-pointer', loadingLiqd && 'animate-spin')}
          size={14}
        />
      </div>
      <div className="mb-2.5 space-y-1.5">
        {!amountIn || parseFloat(amountIn) <= 0 ? (
          <p className="py-4 text-center text-[10px] font-bold text-gray-500 uppercase">Enter amount</p>
        ) : (
          allRoutes.map((r) => (
            <RouteInfoCard
              key={r.id}
              {...r}
              isSelected={selectedRouteId === r.id}
              onSelect={() => setSelectedRouteId(r.id)}
            />
          ))
        )}
      </div>
      <ActionButton
        authenticated={authenticated}
        selectedOption={selectedOption}
        selectedRouteId={selectedRouteId}
        login={login}
        onExecute={handleExecuteOrder}
        isExecuting={isExecuting}
      />
    </div>
  );
};

const ActionButton = ({ authenticated, selectedOption, login, selectedRouteId, onExecute, isExecuting }: any) => {
  if (!authenticated)
    return (
      <button
        onClick={login}
        className="rounded-default w-full bg-white py-2.5 text-xs font-bold text-black uppercase">
        Connect Wallet
      </button>
    );
  const isBuy = selectedOption === 'BUY';
  return (
    <button
      disabled={isExecuting}
      onClick={onExecute}
      className={twMerge(
        'rounded-default w-full py-2.5 text-xs font-bold uppercase transition-all active:scale-[0.98]',
        isBuy ? 'bg-[#00FF26] text-black' : 'bg-[#FF0000] text-white',
      )}>
      {isExecuting ? 'Processing...' : isBuy ? `Confirm Buy` : `Confirm Sell`}
    </button>
  );
};
