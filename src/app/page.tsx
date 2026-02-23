'use client';

import { BlackOverlayStrip } from '@/components/common/blackOverlay.component';
import DeploySection from '@/components/landingPage/deploySection.component';
import { FooterSection } from '@/components/landingPage/footerSection.component';
import { Navbar } from '@/components/landingPage/landingPageNavbar.component';
import ListSection from '@/components/landingPage/listSection.component';
import { SocialSection } from '@/components/landingPage/socialSection.component';
import TradeSection from '@/components/landingPage/tradeSection.component';
import useNavbarVisibility from '@/hooks/useNavbarVisibility';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { useCallback, useRef } from 'react';

const page = () => {
  const isNavbarVisible = useNavbarVisibility();
  useSmoothScroll();

  const scrollToSection = useCallback((section: 'list' | 'deploy' | 'trade') => {
    const element = document.getElementById(`${section}-section`);
    if (!element) return;

    const navbarOffset = 80;
    const elementTop = element.getBoundingClientRect().top + window.scrollY;
    const targetPosition = elementTop - navbarOffset;

    window.scrollTo({
      top: targetPosition,
      behavior: 'smooth',
    });
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="relative">
        <div className="absolute inset-0 z-[-10] bg-black" />
        <Navbar isVisible={isNavbarVisible} />

        <HeroSection onScrollToSection={scrollToSection} />

        {/* Wrap each section in a div with an id */}
        <div id="list-section">
          <ListSection />
        </div>

        <div id="deploy-section">
          <DeploySection />
        </div>

        <div id="trade-section">
          <TradeSection />
        </div>

        <SocialSection />
        <FooterSection />
      </motion.div>
    </AnimatePresence>
  );
};

type HeroSectionProps = {
  onScrollToSection: (section: 'list' | 'deploy' | 'trade') => void;
};

const HeroSection = ({ onScrollToSection }: HeroSectionProps) => {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);
  const logoScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.8]);
  const logoOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const buttonsY = useTransform(scrollYProgress, [0, 0.5], [0, 150]);
  const textY = useTransform(scrollYProgress, [0, 0.5], [0, 170]);
  const gradientLineScale = useTransform(scrollYProgress, [0, 0.3], [1, 0]);

  const buttons = [
    {
      icon: '/assets/images/landingPagev2/migrate.svg',
      text: 'List',
      delay: 0,
      section: 'list' as const,
    },
    {
      icon: '/assets/images/landingPagev2/grad.svg',
      text: 'Deploy',
      delay: 0.2,
      section: 'deploy' as const,
    },
    {
      icon: '/assets/images/landingPagev2/trade.svg',
      text: 'Trade',
      delay: 0.1,
      section: 'trade' as const,
    },
  ];

  return (
    <motion.div
      ref={heroRef}
      className="relative flex min-h-[90vh] w-full flex-col items-center justify-end overflow-hidden md:min-h-[95vh]">
      <motion.div
        className="absolute inset-0 h-[100%] w-full"
        style={{ y: backgroundY }}>
        <img
          src="/assets/images/landingPagev2/bannerimage.webp"
          alt=""
          className="h-full w-full object-cover object-top"
        />
      </motion.div>

      <motion.div
        className="relative left-4 mb-8 w-[85%] md:left-10 md:mb-2 md:w-[70%] xl:w-[39%]"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
        style={{
          scale: logoScale,
          opacity: logoOpacity,
        }}>
        <img
          src="/assets/images/landingPagev2/hlNew.png"
          alt="Hyper Liquid"
          className="h-full w-full object-contain"
        />
      </motion.div>

      <motion.div
        className="z-10 mb-6 flex flex-wrap items-center justify-center gap-2 px-4 sm:gap-5 2xl:mb-8"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
        style={{ y: buttonsY }}>
        {buttons.map((button, index) => (
          <motion.button
            key={index}
            className="flex w-28 items-center justify-center gap-2 rounded-lg border-[1.5px] border-[#45454580] bg-[#0d0d0f99] px-3 py-1.5 text-white transition-all duration-300 hover:scale-105 hover:bg-[#0d0d0f] sm:w-36 sm:gap-3 sm:px-4 md:w-40"
            initial={{ opacity: 0, y: 20, rotateX: -15 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.6 + button.delay,
              type: 'spring',
              stiffness: 100,
            }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onScrollToSection(button.section)}>
            <img
              src={button.icon}
              alt=""
              className="h-3 w-3 object-contain md:h-5 md:w-5"
            />
            <p className="text-sm font-semibold sm:text-base md:text-lg">{button.text}</p>
          </motion.button>
        ))}
      </motion.div>

      <motion.div
        className="z-10 mx-auto mb-4 w-11/12 px-4 text-center text-base sm:w-2/3 sm:text-lg md:w-1/2 md:text-[1.35rem]"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6 }}
        style={{ y: textY }}>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1 }}>
          The unified interface for listing, deploying, and trading every asset across HyperCore & HyperEVM.
        </motion.p>
      </motion.div>

      <motion.div
        className="relative z-10 mb-6 flex flex-col items-center"
        initial={{ opacity: 0, scaleY: 0 }}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{ duration: 0.3, delay: 0.8 }}
        style={{ scaleY: gradientLineScale }}>
        <div className="absolute -top-4 flex flex-col items-center space-y-1">
          {[0, 1, 2].map((index) => (
            <motion.div
              key={index}
              className="h-1 w-1 rounded-full bg-gradient-to-b from-[#97FCE4] to-[#00DDFF]"
              animate={{
                opacity: [0, 1, 0],
                y: [0, 20, 40],
                scale: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: index * 0.3,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

        <motion.div
          className="relative h-8 w-0.5 rounded-full bg-gradient-to-b from-[#97FCE4] via-[#60F696] to-[#00DDFF] sm:h-10"
          animate={{
            boxShadow: [
              '0 0 10px rgba(151, 252, 228, 0.5)',
              '0 0 20px rgba(151, 252, 228, 0.8)',
              '0 0 10px rgba(151, 252, 228, 0.5)',
            ],
            filter: ['brightness(1)', 'brightness(1.2)', 'brightness(1)'],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}></motion.div>

        <motion.div
          className="mt-2"
          animate={{
            y: [0, 5, 0],
            opacity: [0.6, 1, 0.6],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}>
          <svg
            width="8"
            height="8"
            viewBox="0 0 16 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg">
            <path
              d="M1 1L8 8L15 1"
              stroke="url(#gradient)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient
                id="gradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%">
                <stop
                  offset="0%"
                  stopColor="#97FCE4"
                />
                <stop
                  offset="50%"
                  stopColor="#60F696"
                />
                <stop
                  offset="100%"
                  stopColor="#00DDFF"
                />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>
      </motion.div>

      <BlackOverlayStrip
        position="bottom"
        height={5}
      />
    </motion.div>
  );
};

export default page;
