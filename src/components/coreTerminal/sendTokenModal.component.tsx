'use client';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import Image from 'next/image';
import { Dispatch, SetStateAction, useState } from 'react';

export default function SendTokenModal({ onClose }: { onClose: Dispatch<SetStateAction<boolean>> }) {
  const [chain, setChain] = useState('Arbitrum');
  const [amount, setAmount] = useState('');
  const [address, setAddress] = useState('');
  const [showError, setShowError] = useState(true);

  const onMax = () => setAmount('1000');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        className="max-h-[100vh] w-xl max-w-[720px] rounded-lg border border-[#454545]/50 bg-[#0D0D0F] p-7">
        <div className="flex flex-row items-center justify-between">
          <p className="text-[16px] leading-0 font-bold text-white">Send Tokens</p>
          <button
            onClick={() => onClose(false)}
            className="flex h-6 w-6 items-center justify-center rounded bg-transparent text-white/90">
            <X className="text-white" />
          </button>
        </div>

        <p className="mt-4 max-w-[500px] text-sm font-medium text-[#727272]">
          Send tokens to another account on the Hyyperliqud L1.
        </p>

        <div className="border-default mt-4 flex h-[57px] w-full flex-row items-center justify-between rounded-xl border bg-[#1F1F1F] px-4 text-white">
          <p className="text-[14px] leading-0 font-medium text-[#727272]">Destination</p>
          <Image
            width={10}
            height={5}
            src={'/assets/icons/arrowDown.svg'}
            alt="arrow"
            className="size-[10px] rotate-180"
          />
        </div>

        <div className="mt-4 flex flex-row justify-between gap-4">
          <div className="border-default flex h-[57px] w-full flex-row items-center justify-between rounded-xl border bg-[#1F1F1F] px-4 text-white">
            <p className="text-[14px] leading-0 font-medium">Spot Amount</p>
            <Image
              width={10}
              height={5}
              src={'/assets/icons/arrowDown.svg'}
              alt="arrow"
              className="size-[10px] rotate-180"
            />
          </div>
          <div className="border-default flex h-[57px] w-full flex-row items-center justify-between rounded-xl border bg-[#1F1F1F] px-4 text-white">
            <p className="text-[14px] leading-0 font-medium">HYPE</p>
            <Image
              width={10}
              height={5}
              src={'/assets/icons/arrowDown.svg'}
              alt="arrow"
              className="size-[10px] rotate-180"
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="border-default relative flex h-[57px] w-full items-center rounded-[10px] border bg-[#1F1F1F] px-5">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="w-full bg-transparent text-sm font-medium text-[#727272] outline-none placeholder:text-[#727272]"
            />
            <div className="flex items-center gap-3">
              <div className="mr-2 font-bold text-[#727272]">0.0</div>
              <button
                onClick={onMax}
                className="rounded-md bg-[#00FF26] px-3 py-1 text-[14px] font-bold text-[#0D0D0F]">
                MAX
              </button>
            </div>
          </div>
        </div>

        <button className="border-default mt-4 h-[39px] w-full rounded-md border bg-white text-[15px] font-bold text-black uppercase">
          Send
        </button>
      </motion.div>
    </motion.div>
  );
}
