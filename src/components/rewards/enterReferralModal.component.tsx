'use client';
import { ArrowRight } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

export const EnterReferralModal = ({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (referralCode: string) => void;
}) => {
  const [referralCode, setReferralCode] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen && !isClosing) return null;

  const handleSubmit = () => {
    if (referralCode.trim()) {
      onSubmit(referralCode.trim());
      setReferralCode('');
    }
  };

  const handleClose = () => {
    setIsClosing(true);
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 200);
  };

  return (
    <div
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-opacity duration-200 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`w-full max-w-3xl bg-[#0D0D0F] rounded-lg pt-4 pb-6 px-6 shadow-2xl relative overflow-hidden border border-default mx-4 transition-all duration-200 ${
          isClosing ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center transition-all duration-300">
          <p className="share-text text-xs font-normal uppercase tracking-normal transition-all duration-300 relative">
            Enter Referral code
          </p>
        </div>

        <div className="mx-auto w-20 h-auto m-4">
          <img
            src="/assets/images/funnelLogo.svg"
            alt="funnel"
            className="w-full h-full object-contain"
          />
        </div>

        <p className="text-xs text-white font-medium capitalize tracking-wide transition-all duration-300 relative text-center mb-2">
          Funnel pays you on three levels every time your network trades:
        </p>

        <div className="w-auto h-[24rem]">
          <img
            src="/assets/images/rewardImg5.png"
            alt="Rewards level"
            className="w-full h-full object-contain scale-[1.3] relative top-10"
          />
        </div>

        <div className="flex flex-col items-center justify-center gap-4">
          <div className="flex items-center justify-center w-full h-[2.3rem] gap-2 mt-2 z-50 mb-4">
            <div
              className="w-[20rem] h-full flex items-center justify-center border border-default rounded-sm px-3 gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                value={referralCode}
                onChange={(e) => {
                  setReferralCode(e.target.value);
                }}
                placeholder="Enter your referral code"
                className="text-xs text-white bg-transparent outline-none w-full py-2 placeholder:text-gray-400"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSubmit();
                  }
                }}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <button
              onClick={handleSubmit}
              disabled={!referralCode.trim()}
              className={`px-4 py-2 rounded-md text-xs font-bold uppercase transition-all duration-200 flex items-center gap-2 min-w-fit z-50 ${
                referralCode.trim()
                  ? 'bg-white text-black hover:bg-gray-200 active:scale-95'
                  : 'bg-gray-600 text-gray-400 cursor-not-allowed'
              }`}
            >
              Enter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
