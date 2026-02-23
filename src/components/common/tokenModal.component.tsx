import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TokenIcon } from './tokenIcon.component';

export const TokenModal = ({
  isOpen,
  onClose,
  onTokenSelect,
  tokens,
  setTokens,
}: any) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleClickOutside = (event: any) => {
    event.stopPropagation();
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const filteredTokens = useMemo(() => {
    const sortedByFavorite = [...tokens].sort(
      (a, b) => Number(b.isFavorite) - Number(a.isFavorite),
    );
    if (!searchTerm) {
      return sortedByFavorite;
    }
    return sortedByFavorite.filter(
      (token) =>
        token.name?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
        token.symbol?.toLowerCase()?.includes(searchTerm?.toLowerCase()),
    );
  }, [searchTerm, tokens]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClickOutside}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-[#0D0D0F] rounded-md border border-default w-[28rem]"
          >
            <div className="flex items-center justify-start gap-2 border-b py-2.5 border-default px-6">
              <ArrowLeft
                size={16}
                strokeWidth={2}
                onClick={onClose}
                className="cursor-pointer hover:text-gray-300 transition-colors"
              />
              <h2 className="text-white font-bold uppercase">Select a token</h2>
            </div>
            <div className="px-6 flex flex-col pt-6 pb-4 gap-4">
              <div className="flex items-center justify-between bg-[#1B1B1B] rounded-md h-8 px-3">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent placeholder:text-[#727272] placeholder:capitalize text-white outline-none w-full h-full text-sm font-medium"
                  placeholder="Search by name or paste address"
                />
                <Search size={14} color="#727272" />
              </div>
              <div className="w-full h-full max-h-[40vh] overflow-y-auto space-y-2 invisible-scroll p-1">
                {filteredTokens.map((token, idx) => (
                  <motion.div
                    key={idx}
                    onClick={() => onTokenSelect(token)}
                    className="flex items-center justify-between py-2 px-3 rounded-md bg-[var(--color-card-secondary)] cursor-pointer hover:bg-[#2B2B2B] transition-colors duration-200"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center gap-3">
                      <TokenIcon src={token.image} symbol={token.symbol} />
                      <div className="flex flex-col">
                        <p className="text-white font-semibold text-sm">
                          {token.name}
                        </p>
                        <p className="text-gray-400 font-medium text-sm">
                          {token.symbol}
                        </p>
                      </div>
                    </div>
                    {/* <Star
                      size={18}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFavoriteToggle(token.id);
                      }}
                      fill={token.isFavorite ? '#FFD700' : 'none'}
                      className={`transition-colors cursor-pointer ${
                        token.isFavorite
                          ? 'text-yellow-400'
                          : 'text-white/50 hover:text-white/70'
                      }`}
                    /> */}
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
