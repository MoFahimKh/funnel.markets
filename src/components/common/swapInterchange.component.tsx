import { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SwapButton({
  handleSwapTokens,
}: {
  handleSwapTokens: () => void;
}) {
  const [rotated, setRotated] = useState(false);

  const toggleRotation = () => {
    setRotated((prev) => !prev);
    handleSwapTokens();
  };

  return (
    <div className="flex items-center justify-between w-full px-6 my-1">
      <span className="border-b border-default w-full mx-auto"></span>

      <motion.button
        animate={{ rotate: rotated ? 180 : 0 }}
        transition={{ duration: 0.3 }}
        onClick={toggleRotation}
        className="w-6 h-6 rounded-full bg-white/50 flex items-center justify-center p-1 mx-3 hover:bg-white/70 transition-colors duration-200"
      >
        <ArrowUpDown size={15} strokeWidth={3} color="black" />
      </motion.button>

      <span className="border-b border-default w-full mx-auto"></span>
    </div>
  );
}
