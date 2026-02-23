import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import SliderOptionSelector from '../../slider.component';
import { useState, useEffect } from 'react';
import { DepositModal } from './depositModal.component';
import { WithdrawModal } from './withdrawModal.component';
import { usePrivy } from '@privy-io/react-auth';
import { ClientPortal } from '../../ClientPortal';
import { twMerge } from 'tailwind-merge';
import useIsMobile from '@/hooks/useIsMobile';

export const ExchangeModal = ({
  depositeModalOpen,
  onClose,
  user,
  initialTab = 'Deposit',
  onBalanceUpdate,
}: {
  depositeModalOpen: boolean;
  onClose: () => void;
  user: any;
  initialTab?: 'Deposit' | 'Withdraw';
  onBalanceUpdate?: () => Promise<void>;
}) => {
  const [selectedOption, setSelectedOption] = useState('Deposit');
  const { authenticated } = usePrivy();
  const isMobile = useIsMobile();

  const handleSelectionChange = (index: number, value: string | number) => {
    setSelectedOption(value as 'Deposit' | 'Withdraw');
  };

  const handleClickOutside = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  useEffect(() => {
    if (depositeModalOpen) {
      setSelectedOption(initialTab);
    }
  }, [depositeModalOpen, initialTab]);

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
        {depositeModalOpen && authenticated && (
          <motion.div
            key="deposite-modal"
            onClick={handleClickOutside}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={twMerge(
              'fixed inset-0 z-50 flex justify-center bg-black/50 backdrop-blur-sm',
              isMobile ? 'items-end' : 'items-center',
            )}
          >
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={
                isMobile ? drawerVariants.visible : modalVariants.visible
              }
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              className={twMerge(
                'card-bg pt-4 pb-6 md:px-6 px-4 overflow-hidden shadow-lg',
                isMobile
                  ? 'w-full rounded-t-xl max-h-[80svh] pb-safe'
                  : 'rounded-default w-[570px] mx-4',
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Transfer</h2>
                <X
                  size={15}
                  onClick={onClose}
                  className="cursor-pointer hover:text-red-400 transition-colors duration-200"
                />
              </div>
              <SliderOptionSelector
                options={['Deposit', 'Withdraw']}
                selectedColor="bg-[#2B2B2B]"
                onSelectionChange={handleSelectionChange}
                selectedIndex={selectedOption === 'Deposit' ? 0 : 1}
                className="my-6"
              />
              <div
                className={twMerge(
                  'flex-1 overflow-y-auto overscroll-contain',
                  isMobile ? '-mx-4 px-4' : '',
                )}
              >
                {selectedOption === 'Deposit' ? (
                  <DepositModal />
                ) : (
                  <WithdrawModal
                    user={user}
                    onBalanceUpdate={onBalanceUpdate}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
