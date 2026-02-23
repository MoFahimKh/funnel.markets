'use client';
import AuthToastListener from '@/components/common/authToastListener.component';
import Footer from '@/components/common/navigations/footer.component';
import FooterMobile from '@/components/common/navigations/footer/footerMobile.component';
import Header from '@/components/common/navigations/header/header.component';
import HeaderMobile from '@/components/common/navigations/header/headerMobile.component';
import V2Banner from '@/components/common/v2Banner.component';
import FeatureUpdateAutoOpen from '@/components/featureUpdate/featureUpdateAutoOpen.component';
import FeatureUpdateModal from '@/components/featureUpdate/featureUpdateModal.component';
import useIsMobile from '@/hooks/useIsMobile';
import PrivyProviders from '@/providers/privy.provider';
import SolanaWalletProvider from '@/providers/solana.provider';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';

export default function PageLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const path = usePathname();
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-dvh flex-col md:h-screen">
      <SolanaWalletProvider>
        <PrivyProviders>
          <AuthToastListener />

          <div className="flex h-full flex-col overflow-hidden">
            {isMobile && (
              <div
                className="fixed inset-x-0 top-0 z-20 md:hidden"
                style={{ paddingTop: 'env(safe-area-inset-top)' }}>
                <HeaderMobile />
              </div>
            )}

            <div className="z-20 hidden md:block">
              <Header />
            </div>

            {path === '/bridge' ||
            path.includes('/pools') ||
            path.includes('/discover/') ||
            path === '/swap' ||
            path.includes('/list') ||
            path.includes('/hype') ? (
              <main className="fixed inset-0 mt-12 mb-14 flex-1 overflow-x-hidden overflow-y-auto md:static md:mt-0 md:mb-0">
                {children}
              </main>
            ) : (
              <V2Banner />
            )}

            {isMobile && (
              <div
                className="fixed inset-x-0 bottom-0 z-20 md:hidden"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
                <FooterMobile />
              </div>
            )}
            <div className="z-20 hidden md:block">
              <Footer />
            </div>

            <FeatureUpdateModal />
            <FeatureUpdateAutoOpen />
          </div>

          <Toaster
            position="bottom-right"
            expand={false}
            theme="dark"
            richColors={true}
            closeButton={true}
          />
        </PrivyProviders>
      </SolanaWalletProvider>
    </div>
  );
}
