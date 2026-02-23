'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface BubbleMapsModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenId: string | null;
}

export const BubbleMapsModal: React.FC<BubbleMapsModalProps> = ({
  isOpen,
  onClose,
  tokenId,
}) => {
  const modalVariants = {
    hidden: {
      opacity: 0,
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        type: 'spring',
        damping: 25,
        stiffness: 300,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      transition: {
        duration: 0.2,
      },
    },
  };

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] backdrop-blur-sm"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            className="bg-[#1D1D1D] rounded-xl w-full max-w-6xl h-[80dvh] relative border border-default mx-4 overflow-hidden"
            //@ts-expect-error : ignore this
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full h-full">
              {tokenId ? (
                <iframe
                  src={`https://bubble.acc8.dev/token/${tokenId}`}
                  className="w-full h-full rounded-xl"
                  frameBorder="0"
                  title="Bubble Maps"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-modals"
                  allow="clipboard-write"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-muted">
                  No token ID available
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
