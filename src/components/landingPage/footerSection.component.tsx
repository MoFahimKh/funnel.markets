import { useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { BlackOverlayStrip } from '../common/blackOverlay.component';
import useIsMobile from '@/hooks/useIsMobile';
import { PlusCircle } from 'lucide-react';

export const FooterSection = () => {
  const ref = useRef(null);
  const isMobile = useIsMobile();
  const isInView = useInView(ref, {
    once: true,
    margin: isMobile ? '-70px' : '-300px',
  });

  return (
    <motion.div
      ref={ref}
      className="py-10 w-full min-h-[95vh] relative flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <div className="absolute top-16 w-full h-full">
        <img
          src="/assets/images/landingPagev2/footerBg.webp"
          alt=""
          className="w-full h-full object-cover md:opacity-90 opacity-80 md:object-top object-bottom"
        />
      </div>

      <motion.div
        className="max-w-[95vw] sm:max-w-[85vw] lg:max-w-[75vw] w-full rounded-xl sm:rounded-2xl flex flex-col md:flex-row items-start justify-between p-6 sm:p-8 lg:px-20 lg:py-12 backdrop-blur-sm bg-black/50 z-20 relative md:top-10 gap-8 lg:gap-0"
        initial={{ opacity: 0, y: 100, rotateX: 45 }}
        animate={
          isInView
            ? { opacity: 1, y: 0, rotateX: 0 }
            : { opacity: 0, y: 100, rotateX: 45 }
        }
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        <div className="md:w-[60%] w-full flex flex-col justify-between md:h-[45vh] md:mb-0 mb-4">
          <div>
            <motion.p
              className="text-white  md:text-5xl text-4xl md:w-[80%] w-full leading-14 mb-10"
              initial={{ opacity: 0, x: -50 }}
              animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
              transition={{ duration: 0.6, delay: 0.4 }}>
              Looking to list on HyperLiquid?
            </motion.p>
            <motion.button
              className="flex flex-row items-center gap-1 font-medium bg-white rounded-lg py-1.5 px-3 text-black text-md md:text-base hover:bg-gray-200 transition-all duration-300 hover:scale-105"
              initial={{ opacity: 0 }}
              animate={isInView ? { opacity: 1 } : { opacity: 0 }}
              onClick={() => window.open('/discover/hip', '_blank', 'noopener,noreferrer')}
              transition={{ duration: 0.6, delay: 0.6 }}>
              <PlusCircle
                fill="black"
                color="white"
                className='size-4 md:size-5'
              />
              Create New listing
            </motion.button>
          </div>
          <div className="md:flex items-center gap-2 w-32 hidden">
            <img
              src="/assets/images/funnelLogo.svg"
              alt="Funnel Logo"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <motion.div
          className="md:w-[20%] hidden md:flex flex-col gap-5 text-white text-base pt-8 font-medium"
          initial={{ opacity: 0, x: 50 }}
          animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <p className="text-white/60 font-medium mb-2 uppercase">Learn</p>
          <Link
            href={'https://docs.funnel.markets/'}
            target="_blank"
            className="hover:text-blue-300 transition-colors"
          >
            Documentation
          </Link>
          <p className="text-muted relative cursor-not-allowed">
            Whitepaper
            <span className="absolute -top-2 left-13 rotate-10 rounded-xl bg-[#60f69780] px-2 text-xs text-white">
              Soon
            </span>
          </p>
        </motion.div>

        <motion.div
          className="md:w-[20%] hidden md:flex flex-col gap-5 text-white text-base pt-8 font-medium"
          initial={{ opacity: 0, x: 50 }}
          animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <p className="text-white/60 font-medium mb-2 uppercase">Community</p>
          <Link
            href={'https://t.me/funnelmarkets'}
            target="_blank"
            className="hover:text-blue-300 transition-colors"
          >
            Get in Touch
          </Link>
          <Link
            href={'https://x.com/funnel_markets'}
            target="_blank"
            className="hover:text-blue-300 transition-colors"
          >
            X/Twitter
          </Link>
          <Link
            href={'https://t.me/funnelmarkets'}
            target="_blank"
            className="hover:text-blue-300 transition-colors"
          >
            Telegram
          </Link>
        </motion.div>

        <div className="mb-2 flex w-full items-start justify-between px-4 md:hidden">
          <div className="flex w-1/2 flex-col gap-4 text-lg font-medium text-white">
            <p className="mb-2 font-medium text-white/60 uppercase">Learn</p>
            <Link
              href={'https://docs.funnel.markets/'}
              target="_blank"
              className="hover:text-blue-300 transition-colors"
            >
              Documentation
            </Link>
            <p className="text-muted relative">
              Whitepaper
              <span className="absolute -top-2 left-17 rotate-6 rounded-full bg-[#60f69780] px-2 text-xs text-white">
                Soon
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-4 text-white font-medium text-lg w-1/2 pl-5">
            <p className="text-white/60 font-medium mb-2 uppercase">
              Community
            </p>
            <Link
              href={'https://t.me/accelerateX'}
              target="_blank"
              className="hover:text-blue-300 transition-colors"
            >
              Get in Touch
            </Link>
            <Link
              href={'https://x.com/funnel_markets'}
              target="_blank"
              className="hover:text-blue-300 transition-colors"
            >
              X/Twitter
            </Link>
            <Link
              href={'https://t.me/funnelmarkets'}
              target="_blank"
              className="hover:text-blue-300 transition-colors"
            >
              Telegram
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 w-44 md:hidden flex-shrink-0 pl-4">
          <img
            src="/assets/images/funnelLogo.svg"
            alt="Funnel Logo"
            className="w-full h-full object-contain"
          />
        </div>
      </motion.div>
      <BlackOverlayStrip position="bottom" />
    </motion.div>
  );
};
