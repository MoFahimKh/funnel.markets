import { Position } from '@/app/(pages)/pools/page';
import { formatTokenValue } from '@/utils/formatNumbers';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { useMemo } from 'react';
import { ClientPortal } from '../common/ClientPortal';
import { TokenIcon } from '../common/tokenIcon.component';

const ClaimAllModal = ({
  isOpen,
  onClose,
  positions,
  feesMap,
  claimableIds,
  handleClaimAllOneTx,
  claiming,
}: {
  isOpen: boolean;
  onClose: () => void;
  positions: Position[];
  feesMap: Record<string, number>;
  claimableIds: string[];
  handleClaimAllOneTx: () => Promise<void | string | number | undefined>;
  claiming: boolean;
}) => {
  const claimablePositions = useMemo(() => {
    return positions.filter((p) => claimableIds.includes(p.id));
  }, [positions, claimableIds]);

  const aggregatedFees = useMemo(() => {
    const tokenFees = new Map<
      string,
      {
        symbol: string;
        totalUsd: number;
        token0Symbol?: string;
        token1Symbol?: string;
      }
    >();

    claimablePositions.forEach((pos) => {
      const feeUsd = feesMap[pos.id] || 0;
      if (feeUsd <= 0) return;

      const pairSymbol = pos.pair;
      const existing = tokenFees.get(pairSymbol) || {
        symbol: pairSymbol,
        totalUsd: 0,
        token0Symbol: pos.token0Symbol,
        token1Symbol: pos.token1Symbol,
      };
      existing.totalUsd += feeUsd;
      tokenFees.set(pairSymbol, existing);
    });

    return Array.from(tokenFees.values()).sort((a, b) => b.totalUsd - a.totalUsd);
  }, [claimablePositions, feesMap]);

  const totalFees = useMemo(() => {
    return claimablePositions.reduce((sum, pos) => sum + (feesMap[pos.id] || 0), 0);
  }, [claimablePositions, feesMap]);

  const onClaim = async () => {
    await handleClaimAllOneTx();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ ease: 'easeInOut' }}
            className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm md:items-center md:justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}>
            <div className="main-bg border-default rounded-default w-md border p-4">
              <div
                onClick={onClose}
                className="mb-6 flex items-center justify-between">
                <ChevronLeft
                  size={18}
                  className="cursor-pointer"
                />
                <h2 className="text-lg font-semibold">Claim All Fees</h2>
                <div />
              </div>

              <div className="border-default overflow-hidden rounded-xl border">
                {aggregatedFees.map((token, idx) => {
                  return (
                    <div
                      key={token.symbol}
                      className={`grid grid-cols-[1fr_auto] bg-[#2b2b2bbb] p-4 ${
                        idx > 0 ? 'border-default border-t' : ''
                      }`}>
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-4 sm:-space-x-3">
                          <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full sm:h-9 sm:w-9">
                            <TokenIcon
                              src={null}
                              symbol={token.token0Symbol}
                            />
                          </div>
                          <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full sm:h-9 sm:w-9">
                            <TokenIcon
                              src={null}
                              symbol={token.token1Symbol}
                            />
                          </div>
                        </div>
                        <div className="font-semibold text-white">{token.symbol}</div>
                      </div>
                      <div className="text-right font-medium text-white">
                        <span className="text-muted text-sm font-semibold">
                          {token.totalUsd < 0.00001 ? '<0.0001' : formatTokenValue(token.totalUsd, '$0.00', 5)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 text-right text-sm text-white/70">
                Total ≈ <span className="font-semibold text-white">${formatTokenValue(totalFees, '$0.00', 5)}</span>
              </div>

              <div className="mt-4 text-center text-xs text-white/50">
                Claiming fees from {claimablePositions.length} position
                {claimablePositions.length !== 1 ? 's' : ''}
              </div>

              <div className="mt-3">
                <button
                  onClick={onClaim}
                  disabled={claiming || claimablePositions.length === 0}
                  className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-zinc-900 transition-all hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50">
                  {claiming ? 'Claiming…' : claimablePositions.length > 0 ? 'Claim All Fees' : 'Nothing to claim'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};

export default ClaimAllModal;
