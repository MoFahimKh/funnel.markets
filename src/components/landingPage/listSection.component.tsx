import { useTransform, motion, useInView, useScroll } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { BlackOverlayStrip } from '../common/blackOverlay.component';
import Image from 'next/image';
import useIsMobile from '@/hooks/useIsMobile';

const ListSection = () => {
  const ref = useRef(null);
  const containerRef = useRef(null);
  const isMobile = useIsMobile();
  const isInView = useInView(ref, {
    once: true,
    margin: isMobile ? '-70px' : '-300px',
  });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const blueAuraY = useTransform(scrollYProgress, [0, 1], ['20%', '-10%']);

  const textOpacity = useTransform(scrollYProgress, [0.1, 0.3], [0, 1]);
  const textY = useTransform(scrollYProgress, [0.1, 0.3], [50, 0]);

  const tokenAnimationProgress = useTransform(
    scrollYProgress,
    [0.3, 0.75],
    [0, 1],
  );

  const funnelScale = useTransform(
    scrollYProgress,
    [0.4, 0.8],
    isMobile ? [1, 1] : [1, 1.15],
  );
  const funnelY = useTransform(
    scrollYProgress,
    [0.4, 0.8],
    isMobile ? ['0%', '0%'] : ['0%', '-10%'],
  );

  const tokens = [
    {
      name: 'pepe', //1
      src: '/assets/images/landingPagev2/tokens/pepe.svg',
      scatteredPos: isMobile
        ? { x: -150, y: -150, scale: 0.9, rotate: -30 }
        : { x: -250, y: -150, scale: 0.9, rotate: -30 },
      funnelPos: isMobile
        ? { x: -100, y: -350, scale: 1, rotate: 0 }
        : { x: -110, y: -425, scale: 1, rotate: 0 },
      delay: 0.15,
    },
    {
      name: 'aave', //2
      src: '/assets/images/landingPagev2/tokens/aave.svg',
      scatteredPos: isMobile
        ? { x: -150, y: -250, scale: 0.9, rotate: 15 }
        : { x: -150, y: -250, scale: 0.9, rotate: 15 },
      funnelPos: isMobile
        ? { x: -40, y: -340, scale: 1, rotate: 0 }
        : { x: -20, y: -425, scale: 1, rotate: 0 },
      delay: 0.05,
    },
    {
      name: 'cootCat', //3
      src: '/assets/images/landingPagev2/tokens/coolCat.svg',
      scatteredPos: isMobile
        ? { x: -10, y: -290, scale: 0.9, rotate: -15 }
        : { x: -10, y: -290, scale: 0.9, rotate: -15 },
      funnelPos: isMobile
        ? { x: 110, y: -310, scale: 1, rotate: 0 }
        : { x: 100, y: -440, scale: 1, rotate: 0 },
      delay: 0,
    },
    {
      name: 'dogo', //4
      src: '/assets/images/landingPagev2/tokens/dogo.svg',
      scatteredPos: isMobile
        ? { x: 150, y: -200, scale: 0.9, rotate: 25 }
        : { x: 150, y: -250, scale: 0.9, rotate: 25 },
      funnelPos: isMobile
        ? { x: 20, y: -330, scale: 1, rotate: 0 }
        : { x: -65, y: -470, scale: 1, rotate: 0 },
      delay: 0.1,
    },
    {
      name: 'cat', //5
      src: '/assets/images/landingPagev2/tokens/cat.svg',
      scatteredPos: isMobile
        ? { x: 50, y: -250, scale: 0.9, rotate: -45 }
        : { x: 250, y: -150, scale: 0.9, rotate: -45 },
      funnelPos: isMobile
        ? { x: 60, y: -280, scale: 1, rotate: 0 }
        : { x: 70, y: -385, scale: 1, rotate: 0 },
      delay: 0.25,
    },
    {
      name: 'shiba', //6
      src: '/assets/images/landingPagev2/tokens/shiba.svg',
      scatteredPos: isMobile
        ? { x: -70, y: -220, scale: 0.7, rotate: 45 }
        : { x: -270, y: -270, scale: 0.7, rotate: 45 },
      funnelPos: isMobile
        ? { x: -40, y: -270, scale: 1, rotate: 0 }
        : { x: 0, y: -365, scale: 1, rotate: 0 },
      delay: 0.27,
    },
    {
      name: 'trump', //7
      src: '/assets/images/landingPagev2/tokens/trump.svg',
      scatteredPos: isMobile
        ? { x: -80, y: -300, scale: 0.7, rotate: 45 }
        : { x: -98, y: -350, scale: 0.7, rotate: 45 },
      funnelPos: isMobile
        ? { x: -50, y: -400, scale: 1, rotate: 0 }
        : { x: -65, y: -380, scale: 1, rotate: 0 },
      delay: 0.22,
    },
    {
      name: 'usdc', //8
      src: '/assets/images/landingPagev2/tokens/usdc.svg',
      scatteredPos: isMobile
        ? { x: 100, y: -320, scale: 0.7, rotate: 45 }
        : { x: 88, y: -350, scale: 0.7, rotate: 45 },
      funnelPos: isMobile
        ? { x: 60, y: -360, scale: 1, rotate: 0 }
        : { x: 0, y: -490, scale: 1, rotate: 0 },
      delay: 0.125,
    },
    {
      name: 'paw', //9
      src: '/assets/images/landingPagev2/tokens/paw.svg',
      scatteredPos: isMobile
        ? { x: 160, y: -290, scale: 0.7, rotate: 45 }
        : { x: 284, y: -250, scale: 0.7, rotate: 45 },
      funnelPos: isMobile
        ? { x: 20, y: -410, scale: 1, rotate: 0 }
        : { x: 40, y: -440, scale: 1, rotate: 0 },
      delay: 0.2,
    },
  ];

  return (
    <div ref={containerRef} className="relative h-[300vh]">
      <motion.div
        className="sticky top-0 h-screen w-full flex flex-col items-center py-6 sm:py-10 px-4 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className="z-20 flex flex-col items-center mb-8">
          <motion.button
            ref={ref}
            className="bg-[#161616] rounded-full px-3 sm:px-4 py-1 flex items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-5 backdrop-blur-sm border border-[#45454520] !cursor-default"
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={
              isInView
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 50, scale: 0.8 }
            }
            transition={{
              duration: 0.8,
              delay: 0.2,
              type: 'spring',
              stiffness: 100,
            }}
            whileHover={{
              scale: 1.05,
              boxShadow: '0 0 30px rgba(151, 252, 228, 0.3)',
            }}
          >
            <motion.img
              src="/assets/images/landingPagev2/migrateColor.svg"
              alt=""
              className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 object-contain"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            />
            <p className="text-transparent sm:text-2xl text-xl bg-clip-text bg-gradient-to-r from-[#97FCE4] via-[#60F696] to-[#00DDFF]">
              List
            </p>
          </motion.button>

          <motion.p
            className="sm:text-lg text-base font-light text-white md:w-[100%] sm:w-[70%] w-[90%] mx-auto text-center flex flex-col"
            style={{ opacity: textOpacity, y: textY }}
          >
            <motion.span
              initial={{ opacity: 0 }}
              animate={isInView ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              List your token on Hyperliquid Spot in just a few clicks! 
            </motion.span>
            <motion.span
              initial={{ opacity: 0 }}
              animate={isInView ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
            Buy the ticker, secure your market, and let Funnel handle the migration.
            </motion.span>
          </motion.p>
        </div>

        <div className="relative w-full flex items-center justify-center md:top-50 top-30">
          <motion.div
            className="relative z-10"
            style={{
              scale: funnelScale,
              y: funnelY,
            }}
          >
            <motion.img
              src="/assets/images/landingPagev2/emptyFunnelBlueVarient.png"
              alt="Migration Funnel"
              className="w-[400px] h-[400px] sm:w-[500px] sm:h-[400px] object-contain"
              initial={{ opacity: 0, rotateY: -10 }}
              animate={{ opacity: 1, rotateY: 0 }}
              transition={{ duration: 1, delay: 0.5 }}
            />
          </motion.div>

          {tokens.map((token, index) => {
            const currentX = useTransform(
              tokenAnimationProgress,
              [0, 0.3 + token.delay, 0.7 + token.delay, 1],
              [
                token.scatteredPos.x,
                token.scatteredPos.x,
                token.funnelPos.x,
                token.funnelPos.x,
              ],
            );

            const intermediateYOffset = isMobile ? 0 : 50;

            const currentY = useTransform(
              tokenAnimationProgress,
              [0, 0.3 + token.delay, 0.6 + token.delay, 1],
              [
                token.scatteredPos.y,
                token.scatteredPos.y,
                token.funnelPos.y + intermediateYOffset + 40,
                token.funnelPos.y + intermediateYOffset + 200,
              ],
            );

            const currentScale = useTransform(
              tokenAnimationProgress,
              [0, 0.3 + token.delay, 0.7 + token.delay, 1],
              [
                token.scatteredPos.scale,
                token.scatteredPos.scale,
                token.funnelPos.scale,
                0.7,
              ],
            );

            const currentRotate = useTransform(
              tokenAnimationProgress,
              [0, 0.3 + token.delay, 0.7 + token.delay, 1],
              [
                token.scatteredPos.rotate,
                token.scatteredPos.rotate,
                token.funnelPos.rotate,
                360,
              ],
            );

            return (
              <motion.div
                key={token.name}
                className="absolute z-20"
                style={{
                  x: currentX,
                  y: currentY,
                  scale: currentScale,
                  rotate: currentRotate,
                }}
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
              >
                <Image
                  src={token.src}
                  alt={token.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-lg rounded-full hover:scale-110 transition-transform duration-300 ease-in-out"
                  width={80}
                  height={80}
                  style={{
                    filter: 'drop-shadow(0 4px 20px rgba(151, 252, 228, 0.2))',
                  }}
                />
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="absolute bottom-0 -z-10 opacity-100 w-full h-[70vh] overflow-hidden hidden md:block"
          style={{
            y: blueAuraY,
          }}
        >
          <img
            src="/assets/images/landingPagev2/blueAura.png"
            alt=""
            className="w-full h-full relative left-12 scale-150 object-bottom"
          />
        </motion.div>

        <motion.div
          className="md:hidden block absolute bottom-0 -z-10 w-[50rem]"
          style={{
            y: blueAuraY,
          }}
        >
          <img
            src="/assets/images/landingPagev2/blueAuraMob.png"
            alt=""
            className="w-full h-full relative left-6"
          />
        </motion.div>
        <BlackOverlayStrip position="bottom" height={20} />
      </motion.div>
      <BlackOverlayStrip position="bottom" height={20} />
    </div>
  );
};

export default ListSection;
