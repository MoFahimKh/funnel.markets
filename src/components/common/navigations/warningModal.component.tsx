import { ArrowUpRight, X } from 'lucide-react';
import { Modal } from '../modal.component';

export const WarningModal = ({
  rpcWarningModal,
  setRpcWarningModal,
}: {
  setRpcWarningModal: (value: boolean) => void;
  rpcWarningModal: boolean;
}) => {
  return (
    <Modal
      onClose={() => setRpcWarningModal(false)}
      isOpen={rpcWarningModal}
      className="relative overflow-hidden !rounded-md !border-[#ff00044d] border-2"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundColor: '#0D0D0F',
          backgroundImage: `
        radial-gradient(circle at 50% -18%, rgba(255,0,4,.55) 0%, rgba(255,0,4,.22) 28%, rgba(255,0,4,0.01) 48%, rgba(255,0,4,0) 62%),
        radial-gradient(circle at 50% 118%, rgba(255,0,4,.55) 0%, rgba(255,0,4,.22) 28%, rgba(255,0,4,0.01) 48%, rgba(255,0,4,0) 62%),
        linear-gradient(180deg, rgba(0,0,0,0.6) 38%, rgba(0,0,0,.78) 50%, rgba(0,0,0,0.6) 62%)
      `,
          backgroundRepeat: 'no-repeat',
        }}
      />

      <div className="relative z-10">
        <button
          className="absolute -top-5 -right-1"
          onClick={() => setRpcWarningModal(false)}
        >
          <X size={18} color="white" className="brightness-150" />
        </button>

        <div className="flex items-center justify-center flex-col gap-1 mt-6 mb-2">
          <div className="w-auto h-14 object-contain">
            <img
              src="/assets/icons/footer/warning.png"
              alt=""
              className="w-full h-full"
            />
          </div>
          <p className="text-[#FF0004] font-semibold text-xl capitalize tracking-wide">
            RPC Connection Issue
          </p>
        </div>

        <p className="text-sm font-medium text-white tracking-wide text-center">
          It looks like your connected RPC is unstable, lagging, or not
          responding.
        </p>
        <p className="text-sm font-medium text-white tracking-wide text-center mt-0.5">
          This can cause failed transactions, inaccurate prices, or delays on
          Funnel.
        </p>

        <div className="flex flex-col items-start justify-center px-10 py-8">
          <p className="text-sm font-bold text-white tracking-wide mb-1 capitalize">
            What you can do :
          </p>
          <p className="font-medium tracking-wide text-base">
            • Switch to a more reliable RPC.
          </p>
          <p className="flex items-center gap-1 font-medium tracking-wide text-base my-0.5">
            • Add or update RPC endpoints using{' '}
            <a
              href="https://chainlist.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline cursor-pointer flex items-center gap-0.5 text-sm hover:text-white/80 transition-all duration-200"
            >
              Chainlist <ArrowUpRight size={15} />
            </a>
          </p>
          <p className="flex items-center gap-1 font-medium tracking-wide text-base">
            • Learn more in the{' '}
            <a
              href="https://hyperliquid.gitbook.io/hyperliquid-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline cursor-pointer flex items-center gap-0.5 text-sm hover:text-white/80 transition-all duration-200"
            >
              Hyperliquid Docs <ArrowUpRight size={15} />
            </a>
          </p>
        </div>

        <p className="bg-[#ff00004e] text-white font-semibold rounded-md px-3 py-2 text-sm tracking-wide mb-4">
          Until your RPC is stable, trading and bridging may not work as
          expected.
        </p>
      </div>
    </Modal>
  );
};
