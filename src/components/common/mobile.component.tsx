'use client';

import { usePathname } from 'next/navigation';
import ComingSoon from '@/components/common/comingSoonToMobile.component';

export default function MobileGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isMobileBlocked = pathname !== '/';

  return (
    <>
      {isMobileBlocked ? (
        <>
          <div className="md:hidden">
            <ComingSoon />
          </div>
          <div className="hidden md:block">{children}</div>
        </>
      ) : (
        children
      )}
    </>
  );
}
