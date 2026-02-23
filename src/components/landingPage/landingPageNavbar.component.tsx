import { AnimatePresence, motion, type Variants } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { twMerge } from 'tailwind-merge';

export const Navbar = ({ isVisible }: { isVisible: boolean }) => {
  const router = useRouter();
  const [learnDropdDownSection, setLearnDropdDownSection] = useState<boolean>(false);
  const [communityDropdDownSection, setCommunityDropdDownSection] = useState<boolean>(false);

  const dropdownVariants: Variants = {
    hidden: {
      opacity: 0,
      y: -10,
      scale: 0.95,
      transition: {
        duration: 0.2,
        ease: [0, 0, 0.58, 1],
      },
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.3,
        ease: [0, 0, 0.58, 1],
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.2 },
    },
  };

  return (
    <>
      <motion.div
        className={twMerge(
          'fixed left-1/2 z-50 flex w-full max-w-[90vw] -translate-x-1/2 transform items-center justify-between rounded-2xl border-[0.1px] border-white/50 bg-white/10 px-4 py-2 backdrop-blur-sm transition-all duration-750 ease-in-out md:max-w-2xl md:px-6 md:py-4 xl:max-w-4xl',
          isVisible ? 'top-10 translate-y-0 opacity-100 md:top-15' : '-top-full -translate-y-4 opacity-0',
        )}>
        <motion.div
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.2, ease: [0, 0, 0.58, 1] }}
          className="flex w-28 items-center gap-2 md:w-32">
          <img
            src="/assets/images/funnelLogo.svg"
            alt="Funnel Logo"
            className="h-full w-full object-contain"
          />
        </motion.div>
        <div className="relative flex items-center gap-4 md:gap-6 lg:gap-8">
          <div
            className="group relative"
            onMouseEnter={() => setLearnDropdDownSection(true)}
            onMouseLeave={() => setLearnDropdDownSection(false)}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative hidden cursor-pointer text-lg font-semibold text-white transition-colors hover:text-blue-300 md:block">
              Learn
            </motion.button>
            <AnimatePresence>
              {learnDropdDownSection && (
                <motion.div
                  variants={dropdownVariants}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className="absolute top-full -left-10 w-[23rem] px-4 py-6">
                  <div className="z-60 flex flex-col items-start justify-center gap-2 rounded-xl border border-white/10 bg-black/70 p-2 backdrop-blur-sm">
                    <div className="absolute -top-2 left-10 h-2 w-20 bg-transparent"></div>
                    <motion.div
                      className="w-full"
                      variants={itemVariants}>
                      <Link
                        href={'https://docs.funnel.markets/'}
                        target="_blank"
                        className="flex w-full items-center gap-4 rounded-lg p-2 transition-colors hover:bg-white/5">
                        <motion.div
                          whileHover={{ scale: 1.05, rotate: 2 }}
                          transition={{ duration: 0.2, ease: [0, 0, 0.58, 1] }}
                          className="rounded-md bg-[#45454580] p-2">
                          <img
                            src="/assets/images/landingPagev2/docs.svg"
                            alt="Documentation Icon"
                            className="h-7 w-7 object-contain"
                          />
                        </motion.div>
                        <div className="font-medium text-white">
                          <p className="font-semibold">Documentation</p>
                          <p className="text-sm font-medium tracking-wide text-gray-300">
                            Technical guides to get started
                          </p>
                        </div>
                      </Link>
                    </motion.div>

                    <motion.div
                      variants={itemVariants}
                      className="flex w-full items-center gap-4 rounded-lg p-2">
                      <div className="rounded-md bg-[#45454580] p-2">
                        <img
                          src="/assets/images/landingPagev2/whitepaper.svg"
                          alt="Whitepaper Icon"
                          className="h-7 w-7 object-contain"
                        />
                      </div>
                      <div className="font-medium text-white">
                        <div className="flex items-center justify-between">
                          <p className="text-lg font-semibold">Whitepaper</p>
                          <span className="ml-2 rounded-full bg-[rgba(96,246,151,0.51)] px-1.5 text-sm text-white">
                            Soon
                          </span>
                        </div>
                        <p className="text-sm font-medium tracking-wide">Design and architecture of funnel</p>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div
            className="group relative"
            onMouseEnter={() => setCommunityDropdDownSection(true)}
            onMouseLeave={() => setCommunityDropdDownSection(false)}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="hidden cursor-pointer text-lg font-semibold text-white transition-colors hover:text-blue-300 md:block">
              Community
            </motion.button>
            <AnimatePresence>
              {communityDropdDownSection && (
                <motion.div
                  variants={dropdownVariants}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className="absolute top-full -left-10 w-[20rem] px-4 py-6">
                  <div className="z-60 flex flex-col items-start justify-center gap-2 rounded-xl border border-white/10 bg-black/70 p-2 backdrop-blur-sm">
                    <motion.div
                      className="w-full"
                      variants={itemVariants}>
                      <Link
                        href={'https://forms.gle/pz9NXxgPf8wJdqvy6'}
                        target="_blank"
                        className="group/item flex w-full cursor-pointer items-center gap-4 rounded-lg px-2 py-1 transition-all duration-200 hover:bg-white/5">
                        <motion.div
                          className="rounded-md bg-[#45454580] p-2"
                          whileHover={{ scale: 1.05, rotate: 2 }}
                          transition={{ duration: 0.2 }}>
                          <img
                            src="/assets/images/landingPagev2/chat.svg"
                            alt="Message Circle Icon"
                            className="h-7 w-7 object-contain"
                          />
                        </motion.div>
                        <div className="font-medium text-white">
                          <motion.p className="font-semibold transition-colors">Get in Touch</motion.p>
                          <p className="text-sm font-medium text-gray-300">Reach out to list on Funnel</p>
                        </div>
                      </Link>
                    </motion.div>

                    <motion.div
                      className="w-full"
                      variants={itemVariants}>
                      <Link
                        href={'https://x.com/funnel_markets'}
                        target="_blank"
                        className="group/item flex w-full items-center gap-4 rounded-lg px-2 py-1 transition-all duration-200 hover:bg-white/5">
                        <motion.div
                          className="rounded-md bg-[#45454580] p-2"
                          whileHover={{ scale: 1.05, rotate: -2 }}
                          transition={{ duration: 0.2 }}>
                          <svg
                            width="26"
                            height="26"
                            viewBox="0 0 24 24"
                            fill="#727272">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                        </motion.div>
                        <div className="font-medium text-white">
                          <motion.p className="font-semibold transition-colors">X/Twitter</motion.p>
                        </div>
                      </Link>
                    </motion.div>

                    <motion.div
                      className="w-full"
                      variants={itemVariants}>
                      <Link
                        href={'https://t.me/funnelmarkets'}
                        target="_blank"
                        className="group/item flex w-full items-center gap-4 rounded-lg px-2 py-1 transition-all duration-200 hover:bg-white/5">
                        <motion.div
                          className="rounded-md bg-[#45454580] p-1"
                          whileHover={{ scale: 1.05, rotate: 2 }}
                          transition={{ duration: 0.2 }}>
                          <svg
                            width="34"
                            height="34"
                            viewBox="0 0 24 24"
                            fill="#727272">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
                          </svg>
                        </motion.div>
                        <div className="font-medium text-white">
                          <motion.p className="font-semibold transition-colors">Telegram</motion.p>
                        </div>
                      </Link>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* <a
            href="/swap"
            target="_blank"
            rel="noopener noreferrer"
            className="uppercase md:bg-[#022D92] bg-[#1B1B1B] md:px-4 px-2 py-1.5 text-sm rounded-lg text-white font-semibold md:text-base hover:bg-[#0340B8] transition-all transform hover:scale-105 text-center md:text-left w-full md:w-auto duration-300"
          >
            LAUNCH APP
          </a> */}
          <LaunchButton />

          <button className="block shrink-0 md:hidden">
            <img
              src="/assets/images/landingPagev2/asterisk.svg"
              alt="menu"
              className="h-4 w-4 object-contain md:h-6 md:w-6"
            />
          </button>
        </div>
      </motion.div>
    </>
  );
};

const LaunchButton = () => {
  return (
    <button
      // onClick={() => window.open('/discover/hip', '_blank', 'noopener,noreferrer')}
      onClick={() => window.open('/hype/core/HYPE', '_blank', 'noopener,noreferrer')}>
      <p className="block w-full transform rounded-lg bg-[#1B1B1B] px-2 py-1.5 text-center text-sm font-semibold text-white uppercase transition-all duration-300 hover:scale-105 hover:bg-[#0340B8] md:w-auto md:bg-[#022D92] md:px-4 md:text-left md:text-base xl:hidden">
        LAUNCH APP
      </p>

      <motion.div
        className="rounded-default relative hidden w-[8.5rem] transform cursor-pointer items-center justify-center overflow-hidden bg-[#1B1B1B] py-2 transition-all hover:scale-105 hover:bg-[#0340B8] md:bg-[#022D92] xl:inline-flex"
        whileHover="hover"
        initial="rest"
        animate="rest">
        <p className="relative flex w-full items-center justify-center text-sm font-semibold text-white uppercase duration-300">
          <motion.span
            variants={{
              rest: { x: 0 },
              hover: { x: -5 },
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="relative">
            LAUNCH APP
          </motion.span>

          <motion.span
            variants={{
              rest: { opacity: 0, scale: 0, x: 0 },
              hover: { opacity: 1, scale: 1, x: 10 },
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="absolute right-[1.65rem] h-1.5 w-1.5 rounded-full bg-white"
          />
        </p>
      </motion.div>
    </button>
  );
};
