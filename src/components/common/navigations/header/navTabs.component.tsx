'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Globe } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import createPosition from '../../../../../public/assets/icons/header/createPosition.webp';
import viewPosition from '../../../../../public/assets/icons/header/viewPosition.webp';

export const NavTabs = () => {
  const router = useRouter();
  const [poolsMenuOpen, setPoolsMenuOpen] = useState(false);
  const path = usePathname();
  const activeTab = path.split('/')[1] || '';

  const tabs = useMemo(() => ['trade', 'bridge', 'swap', 'pools', 'list', 'points'], []);

  return (
    <div className="z-50 flex min-w-[35rem] items-center">
      <div
        onClick={() => router.push('/swap')}
        className="relative h-auto w-24 cursor-pointer object-contain transition-transform duration-200 hover:scale-[1.01]">
        <img
          src="/assets/images/funnelNew.svg"
          alt="Funnel Logo"
          className="ml-0 h-full w-full scale-100 object-contain md:ml-1 md:scale-[1.15]"
        />
      </div>
      <nav className="relative z-50 ml-10 hidden items-center gap-8 md:flex">
        {tabs.map((tab, index) => {
          const isActive =
            activeTab?.toLowerCase() === tab.toLowerCase() || (tab === 'trade' && path.startsWith('/hype'));

          if (tab === 'pools') {
            return (
              <div
                key={index}
                className="relative flex items-center justify-center"
                onMouseEnter={(e) => {
                  setPoolsMenuOpen(true);
                }}
                onMouseLeave={() => setPoolsMenuOpen(false)}>
                <button
                  onClick={() => {
                    router.push('/pools/explore');
                  }}
                  className={twMerge(
                    'relative cursor-pointer border-none text-[13px] font-semibold tracking-wide uppercase transition-all duration-200 outline-none',
                    isActive ? 'text-white' : 'text-[#727272] hover:text-white',
                  )}>
                  {tab}
                </button>

                <AnimatePresence>
                  {poolsMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full left-1/2 z-[100] w-42 -translate-x-[26%] py-2">
                      <div className="card-bg border-default rounded-default relative z-50 flex flex-col overflow-hidden border shadow-xl">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 1 }}
                          onClick={() => {
                            setPoolsMenuOpen(false);
                            router.push('/pools');
                          }}
                          className="card-bg border-default z-50 flex w-full items-center gap-2 border-b px-4 py-2.5 text-left text-sm font-semibold whitespace-nowrap text-white opacity-70 transition-colors hover:bg-white/10 hover:opacity-100">
                          <Image
                            src={viewPosition}
                            alt="Positions"
                            width={18}
                            height={18}
                            className="object-contain"
                            priority
                          />
                          View Positions
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 1 }}
                          onClick={() => {
                            setPoolsMenuOpen(false);
                            router.push('/pools/new?src=funnel');
                          }}
                          className="card-bg border-default z-50 flex w-full items-center gap-2 border-b px-4 py-2.5 text-left text-sm font-semibold whitespace-nowrap text-white opacity-70 transition-colors hover:bg-white/10 hover:opacity-100">
                          <Image
                            src={createPosition}
                            alt="Create Position"
                            width={18}
                            height={18}
                            className="object-contain"
                            priority
                          />
                          Create Positions
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 1 }}
                          onClick={() => {
                            setPoolsMenuOpen(false);
                            router.push('/pools/explore');
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold whitespace-nowrap text-white opacity-70 transition-colors hover:bg-white/10 hover:opacity-100">
                          <Globe
                            size={17}
                            className="mr-0.5"
                          />
                          Explore Pools
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          }

          return (
            <button
              key={index}
              onClick={() => {
                router.push(
                  tab === 'list'
                    ? `/${tab.toLowerCase()}/hip`
                    : tab === 'trade'
                      ? '/hype/core/HYPE'
                      : `/${tab.toLowerCase()}`,
                );
              }}
              disabled={tab === 'earn'}
              className={twMerge(
                'relative cursor-pointer border-none text-[13px] font-semibold tracking-wide uppercase transition-all duration-200 outline-none',
                isActive ? 'rounded-md text-white' : 'text-[#727272] hover:text-white',
              )}>
              {tab === 'earn' && (
                <span className="absolute -top-4 -right-5 w-[70px] rounded-full bg-[#00D395] py-[1px] text-[0.5rem] font-medium text-black">
                  coming soon
                </span>
              )}
              {tab === 'points' && (
                <div className="absolute -top-3 -right-4 h-5 w-5">
                  <img
                    src="/assets/icons/reward/funnelPoints2.svg"
                    alt=""
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              {tab}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
