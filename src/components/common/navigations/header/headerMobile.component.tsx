'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Menu, Search } from 'lucide-react';
import React, { useState } from 'react';
import { ExchangeModal } from './exchangeModal.component';
import { WrapModal } from './wrapModal.component';
import { MobileDrawer } from './mobileDrawer.component';
import { MobileSearchModal } from './mobileSearchModal.component';
import { usePrivy } from '@privy-io/react-auth';
import { AuthButtons } from '../../authButtons.component';

const HeaderMobile: React.FC = () => {
  const router = useRouter();
  const { user, authenticated, ready } = usePrivy();
  const [depositeModalOpen, setDepositeModalOpen] = useState(false);
  const [wrapModalOpen, setWrapModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<
    'Deposit' | 'Withdraw'
  >('Deposit');
  const [wrapModalInitialTab, setWrapModalInitialTab] = useState<
    'Wrap' | 'Unwrap'
  >('Wrap');

  return (
    <>
      <div className="card-bg flex h-12 items-center justify-between border-b border-default px-4">
        <button
          type="button"
          aria-label="Go to Swap"
          onClick={() => router.push('/swap')}
          className="relative h-auto w-24 cursor-pointer transition-transform duration-200 hover:scale-[1.01]"
        >
          <Image
            src="/assets/images/funnelNew.svg"
            alt="Funnel Logo"
            width={96}
            height={24}
            className="h-full w-full object-contain"
            priority
          />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Open search"
            onClick={() => setSearchModalOpen(true)}
            className="border border-default flex items-center justify-center bg-[#2B2B2B] rounded-default overflow-hidden w-8 h-8 hover:bg-[#3B3B3B] transition-colors"
          >
            <Search size={16} strokeWidth={2} />
          </button>

          {authenticated ? (
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="border border-default flex items-center justify-center main-bg rounded-default overflow-hidden w-8 h-8 hover:bg-[#2B2B2B] transition-colors"
            >
              <Menu size={16} strokeWidth={2} />
            </button>
          ) : (
            <AuthButtons />
          )}
        </div>
      </div>
      <MobileDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onDepositClick={() => {
          setDrawerOpen(false);
          setModalInitialTab('Deposit');
          setDepositeModalOpen(true);
        }}
        onWithdrawClick={() => {
          setDrawerOpen(false);
          setModalInitialTab('Withdraw');
          setDepositeModalOpen(true);
        }}
        onWrapClick={() => {
          setDrawerOpen(false);
          setWrapModalInitialTab('Wrap');
          setWrapModalOpen(true);
        }}
      />

      <MobileSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />

      <ExchangeModal
        depositeModalOpen={depositeModalOpen}
        onClose={() => setDepositeModalOpen(false)}
        user={user}
        initialTab={modalInitialTab}
      />

      <WrapModal
        depositeModalOpen={wrapModalOpen}
        onClose={() => setWrapModalOpen(false)}
        user={user}
        initialTab={wrapModalInitialTab}
      />
    </>
  );
};

export default HeaderMobile;
