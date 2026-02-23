'use client';
import React, { useState, useEffect } from 'react';
import loaderAnimation from '../../../public/assets/animations/Acc8Opening.json';
import loaderAnimationMobile from '../../../public/assets/animations/Acc8MobileOpening.json';
import FunnelLoadingAnimationV3 from '../../../public/assets/animations/FunnelLoadingV3.json';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import useIsMobile from '@/hooks/useIsMobile';

const Lottie = dynamic(() => import('lottie-react'), {
  ssr: false,
});

export const Loader = ({
  onComplete,
  loop,
}: {
  onComplete: () => void;
  loop: boolean;
}) => {
  const [animationComplete, setAnimationComplete] = useState(false);
  const isMobile = useIsMobile();

  const handleComplete = () => {
    if (!animationComplete) {
      setAnimationComplete(true);
      setTimeout(() => {
        onComplete();
      }, 300);
    }
  };

  return (
    <motion.div
      className="fixed w-screen h-screen z-[1000] inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: animationComplete ? 0 : 1 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="h-full w-full flex items-center justify-center"
      >
        {!isMobile && (
          <Lottie
            animationData={loaderAnimation}
            loop={loop}
            autoplay={true}
            onComplete={handleComplete}
            className="w-full h-full"
            rendererSettings={{
              preserveAspectRatio: 'xMidYMid slice',
            }}
          />
        )}

        {isMobile && (
          <Lottie
            animationData={loaderAnimationMobile}
            loop={loop}
            autoplay={true}
            onComplete={handleComplete}
            className="w-full h-full"
            rendererSettings={{
              preserveAspectRatio: 'xMidYMid slice',
            }}
          />
        )}
      </motion.div>
    </motion.div>
  );
};

export const ComponentLoader = ({
  width,
  height,
}: {
  width?: number;
  height?: number;
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center main-bg overflow-hidden">
      <Lottie
        animationData={FunnelLoadingAnimationV3}
        loop={true}
        autoplay={true}
        style={{
          width: width ? `${width}px` : '100%',
          height: height ? `${height}px` : '100%',
        }}
      />
    </div>
  );
};
