import React from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';
import { Modal } from '@/components/common/modal.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
export const ShareCard = ({
  isOpen,
  onClose,
  user,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}) => {
  if (!isOpen) return null;

  const shortenAddress = (address: string | undefined) => {
    if (!address) return 'Not connected';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleClickOutside = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <Modal onClose={onClose}>
      <div
        onClick={handleClickOutside}
        className="share-card-container w-full bg-[#0D0D0F] rounded-t-2xl md:rounded-lg p-3 md:p-6 shadow-2xl cursor-pointer relative overflow-hidden group"
      >
        <div className="card-header flex items-center justify-between mb-4 transition-all duration-300 group-hover:translate-x-1">
          <p className="share-text text-sm text-white font-bold md:font-normal uppercase tracking-normal transition-all duration-300 relative group-hover:text-green-400 group-hover:tracking-wider">
            share & earn
          </p>
          <button
            onClick={onClose}
            className="close-icon w-6 h-6 cursor-pointer transition-all duration-300 relative hover:scale-110 active:scale-90 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-white transition-colors duration-300" />
          </button>
        </div>

        <div className="main-infos overflow-hidden rounded-lg transition-all duration-400 group-hover:rounded-2xl group-hover:shadow-2xl">
          <div className="profile relative">
            <div className="hidden md:block bg-image-container w-full h-72 overflow-hidden transition-all duration-400 group-hover:scale-105">
              <Image
                src="/assets/images/bg.png"
                alt="mainBg"
                width={500}
                height={300}
                className="bg-image w-full h-full object-cover transition-all duration-600 brightness-80 contrast-110 group-hover:brightness-100 group-hover:contrast-120 group-hover:saturate-120 group-hover:scale-110"
              />
            </div>

            <div className="hidden md:grid profile-infos absolute bottom-[10%] left-0 w-full px-4 grid-cols-2 gap-4 transition-all duration-400 group-hover:bottom-[12%] group-hover:scale-105">
              <div className="profits flex flex-col items-start justify-center gap-2 text-white transition-all duration-400 group-hover:translate-x-2">
                <p className="profits-title text-xs font-medium transition-all duration-300 group-hover:text-green-400 group-hover:drop-shadow-[0_0_10px_rgba(0,255,136,0.3)]">
                  30D Realized Profit
                </p>
                <h2 className="profits-value text-5xl font-medium transition-all duration-400 relative group-hover:scale-110 group-hover:text-green-400 group-hover:drop-shadow-[0_0_20px_rgba(0,255,136,0.4)] group-hover:animate-pulse">
                  $0
                </h2>
              </div>

              <div className="profit-details flex flex-col items-end justify-end py-2 text-white gap-1.5 transition-all duration-400 group-hover:-translate-x-2 group-hover:-translate-y-1">
                <p className="details text-xs font-medium transition-all duration-300 opacity-80 group-hover:opacity-100 group-hover:-translate-x-1 group-hover:text-white delay-100">
                  Unrealized Profits:
                  <span> $0 </span>
                </p>
                <p className="details text-xs font-medium transition-all duration-300 opacity-80 group-hover:opacity-100 group-hover:-translate-x-1 group-hover:text-white delay-200">
                  Total Profit:
                  <span> $0</span>
                </p>
                <p className="details text-xs font-medium transition-all duration-300 opacity-80 group-hover:opacity-100 group-hover:-translate-x-1 group-hover:text-white delay-100">
                  30D TXs:
                  <span> 0/0 </span>
                </p>
              </div>
            </div>
          </div>

          <div className="hidden md:flex footer items-center justify-between bg-[#17181B] relative px-8 py-6 transition-all duration-400 overflow-hidden group-hover:bg-[#202127] group-hover:px-9 group-hover:py-7">
            <div className="flex flex-col text-white">
              <p className="text-xs opacity-80 mb-1">
                User: {shortenAddress(user?.wallet?.address)}
              </p>
              <p className="z-10 footer-msg text-white uppercase text-lg font-extralight transition-all duration-400 relative group-hover:text-white group-hover:-translate-y-1 group-hover:drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]">
                Discover faster, trade faster with acc8!
              </p>
            </div>

            <div className="absolute bottom-0 right-0 w-40 z-0 h-auto flex items-end justify-center transition-all duration-400 group-hover:translate-x-2 group-hover:-translate-y-1 group-hover:scale-110">
              <Image
                src="/assets/icons/profile/logo.svg"
                alt="logo"
                width={80}
                height={40}
                className="footer-img w-full h-full object-contain transition-all duration-400 brightness-90 group-hover:brightness-110 group-hover:drop-shadow-[0_0_10px_rgba(0,255,136,0.2)]"
              />
            </div>
          </div>

          <div className='flex flex-col items-center justify-center md:hidden'>
            <Image
            src="/assets/images/funnelNew.svg"
            alt='funnel'
            width={44}
            height={12}
            className='w-[44px] h-[12px]'
            />
            <p className='text-[#F5F5F5] text-center text-[10px] mt-4'>AccelerateX pays you on three levels every time your network trades:</p>
            
            <div className="flex md:hidden flex-row items-center justify-center gap-2">
              <div className="px-[8px] py-[5px] border-[.5px] border-[#727272] rounded-md text-white bg-[#0D0D0F] flex items-center justify-between min-w-[90px]">
                <input
                  type="text"
                  className="placeholder:text-muted"
                  placeholder="Link"
                />
                <CopyWithFeedback textToCopy={'testing'} size={15} />
              </div>
              <button className="px-3 py-2 text-[10px] bg-[#F5F5F5] font-bold text-[#1B1B1B] rounded-sm">
                Copy the code
              </button>
            </div>
            <p className='text-[#F5F5F5] text-center text-[12px] mt-4'>
              No caps, no limits. Commissions are calculated on the full
              headline fee before any rebates.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
