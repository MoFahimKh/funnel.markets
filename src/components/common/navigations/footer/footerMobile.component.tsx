'use client';

import { usePrivy } from '@privy-io/react-auth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useMemo } from 'react';
import { twMerge } from 'tailwind-merge';

type FooterNavItem = {
  id: string;
  label: string;
  link: string;
  icon: string;
};

const createFooterNavItems = (isAuthenticated: boolean): FooterNavItem[] => [
  {
    id: 'trade',
    label: 'Trade',
    link: '/hype/core/HYPE',
    icon: '/assets/icons/listing.svg',
  },
  {
    id: 'bridge',
    label: 'Bridge',
    link: '/bridge',
    icon: '/assets/icons/footer/bridgeIcon.svg',
  },
  {
    id: 'swap',
    label: 'Swap',
    link: '/swap',
    icon: '/assets/icons/footer/swapIcon.svg',
  },
  {
    id: 'pools',
    label: 'Pools',
    link: isAuthenticated ? '/pools/explore' : '/pools',
    icon: '/assets/icons/footer/poolIcon.svg',
  },
];

const FooterMobile: React.FC = () => {
  const path = usePathname();
  const { authenticated } = usePrivy();

  const activeNav = useMemo(() => {
    if (path.startsWith('/hype/core')) return 'trade';
    return (path.split('/')[1] || '').toLowerCase();
  }, [path]);

  const footerNavItems = useMemo(() => createFooterNavItems(Boolean(authenticated)), [authenticated]);

  return (
    <nav className="border-default main-bg z-20 grid h-14 grid-cols-4 border-t py-2">
      {footerNavItems.map((section) => (
        <Link
          key={section.id}
          href={section.link}
          className={twMerge(
            'border-default flex flex-col items-center justify-center border-r transition-all duration-200 last:border-0',
          )}>
          <img
            src={section.icon}
            alt={section.label}
            className={twMerge(
              'mb-1 h-[20px] w-[20px] object-contain transition-opacity',
              activeNav === section.id ? 'opacity-100' : 'opacity-50',
            )}
          />
          <span
            className={twMerge(
              'text-[12px] font-semibold uppercase transition-colors',
              activeNav === section.id ? 'text-white' : 'text-white/50 hover:text-white',
            )}>
            {section.label}
          </span>
        </Link>
      ))}
    </nav>
  );
};

export default FooterMobile;
