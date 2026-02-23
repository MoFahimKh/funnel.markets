import { useMemo, useState } from 'react';
import { ChevronDown, PenLine, Share2, WalletCards } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { useUserIdentity } from '@/hooks/useUserIdentity';
import { Tooltip } from '../common/tooltip';
import { ShareCard } from './shareCard.component';
import { ShareReferralModal } from '../rewards/shareReferralModal.component';

export const ProfileHeader = ({
  user,
  activeRange,
  setActiveRange,
}: {
  user: any;
  activeRange: string;
  setActiveRange: (range: string) => void;
}) => {
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const {
    displayName,
    loading: isNameLoading,
    hlName,
    hypeName,
    avatarUrl,
    shortAddress,
  } = useUserIdentity();

  const shortenAddress = (address: string | undefined) => {
    if (!address) return 'Not connected';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleShareClick = () => {
    setIsShareCardOpen(true);
  };

  const handleCloseShareCard = () => {
    setIsShareCardOpen(false);
  };

  const primaryDisplayId =
    shortAddress || shortenAddress(user?.wallet?.address);
  const fullAddress = user?.wallet?.address || '';
  const desktopRangeOptions = [
    '1M',
    '5M',
    '1H',
    '6H',
    '1D',
    '7D',
    '15D',
    'All',
  ];
  // const mobileRangeOptions = ['1M', '5M', '1H', '6H', '1D', '7D'];

  const displayIdText = useMemo(() => {
    if (!primaryDisplayId) return '';
    if (primaryDisplayId === 'Not connected') return primaryDisplayId;
    return primaryDisplayId.toUpperCase();
  }, [primaryDisplayId]);

  return (
    <>
      <div className="hidden px-6 py-4 items-center justify-between border-b border-default lg:flex">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-lg overflow-hidden">
            <img
              src={avatarUrl || '/assets/icons/profile/funnelProfile.svg'}
              alt="Funnel Profile"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-col text-white">
            <span className="text-xxs uppercase text-muted">User ID</span>

            <div className="flex items-center space-x-2">
              {/* Disabled temporarily HL/Hype names */}
              {/* <Tooltip
                text={hypeName ? `${hypeName}` : hlName ? `${hlName}` : ''}
                placement="top"
              >
                <span className="text-base font-semibold cursor-default">
                  {isNameLoading ? shortAddress : displayName}
                </span>
              </Tooltip> */}
              <span className="text-base font-semibold cursor-default">
                {shortAddress}
              </span>
              <CopyWithFeedback
                textToCopy={user?.wallet?.address || ''}
                showMessage={false}
                className=" hover:text-green-400 transition-colors duration-200"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex border-b border-l border-t border-default rounded-default overflow-hidden">
            {desktopRangeOptions.map((range) => {
              const isActive = range === activeRange;
              return (
                <button
                  onClick={() => setActiveRange(range)}
                  key={range}
                  className={twMerge(
                    isActive
                      ? 'text-sm px-3 py-1.5 bg-[#2B2B2B]'
                      : 'text-sm px-3 py-1 hover:bg-[#2b2b2b7d]',
                    'text-white border-r border-default transition-colors duration-200',
                  )}
                >
                  {range}
                </button>
              );
            })}
          </div>

          {/* <button className="flex items-center space-x-2 px-4 py-2.5 bg-[#1F1F1F] text-white duration-200 transition-all rounded-default font-medium text-xs hover:scale-[1.01] active:scale-95 cursor-pointer ml-6 mr-2 border border-default">
            <img
              src="/assets/icons/x.svg"
              alt="x"
              className="w-4 h-4 object-contain"
            />
            <span>Connect with Twitter</span>
          </button> */}

          {/* <button
            onClick={handleShareClick}
            className="flex items-center space-x-2 px-4 py-2.5 bg-[#1F1F1F] text-white duration-200 transition-all rounded-default font-medium text-xs hover:scale-[1.01] active:scale-95 cursor-pointer border border-default hover:bg-[#2B2B2B] hover:border-green-400/50"
          >
            <Share2 className="w-4 h-4 hover:text-green-400 transition-colors duration-200" />
            <p>Share</p>
          </button> */}
        </div>
      </div>

      <div className="lg:hidden px-4 pt-4 pb-6">
        <div className="flex h-full md:h-[209px] flex-col justify-between rounded-xl md:rounded-[18px] border border-[#2C2C2F] bg-[#101012] px-5 py-4 shadow-[0_18px_36px_rgba(2,9,28,0.45)]">
          <div className="flex items-start justify-between md:gap-4">
            <div className="flex items-center md:items-start gap-4 w-full justify-between">
              <div className="flex w-[62px] h-[62px] md:h-12 md:w-12 items-center justify-center rounded-[10px] md:rounded-[16px] md:border md:border-[#2C2C2F] bg-[#1B1B1B] md:bg-[#16161A]">
                <img
                  src={avatarUrl || '/assets/icons/profile/funnelProfile.svg'}
                  alt="Funnel Profile"
                  className="w-[62px] h-[62px] md:h-8 md:w-8 object-contain"
                />
              </div>

              <div className="flex flex-1 flex-col md:gap-2 text-white  justify-between">
                <div className="flex flex-1 flex-col md:gap-2 text-white  justify-between">
                  <div className="flex flex-1 flex-col md:gap-2 text-white">
                    <div className="flex items-center justify-between min-w-full">
                      <div className="flex flex-col flex-1">
                        <span className="text-[10px] font-bold md:font-semibold uppercase md:tracking-[0.12em] text-muted">
                          User ID
                        </span>
                        <div className="flex items-center gap-1.5 md:gap-2.5">
                          <span className="text-[19px] md:text-xl font-semibold uppercase tracking-[-0.01em] text-white">
                            {displayIdText}
                          </span>
                          <CopyWithFeedback
                            textToCopy={fullAddress}
                            showMessage={false}
                            className="text-muted hover:text-white"
                          />
                        </div>
                      </div>
                      <div className="flex-shrink-0 ml-3">
                        <button
                          type="button"
                          onClick={handleShareClick}
                          className="md:hidden flex h-8 w-8 items-center justify-center rounded-md border border-[#45454580] bg-[#2B2B2B] text-[#F5F5F5] transition-colors duration-200 hover:text-white"
                        >
                          <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden md:flex flex-row md:flex-col md:flex-wrap items-center gap-x-2 md:gap-x-6 gap-y-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-white">
                  <div className="flex flex-col md:flex-row items-start md:items-center md:gap-2">
                    <span className="text-[10px] md:text-[12px] text-muted">
                      ID
                    </span>
                    <span className="text-white">
                      {displayIdText}{' '}
                      <CopyWithFeedback
                        textToCopy={fullAddress}
                        showMessage={false}
                        className="text-muted block md:hidden hover:text-white"
                      />
                    </span>
                    <CopyWithFeedback
                      textToCopy={fullAddress}
                      showMessage={false}
                      className="text-muted md:block hidden hover:text-white"
                    />
                  </div>
                  <div className="flex flex-col md:flex-row items-start md:items-center md:gap-2">
                    <span className="text-[10px] md:text-[12px] text-muted">
                      UID
                    </span>
                    <span className="text-white">
                      {displayIdText}{' '}
                      <CopyWithFeedback
                        textToCopy={fullAddress}
                        showMessage={false}
                        className="text-muted block md:hidden hover:text-white"
                      />
                    </span>
                    <CopyWithFeedback
                      textToCopy={fullAddress}
                      showMessage={false}
                      className="text-muted md:block hidden hover:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShareClick}
              className="hidden md:flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#2C2C2F] bg-[#16161A] text-muted transition-colors duration-200 hover:text-white"
            >
              <Share2 className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex flex-col gap-3 mt-2 md:mt-0">
            {/* <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className="flex items-center justify-between gap-1 md:gap-3 rounded-md md:rounded-[16px] border border-[#45454580] md:border-[#2C2C2F] bg-[#2B2B2B] md:bg-[#1B1B1F] p-2 md:px-4 md:py-3 text-[11px] md:text-xs font-bold md:font-semibold uppercase tracking-[0.03em] md:tracking-[0.12em] text-white"
              >
                <span className="flex items-center gap-2">
                  <WalletCards className="h-4 w-4 text-[#00D395]" />
                  ACC8 Wallet
                </span>
                <ChevronDown
                  className="h-4 w-4 text-white md:text-muted"
                  strokeWidth={1.5}
                />
              </button>

              <button
                type="button"
                className="flex items-center justify-center md:justify-between gap-1 md:gap-3 rounded-md md:rounded-[16px] border border-[#45454580] md:border-[#2C2C2F] bg-[#1F1F1F] md:bg-[#1B1B1F] p-2 md:px-4 md:py-3 text-[11px] md:text-xs font-bold md:font-semibold uppercase tracking-[0.03em] md:tracking-[0.12em] text-white"
              >
                <img
                  src="/assets/icons/x.svg"
                  alt="X"
                  className="h-3.5 w-3.5"
                />
                Connect
              </button>
            </div> */}

            <div className="flex overflow-hidden rounded-lg md:rounded-[18px] border border-[#2C2C2F] bg-[#0D0D0F]">
              {desktopRangeOptions.map((range, index) => {
                const isActive = range === activeRange;
                return (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setActiveRange(range)}
                    className={twMerge(
                      'flex-1 border-r border-[#45454580] p-2 md:py-3 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-150',
                      index === desktopRangeOptions.length - 1
                        ? 'last:border-r-0'
                        : '',
                      isActive
                        ? 'bg-[#2B2B2B] text-white md:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                        : 'text-white md:text-white/70 hover:text-white',
                    )}
                  >
                    {range}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* <ShareCard
        isOpen={isShareCardOpen}
        onClose={handleCloseShareCard}
        user={user}
      /> */}
      <ShareReferralModal
        isOpen={isShareCardOpen}
        onClose={handleCloseShareCard}
        referralCode={'testing'}
      />
    </>
  );
};
