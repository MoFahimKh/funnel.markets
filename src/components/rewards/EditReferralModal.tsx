import { X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Spinner } from '@/components/common/spinner.component';
import Button from '@/components/common/button.component';

interface EditReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (newCode: string) => Promise<void>;
  loading?: boolean;
}

const EditReferralModal = ({
  isOpen,
  onClose,
  onConfirm,
  loading,
}: EditReferralModalProps) => {
  const [isClosing, setIsClosing] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) setNewCode('');
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen && !isClosing) return null;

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

  const handleConfirm = async () => {
    if (!newCode.trim()) return;
    setLocalLoading(true);
    try {
      await onConfirm(newCode.trim());
      toast.success('Referral code updated!');
      handleClose();
    } catch (err: unknown) {
      const errorMessage =
        (err as Error)?.message || 'Failed to update referral code';
      console.error(err);
      toast.error(errorMessage);
    }
    setLocalLoading(false);
  };

  const isDisabled = localLoading || loading;

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-opacity duration-200 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`w-full max-w-xl card-bg rounded-lg p-6 shadow-2xl relative overflow-hidden border border-default mx-4 transition-all duration-200 ${
          isClosing ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute right-5 top-5 w-5 h-5 cursor-pointer transition-all duration-300 hover:scale-110 active:scale-90 flex items-center justify-center"
        >
          <X className="text-[#F5F5F5] transition-colors duration-300" />
        </button>
        <h2 className="text-xl font-mono font-normal text-[#F5F5F5] mb-6 uppercase text-left">
          Edit Referral Code
        </h2>
        <label
          htmlFor="new-referral-code"
          className="font-bold text-[#727272] text-sm font-mono mb-2 uppercase tracking-wider"
        >
          New Referral Code
        </label>
        <input
          type="text"
          id="new-referral-code"
          className="w-full bg-[#0D0D0F] border border-[#454545]/50 px-4 py-4 text-sm font-mono text-white mt-2 placeholder:text-[#454545] mb-4 focus:outline-none focus:ring-2"
          placeholder="ENTER YOUR NEW REFERRAL CODE"
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
          disabled={isDisabled}
          autoFocus
        />
        <Button
          className="w-full h-9 rounded-md !text-base font-mono !font-semibold uppercase mt-2"
          onClick={handleConfirm}
          disabled={!newCode.trim() || isDisabled}
        >
          {isDisabled ? (
            <Spinner size={5} className="!text-black" />
          ) : (
            'Confirm'
          )}
        </Button>
        <p className="text-muted w-full text-left font-semibold mt-3 text-sm">
          Your New Referral Code Will Also Be Your{' '}
          <span className="text-white">Username.</span>
        </p>
      </div>
    </div>
  );
};

export default EditReferralModal;
