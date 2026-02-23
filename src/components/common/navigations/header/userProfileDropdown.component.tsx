'use client';
import React from 'react';
import { LogOut, Rocket, Wallet, Key } from 'lucide-react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { useLogout, usePrivy, useWallets } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useFeatureUpdateStore } from '@/app/stores/featureUpdateStore';

interface UserProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

const UserProfileDropdown: React.FC<UserProfileDropdownProps> = ({
  isOpen,
  onClose,
}) => {
  const { logout } = useLogout();
  const router = useRouter();
  const { openTour } = useFeatureUpdateStore();
  const { exportWallet, ready, authenticated } = usePrivy();

  const { wallets } = useWallets();

  const embedded = wallets.find((w) => w.walletClientType === 'privy');

  const canExport = ready && authenticated && !!embedded;

  const handleDisconnect = () => {
    logout();
    onClose();
    localStorage.removeItem('buyAmount');
    toast.error('Disconnected Wallet!');
  };

  const menuItems: any[] = [
    {
      icon: Wallet,
      label: 'PORTFOLIO',
      onClick: () => {
        router.push('/portfolio');
        onClose();
      },
    },
    {
      icon: Rocket,
      label: 'Feature Updates',
      onClick: () => {
        openTour('feature-updates');
        onClose();
      },
    },
    ...(canExport
      ? [
          {
            icon: Key,
            label: 'Export Private Key',
            onClick: () => exportWallet({ address: embedded?.address }),
          },
        ]
      : []),
    {
      icon: LogOut,
      label: 'DISCONNECT',
      onClick: handleDisconnect,
      isDisconnect: true,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="absolute -right-0 mt-1 w-52 main-bg border border-default rounded-default shadow-2xl z-50 overflow-hidden"
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.2 }}
        >
          <div className="py-2">
            <div className="space-y-1">
              {menuItems.map((item, index) => (
                <motion.button
                  key={item.label}
                  onClick={item.onClick}
                  className={`w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-[#0D0D0F] transition-colors duration-200 ${
                    item.isDisconnect
                      ? 'text-red-400 hover:text-red-600'
                      : 'text-white'
                  }`}
                  initial="hidden"
                  animate="visible"
                  custom={index + 1}
                  whileHover={{ x: 4 }}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" />
                  <span className="text-xs font-medium tracking-wide uppercase">
                    {item.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UserProfileDropdown;
