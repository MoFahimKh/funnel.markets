'use client';

import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';
import { useBalance } from '@/hooks/useBalance';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { useSwitchToHyperEvm } from '@/hooks/useSwitchToHyperEvm';
import { useUserIdentity } from '@/hooks/useUserIdentity';
import { formatTokenValue } from '@/utils/formatNumbers';
import { usePrivy } from '@privy-io/react-auth';
import { ChevronDown, UserCog, Wallet as WalletIcon } from 'lucide-react';
import React, { useRef } from 'react';
import { AuthButtons } from '../../authButtons.component';
import { ExchangeDropdown } from './exchangeDropdown.component';
import UserProfileDropdown from './userProfileDropdown.component';

type Props = {
  openDepositModal: (initialTab: 'Deposit' | 'Withdraw') => void;
  openWrapModal: (initialTab: 'Wrap' | 'Unwrap') => void;
  usdValue: number | undefined;
  usdValueError: boolean;
};

export const WalletSection: React.FC<Props> = ({
  openDepositModal,
  openWrapModal,
  usdValue: hypeUsdValue,
  usdValueError: hypePriceError,
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user, authenticated } = usePrivy();
  const { displayName, loading: isNameLoading, hlName, hypeName, shortAddress } = useUserIdentity();

  const { balance: hypeBalance } = useBalance();
  const { onWrongNetwork, targetName, switchToHyperEvm } = useSwitchToHyperEvm();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [depositDropdownOpen, setDepositDropdownOpen] = React.useState(false);

  useOnClickOutside(dropdownRef, () => {
    setDropdownOpen(false);
    setDepositDropdownOpen(false);
  });

  if (!authenticated) return <AuthButtons />;

  return (
    <>
      {!onWrongNetwork ? (
        <div
          className="relative"
          ref={dropdownRef}>
          <div className="flex items-center justify-center gap-2">
            {/* Balance + Address chip */}
            <div
              onClick={() => {
                setDepositDropdownOpen(!depositDropdownOpen);
                setDropdownOpen(false);
              }}
              className="border-default main-bg rounded-default flex cursor-pointer items-center justify-center border px-2 py-1.5 transition-colors duration-200 hover:bg-[#2B2B2B]">
              <WalletIcon className="h-4 w-4" />
              <div className="border-default flex items-center gap-2 border-r px-2">
                <img
                  src="/assets/icons/header/hype.png"
                  alt="Hype"
                  className="h-5 w-5 object-contain"
                />
                <p className="text-sm font-medium text-white">
                  {formatTokenValue(parseFloat(hypeBalance || '0')) || '0.00'}
                </p>
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                {/* Disabled temporarily HL/Hype names */}
                {/* <Tooltip
                  text={hypeName ? `${hypeName}` : hlName ? `${hlName}` : ''}
                  placement="bottom"
                >
                  <p className="text-sm font-semibold text-white truncate">
                    {isNameLoading ? shortAddress : displayName}
                  </p>
                </Tooltip> */}
                <p className="truncate text-sm font-semibold text-white">{shortAddress}</p>
                <CopyWithFeedback
                  textToCopy={user?.wallet?.address || ''}
                  showMessage={false}
                  className="flex-shrink-0 rounded p-1 text-[#727272] transition-colors duration-200 hover:text-white"
                  size={14}
                />
              </div>
              <ChevronDown
                className="h-3 w-3"
                color="white"
                fill="white"
              />
            </div>

            <div
              onClick={() => {
                setDropdownOpen(!dropdownOpen);
                setDepositDropdownOpen(false);
              }}
              className="border-default rounded-default main-bg transform cursor-pointer border p-2 transition-all duration-200 hover:scale-[1.01] hover:text-white hover:shadow-lg active:scale-95">
              <UserCog
                className="h-5 w-5"
                fill="#00D395"
                color="#00D395"
              />
            </div>
          </div>

          <UserProfileDropdown
            isOpen={dropdownOpen}
            onClose={() => setDropdownOpen(false)}
          />

          <ExchangeDropdown
            depositeDropDownOpen={depositDropdownOpen}
            onClose={() => setDepositDropdownOpen(false)}
            onDepositClick={() => {
              setDepositDropdownOpen(false);
              openDepositModal('Deposit');
            }}
            onWithdrawClick={() => {
              setDepositDropdownOpen(false);
              openDepositModal('Withdraw');
            }}
            onWrapClick={() => {
              openWrapModal('Wrap');
            }}
            user={user}
            hypeBalance={hypeBalance}
            usdValue={hypeUsdValue}
            usdValueError={!!hypePriceError}
          />
        </div>
      ) : (
        <button
          onClick={switchToHyperEvm}
          className="border-default main-bg rounded-default flex cursor-pointer items-center justify-center gap-2 border px-3 py-2 text-sm font-bold text-[#ff3b3b] transition-colors duration-200 hover:bg-[#2B2B2B]"
          title={`Switch to ${targetName}`}>
          <WalletIcon className="h-4 w-4" />
          Switch to {targetName}
        </button>
      )}
    </>
  );
};
