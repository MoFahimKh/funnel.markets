'use client';

import HipTokensNav from '@/components/common/navigations/hipTokensNav/hipTokensNav.component';
import { PresetHeader } from '@/components/home';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

export default function DiscoverLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="invisible-scroll relative flex h-full w-full flex-col overflow-hidden">
      {pathname.includes('/list/hip') && <HipTokensNav />}
      <PresetHeader />
      <main className="invisible-scroll flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
