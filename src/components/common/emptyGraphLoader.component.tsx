import React from 'react';
import { motion } from 'framer-motion';
import EmptyGraphLoader from '../../../public/assets/animations/EmptyGraph.json';
import Lottie from 'lottie-react';

const EmptyLoader = () => {
  return (
    <motion.div
      className="md:absolute z-20 inset-0 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
    >
      <Lottie
        animationData={EmptyGraphLoader}
        loop={false}
        autoplay={true}
        className="max-h-full max-w-full object-cover opacity-50"
        style={{
          width: '100%',
          height: '100%',
        }}
      />
    </motion.div>
  );
};

export default EmptyLoader;
