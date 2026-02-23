'use client';
import React, { useState } from 'react';
import { Copy, Check, Share } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CopyWithFeedbackProps {
  textToCopy: string;
  size?: number;
  className?: string;
  successMessage?: string;
  showMessage?: boolean;
  onCopy?: () => void;
  shareIcon?: boolean;
}

const CopyWithFeedback: React.FC<CopyWithFeedbackProps> = ({
  textToCopy,
  size = 12,
  className = '',
  successMessage = 'Copied!',
  showMessage = true,
  onCopy,
  shareIcon = false,
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setShowTooltip(true);

      if (onCopy) {
        onCopy();
      }

      setTimeout(() => {
        setIsCopied(false);
        setShowTooltip(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="relative inline-block shrink-0 px-0.5">
      <motion.button
        onClick={handleCopy}
        className={`cursor-pointer outline-none border-none transition-colors duration-200 hover:text-white ${className} shrink-0`}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        title={isCopied ? 'Copied!' : 'Copy to clipboard'}
      >
        <AnimatePresence mode="wait">
          {isCopied ? (
            <motion.div
              key="check"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 180 }}
              transition={{ duration: 0.2 }}
            >
              <Check size={size} className="text-green-500" />
            </motion.div>
          ) : (
            <motion.div
              key="copy"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ duration: 0.2 }}
            >
              {shareIcon ? (
                <Share
                  size={size}
                  className="text-muted hover:text-white transition-colors"
                />
              ) : (
                <Copy
                  size={size}
                  className="text-muted hover:text-white transition-colors"
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {showMessage && showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.8 }}
            animate={{ opacity: 1, y: -5, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-green-600 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10"
          >
            <div className="relative">
              {successMessage}
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent border-t-green-600"></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CopyWithFeedback;
