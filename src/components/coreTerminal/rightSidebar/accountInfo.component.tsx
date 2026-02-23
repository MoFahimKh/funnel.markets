'use client';

import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { useAccountState } from '@/hooks/useAccountState';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useMemo, useState } from 'react';
import DepositModal from './depositModal.component';
import { PerpsExchangeModal } from './perpsExchangeModal.component';
import WithdrawModal from './withDrawModal.component';

export const AccountInfo = () => {
  const [perpsExchangeModal, setPerpsExchangeModal] = useState(false);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [depositModal, setDepositModal] = useState(false);
  const { authenticated } = usePrivy();

  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';

  const { spotValue, coreValue, evmValue, totalEquity, isLoading } = useAccountState(evmAddress);

  return (
    <>
      <div className="border-default border-b py-1.5">
        <div className="mb-2.5 px-1.5">
          <button
            onClick={() => setDepositModal(true)}
            className="border-default rounded-default h-8 w-full border bg-[#2B2B2B] text-center text-sm font-bold text-white transition-colors hover:bg-[#3b3b3b]">
            Deposit
          </button>
          <div className="mt-1 flex items-center justify-between gap-1">
            <button
              onClick={() => setPerpsExchangeModal(true)}
              className="border-default rounded-default h-8 w-full border bg-[#2B2B2B] text-center text-sm font-bold text-white">
              Transfer Asset
            </button>
            <button
              onClick={() => setWithdrawModal(true)}
              className="border-default rounded-default h-8 w-full border bg-[#2B2B2B] text-center text-sm font-bold text-white">
              Withdraw
            </button>
          </div>
        </div>

        <div className="mb-2.5 space-y-1.5 px-1.5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold tracking-wide text-white">Account Equity</p>

            {authenticated ? (
              <span className="text-sm font-bold text-white">${totalEquity.toFixed(2)}</span>
            ) : (
              <span className="text-sm font-bold text-white">$0.00</span>
            )}
          </div>

          <EquityRow
            label="Spot"
            value={authenticated ? spotValue : 0.0}
            isLoading={isLoading}
          />
          <EquityRow
            label="Perps"
            value={authenticated ? coreValue : 0.0}
            isLoading={isLoading}
          />
          <EquityRow
            label="EVM"
            value={authenticated ? evmValue : 0.0}
            isLoading={isLoading}
          />
        </div>

        <div className="mb-2 space-y-1.5 px-1.5">
          <p className="text-sm font-bold tracking-wide text-white">Perps Overview</p>
          <div className="text-muted flex items-center justify-between text-xs font-bold tracking-wide">
            <p>Available Balance</p>
            <p className="text-white">${coreValue.toFixed(2)}</p>
          </div>
          <div className="text-muted flex items-center justify-between text-xs font-bold tracking-wide">
            <p>Unrealized PNL</p>
            <p className="text-[#00D395]">+$0.00</p>
          </div>
        </div>
      </div>

      <PerpsExchangeModal
        isOpen={perpsExchangeModal}
        onClose={() => setPerpsExchangeModal(false)}
      />
      <DepositModal
        isOpen={depositModal}
        onClose={() => setDepositModal(false)}
      />
      <WithdrawModal
        isOpen={withdrawModal}
        onClose={() => setWithdrawModal(false)}
      />
    </>
  );
};

const EquityRow = ({ label, value, isLoading }: { label: string; value: number; isLoading: boolean }) => (
  <div className="text-muted flex items-center justify-between text-xs font-bold tracking-wide">
    <p>{label}</p>
    {isLoading ? <InlineShimmer /> : <p className="text-white/80">${value?.toFixed(2)}</p>}
  </div>
);

const AccountDetailsSkeleton = () => (
  <div className="px-1.5">
    <div className="mb-2.5 animate-pulse space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-32 rounded bg-white/5" />
        <div className="h-4 w-20 rounded bg-white/5" />
      </div>
      {[0, 1, 2].map((idx) => (
        <div
          key={`equity-skeleton-${idx}`}
          className="flex items-center justify-between">
          <div className="h-3 w-28 rounded bg-white/5" />
          <div className="h-3 w-16 rounded bg-white/5" />
        </div>
      ))}
    </div>
    <div className="mb-2 animate-pulse space-y-1.5">
      <div className="h-4 w-36 rounded bg-white/5" />
      {[0, 1].map((idx) => (
        <div
          key={`core-skeleton-${idx}`}
          className="flex items-center justify-between">
          <div className="h-3 w-28 rounded bg-white/5" />
          <div className="h-3 w-16 rounded bg-white/5" />
        </div>
      ))}
    </div>
  </div>
);
