import type { SwapToken } from '@/app/(pages)/swap/page';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { LIQUID_SWAP_TOKENS_API } from '@/constants/swapPage';
import useIsMobile from '@/hooks/useIsMobile';
import { funnelClient } from '@/lib/apolloClient';
import { formatPriceWithSubscriptNew } from '@/utils/formatNumbers';
import { gql, useQuery } from '@apollo/client';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Search, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';

interface TokenModalProps {
  isLiquidSwapEnable: boolean;
  isOpen: boolean;
  onClose: () => void;
  onTokenSelect: (token: SwapToken) => void;
  excludeIds?: string[];
}

const GET_POOL_TOKENS = gql`
  query PoolTokens {
    Pool(limit: 200, order_by: { totalValueLockedUSD: desc }) {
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
`;

type Row = {
  id: string; // 'native' for HYPE, or 0x… for ERC20
  name: string;
  symbol: string;
  image: string | null;
  decimals?: number;
  isFavorite?: boolean;
};

const cleanAddress = (addr: string) => (addr.includes('-') ? addr.split('-')[1] : addr);

const ERC20_ABI = ['function balanceOf(address) view returns (uint256)'] as const;

const HYPE_ROW: Row = {
  id: 'native',
  name: 'HYPE',
  symbol: 'HYPE',
  image: null,
  decimals: 18,
  isFavorite: true,
};

export const TokenModal = ({
  isLiquidSwapEnable,
  isOpen,
  onClose,
  onTokenSelect,
  excludeIds = [],
}: TokenModalProps) => {
  const { data } = useQuery(GET_POOL_TOKENS, {
    client: funnelClient,
    fetchPolicy: 'cache-first',
    skip: isLiquidSwapEnable,
  });

  const { wallets } = useWallets();
  const activeWallet = wallets?.[0] ?? null;

  const [searchTerm, setSearchTerm] = useState('');
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [balances, setBalances] = useState<Record<string, string>>({});
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [liquidSwapTokens, setLiquidSwapTokens] = useState<Row[]>([]);
  const [loadingLiquidTokens, setLoadingLiquidTokens] = useState(false);

  const isMobile = useIsMobile();

  const excluded = useMemo(() => new Set(excludeIds.map((x) => x.toLowerCase())), [excludeIds]);

  // 1. Process Envio Pool tokens
  const poolTokens: Row[] = useMemo(() => {
    const map = new Map<string, Row>();
    const pools = data?.Pool ?? []; // Capitalized Pool for Envio

    for (const p of pools) {
      const t0 = p.token0,
        t1 = p.token1;
      if (t0?.id) {
        map.set(t0.id.toLowerCase(), {
          id: t0.id,
          name: t0.symbol,
          symbol: t0.symbol,
          image: null,
          decimals: Number(t0.decimals ?? 18),
        });
      }
      if (t1?.id) {
        map.set(t1.id.toLowerCase(), {
          id: t1.id,
          name: t1.symbol,
          symbol: t1.symbol,
          image: null,
          decimals: Number(t1.decimals ?? 18),
        });
      }
    }
    return Array.from(map.values());
  }, [data]);

  // 2. Combine and inject HYPE
  const tokens: Row[] = useMemo(() => {
    let baseList = isLiquidSwapEnable ? liquidSwapTokens : poolTokens;

    // Filter out excluded IDs
    const filteredList = baseList.filter((r) => !excluded.has(r.id.toLowerCase()));

    // Always ensure HYPE is at the top if not excluded
    if (!excluded.has('native')) {
      return [HYPE_ROW, ...filteredList];
    }

    return filteredList;
  }, [isLiquidSwapEnable, liquidSwapTokens, poolTokens, excluded]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return tokens;
    return tokens.filter(
      (t) => t.symbol?.toLowerCase().includes(q) || t.name?.toLowerCase().includes(q) || t.id.toLowerCase() === q,
    );
  }, [tokens, searchTerm]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    (async () => {
      if (!isLiquidSwapEnable) {
        setLiquidSwapTokens([]);
        setLoadingLiquidTokens(false);
        return;
      }

      try {
        setLoadingLiquidTokens(true);
        const params = new URLSearchParams();
        const q = searchTerm.trim();
        if (q) {
          params.set('search', q);
        }
        const query = params.toString();
        const res = await fetch(`${LIQUID_SWAP_TOKENS_API}${query ? `?${query}` : ''}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch tokens: ${res.statusText}`);
        }

        const json = await res.json();
        if (cancelled) return;

        const rows: Row[] = Array.isArray(json)
          ? json
              .map((t: any) => {
                if (!t?.address) return null;
                const address = String(t.address).toLowerCase();
                return {
                  id: address,
                  name: t.name ?? t.symbol ?? address,
                  symbol: t.symbol ?? t.name ?? '',
                  image: null,
                  decimals: Number(t.decimals ?? 18),
                  isFavorite: false,
                } as Row;
              })
              .filter((r): r is Row => !!r && !excluded.has(r.id.toLowerCase()))
          : [];

        setLiquidSwapTokens(rows);
      } catch {
        if (!cancelled) {
          setLiquidSwapTokens([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingLiquidTokens(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isLiquidSwapEnable, searchTerm, excluded]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoadingBalances(true);
        setBalances({});
        if (!activeWallet?.address || !tokens.length) {
          setLoadingBalances(false);
          return;
        }
        const eip1193 = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193);
        const user = activeWallet.address;

        const addrToDecimals = new Map<string, number>();
        tokens.forEach((t) => {
          addrToDecimals.set(t.id.toLowerCase(), t.decimals ?? 18);
        });

        const BATCH = 20;
        const chunks: Row[][] = [];
        for (let i = 0; i < tokens.length; i += BATCH) {
          chunks.push(tokens.slice(i, i + BATCH));
        }

        for (const chunk of chunks) {
          if (cancelled) return;
          const next: Record<string, string> = {};

          const promises = chunk.map(async (t) => {
            try {
              if (t.id === 'native') {
                const raw = await provider.getBalance(user);
                next[t.id] = ethers.formatUnits(raw, 18);
                return;
              }
              const erc = new ethers.Contract(cleanAddress(t.id), ERC20_ABI, provider);
              const raw: bigint = await erc.balanceOf(user);
              const dec = addrToDecimals.get(t.id.toLowerCase()) ?? 18;
              const formatted = ethers.formatUnits(raw, dec);
              next[t.id.toLowerCase()] = formatted;
            } catch {
              next[t.id.toLowerCase()] = '0';
            }
          });

          await Promise.allSettled(promises);
          if (cancelled) return;
          setBalances((prev) => ({ ...prev, ...next }));
        }
      } finally {
        if (!cancelled) setLoadingBalances(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeWallet?.address, tokens]);

  const handlePick = (t: Row) => {
    const picked: SwapToken = {
      id: t.id as unknown as any,
      name: t.name,
      symbol: t.symbol,
      image: t.image ?? '',
      address: t.id, // 'native' for HYPE, or 0x… for ERC20
      decimals: t.decimals ?? 18,
    };
    onTokenSelect(picked);
    onClose();
  };

  const handleClickOutside = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.target === e.currentTarget) onClose();
  };

  const drawerVariants = {
    hidden: { y: '100%' },
    visible: { y: 0 },
    exit: { y: '100%' },
  };

  const modalVariants = {
    hidden: { scale: 0.9, opacity: 0 },
    visible: { scale: 1, opacity: 1 },
    exit: { scale: 0.9, opacity: 0 },
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClickOutside}
            className={twMerge(
              'fixed inset-0 z-50 flex justify-center bg-black/50 backdrop-blur-sm md:items-center',
              isMobile ? 'items-end' : 'items-center',
            )}>
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={isMobile ? drawerVariants.visible : modalVariants.visible}
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              className={`border-default border bg-[#0D0D0F] ${
                isMobile ? 'pb-safe max-h-[70vh] w-full rounded-t-xl' : 'mx-4 w-[28rem] rounded-md'
              }`}>
              <div className="border-default flex items-center justify-between border-b px-4 py-3 md:px-8">
                <div className="flex items-center gap-2">
                  {!isMobile && (
                    <ArrowLeft
                      size={16}
                      strokeWidth={2}
                      onClick={onClose}
                      className="cursor-pointer text-white"
                    />
                  )}
                  <h2 className="text-sm font-bold text-white uppercase md:text-base">Select a token</h2>
                </div>
                {isMobile && (
                  <button
                    onClick={onClose}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                    <X
                      size={18}
                      className="text-white"
                    />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-4 px-4 pt-6 pb-4 md:px-8">
                <div className="rounded-default flex h-8 items-center justify-between bg-[#1B1B1B] px-3">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-full w-full bg-transparent text-sm font-medium text-white outline-none placeholder:text-[#727272] placeholder:capitalize"
                    placeholder="Search by name or paste address"
                  />
                  <Search
                    size={14}
                    color="#727272"
                  />
                </div>

                <div
                  className={twMerge(
                    'invisible-scroll w-full space-y-2 overflow-x-hidden overflow-y-scroll',
                    isMobile ? 'max-h-[calc(70vh-140px)]' : 'max-h-[40vh]',
                  )}>
                  {filtered.map((t) => {
                    const key = t.id.toLowerCase();
                    const balRaw = t.id === 'native' ? balances['native'] : balances[key];
                    const display = activeWallet?.address
                      ? loadingBalances && balRaw === undefined
                        ? '…'
                        : formatPriceWithSubscriptNew(balRaw, '0.00')
                      : '—';

                    return (
                      <motion.div
                        key={t.id}
                        onClick={() => handlePick(t)}
                        className="flex cursor-pointer items-center justify-between overflow-hidden rounded-md bg-[#1B1B1B] px-3 py-2 transition-colors duration-200 hover:bg-[#2B2B2B]"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}>
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full">
                            <TokenIcon
                              src={t.image}
                              symbol={t.symbol}
                            />
                          </div>
                          <div className="flex flex-col">
                            <p className="text-sm font-semibold text-white">{t.name}</p>
                            <p className="text-muted text-sm font-medium">{t.symbol}</p>
                          </div>
                        </div>

                        <div className="text-muted text-right text-sm font-medium">{display}</div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
