import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { BlackOverlayStrip } from '../common/blackOverlay.component';

const DEPLOY_TITLE = 'Deploy';
const DEPLOY_DESCRIPTION =
  'Funnel handles the end-to-end deployment, bridging, & ecosystem activation across HyperCore & HyperEVM.';
const DEPLOY_ICON_SRC = '/assets/images/landingPagev2/grad.svg';

const cardData = [
  {
    title: 'Seamless Cross-Chain Deployment',
    description: (
      <>
        <p>LayerZero-powered bridging across</p>
        <div className="mt-2 flex w-full flex-row items-center justify-between rounded-md border border-[#ED833D] bg-[#7F5539] px-2">
          <p className="text-[14px] leading-5 font-medium">Native Chain</p>
          <MoveHorizontal
            size={15}
            className="text-[#ED833D]"
          />
          <p className="text-[14px] leading-5 font-medium">HyperEVM</p>
          <MoveHorizontal
            size={15}
            className="text-[#ED833D]"
          />
          <p className="text-[14px] leading-5 font-medium">HyperCore</p>
        </div>
        <p className="mt-2 mb-8 leading-6">with 0 slippage, 0 fees, and no deployer friction.</p>
        <p className="leading-8">
          Once deployed, tokens are ready for instant Hyperliquid Spot listing and downstream integrations.
        </p>
      </>
    ),
    imageSrc: '/assets/images/landingPagev2/spot.png',
    borderColor: 'border-[#7F553980]',
    bgColor: 'bg-[#75330799]',
  },
  {
    title: 'Plug Into the Hyperliquid Ecosystem',
    description: (
      <>
        <p className="mb-8 leading-8">
          Instant access to the broader Hyperliquid stack - MMs, lending markets, vaults, & other HyperEVM protocols.
        </p>
        <p className="leading-8">
          Your asset enters Hyperliquid with infrastructure built to support long-term depth, usage, and adoption.
        </p>
      </>
    ),
    imageSrc: '/assets/images/landingPagev2/liquidity.png',
    borderColor: 'border-[#1B433280]',
    bgColor: 'bg-[#1b4332b2]',
  },
  {
    title: 'Perpetual Rev-Share from Orderbook Fees',
    description: (
      <>
        <p className="leading-8">
          Teams retain a significant share of Hyperliquid Spot orderbook fees for the markets they deploy - creating
          durable, on-chain revenue aligned with trading activity.
        </p>
      </>
    ),
    imageSrc: '/assets/images/landingPagev2/perp.png',
    borderColor: 'border-[#22223B80]',
    bgColor: 'bg-[#22223bb2]',
  },
];

const DeployCard = memo(
  ({
    card,
    index,
    scrollProgress,
    isMobile,
  }: {
    card: (typeof cardData)[0];
    index: number;
    scrollProgress: any;
    isMobile: boolean;
  }) => {
    if (isMobile) {
      return (
        <motion.div
          className={`relative h-[24rem] w-[20rem] flex-shrink-0 overflow-hidden rounded-xl border-2 ${card.borderColor} ${card.bgColor}`}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.2, duration: 0.6 }}>
          <div className="absolute right-0 bottom-0 -z-50 w-[60%]">
            <img
              src={card.imageSrc}
              alt={`${card.title} visual`}
              className="h-full w-full object-contain"
              loading="lazy"
            />
          </div>
          <div className={`relative flex items-center justify-between border-b-2 px-4 py-4 ${card.borderColor}`}>
            <p className="text-lg font-semibold text-white">
              {card.title}

              {/* {index === 2 && (
                <span className="absolute top-2 right-10 z-50 rotate-9 rounded-md bg-[#2d6e45] px-1.5 py-0.5 text-[8px] font-semibold text-white uppercase opacity-100 backdrop-blur-xl">
                  coming soon
                </span>
              )} */}
            </p>

            <motion.div className="absolute top-5 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-[#97FCE4] to-[#00DDFF] text-xs font-bold text-black">
              {index + 1}
            </motion.div>
          </div>
          <div className="z-50 px-4 py-2">{card.description}</div>
        </motion.div>
      );
    }

    const cardStartProgress = index * 0.2;
    const cardEndProgress = cardStartProgress + 0.2;

    const cardX = useTransform(
      scrollProgress,
      index === 0 ? [0, 0.2] : [cardStartProgress, cardEndProgress],
      index === 0 ? [0, 0] : [800, 0],
    );

    const cardRotation = useTransform(
      scrollProgress,
      index === 0 ? [0, 0.4, 0.6] : [cardStartProgress, cardEndProgress, cardEndProgress + 0.2],
      index === 0 ? [0, 0, 0] : [5, 0, -index * 2],
    );

    const cardScale = useTransform(
      scrollProgress,
      index === 0 ? [0, 0.1] : [cardStartProgress, cardEndProgress],
      [1, 1],
    );

    const cardOpacity = useTransform(
      scrollProgress,
      index === 0 ? [0, 0.1] : [cardStartProgress - 0.05, cardStartProgress + 0.1],
      [1, 1],
    );

    const cardZ = useTransform(scrollProgress, [0.6, 0.8], [10 + index, 10 - index]);

    const finalY = useTransform(scrollProgress, [0.6, 0.8], [0, -index * 20]);
    const finalX = useTransform(scrollProgress, [0.6, 0.8], [0, index * 30]);

    const glowIntensity = useTransform(
      scrollProgress,
      index === 0 ? [0, 0.1, 0.3, 0.7] : [cardStartProgress - 0.05, cardStartProgress + 0.1, cardEndProgress, 0.7],
      index === 0 ? [0.5, 1, 0.5, 0.3] : [0, 1, 0.8, 0.3],
    );

    return (
      <motion.div
        className={`absolute h-[30rem] w-[26rem] overflow-hidden rounded-xl border-2 ${card.borderColor} ${card.bgColor} backdrop-blur-md`}
        style={{
          x: useTransform(() => cardX.get() + finalX.get()),
          y: finalY,
          rotate: cardRotation,
          scale: cardScale,
          opacity: cardOpacity,
          zIndex: Math.round(cardZ.get()),
        }}>
        <motion.div
          className="absolute right-0 bottom-0 w-[60%]"
          style={{
            filter: useTransform(glowIntensity, [0, 1], ['brightness(0.9)', 'brightness(1.2)']),
          }}>
          <img
            src={card.imageSrc}
            alt={`${card.title} visual`}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </motion.div>

        <motion.div
          className={`flex items-center justify-between border-b-2 px-6 py-4 ${card.borderColor} bg-black/10 backdrop-blur-sm`}>
          <p className="relative text-xl font-semibold text-white">{card.title}</p>
        </motion.div>

        <div className="flex flex-col items-start gap-2 px-5 py-4">
          <motion.p
            className="z-20 text-xl leading-10 tracking-wider text-white"
            style={{
              opacity: useTransform(
                scrollProgress,
                index === 0 ? [0, 0.1] : [cardStartProgress + 0.1, cardEndProgress],
                [1, 1],
              ),
            }}>
            {card.description}
          </motion.p>
        </div>

        <motion.div
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#97FCE4] to-[#00DDFF] text-sm font-bold text-black"
          style={{
            opacity: glowIntensity,
            scale: useTransform(glowIntensity, [0, 1], [0.5, 1]),
          }}>
          {index + 1}
        </motion.div>

        <motion.div
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            background: useTransform(
              glowIntensity,
              [0, 1],
              [
                'radial-gradient(circle at 50% 50%, transparent 0%, transparent 100%)',
                'radial-gradient(circle at 50% 50%, rgba(151, 252, 228, 0.05) 0%, transparent 70%)',
              ],
            ),
          }}
        />
      </motion.div>
    );
  },
);

const DeploySection = () => {
  const componentRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const isInView = useInView(componentRef, {
    once: true,
    margin: isMobile ? '-70px' : '-200px',
  });

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);

    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  const scrollTargetRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: scrollTargetRef,
    offset: ['start start', 'end end'],
  });

  const mobileX = useTransform(scrollYProgress, [0.1, 0.8], ['0%', '-250%']);

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '-5%']);
  const backgroundScale = useTransform(scrollYProgress, [0, 1], [1, 1.05]);

  const headerOpacity = useTransform(scrollYProgress, [0, 0.1, 0.9, 1], [0.9, 1, 1, 0.7]);

  const headerY = useTransform(scrollYProgress, [0, 0.15, 0.3], ['18vh', '10vh', '0vh']);

  const headerScale = useTransform(scrollYProgress, [0, 0.15, 0.3], [1.1, 1, 0.9]);

  return (
    <div
      ref={scrollTargetRef}
      className="relative h-[300vh]">
      <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden">
        <BlackOverlayStrip position="top" />

        <motion.div
          className="absolute top-0 left-0 h-full w-full"
          style={{
            y: backgroundY,
            scale: backgroundScale,
          }}>
          <img
            src="/assets/images/landingPagev2/graduateBg.webp"
            alt="Abstract background"
            className="h-full w-full object-cover opacity-60"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-black/30" />
        </motion.div>

        <motion.button
          ref={componentRef}
          className="z-20 mb-4 flex !cursor-default items-center justify-center gap-2 rounded-full bg-[#161616] px-3 py-1 sm:mb-5 sm:gap-3 sm:px-4 md:hidden"
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.6 }}>
          <img
            src={DEPLOY_ICON_SRC}
            alt="Deploy icon"
            className="h-4.5 w-4.5 object-contain"
          />
          <p className="bg-gradient-to-r from-[#97FCE4] via-[#60F696] to-[#00DDFF] bg-clip-text text-2xl text-transparent">
            {DEPLOY_TITLE}
          </p>
        </motion.button>

        <motion.p
          className="z-20 mx-auto mb-10 block w-[90%] text-center text-lg font-light text-white sm:w-[70%] md:hidden"
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.6, delay: 0.2 }}>
          {DEPLOY_DESCRIPTION}
        </motion.p>

        {!isMobile && (
          <>
            <motion.div
              className="absolute top-[30%] left-[5%] z-30 max-w-[18rem] -translate-y-1/2 transform lg:left-[10%] lg:max-w-[28rem] xl:left-[20%]"
              // style={{ opacity: headerOpacity, y: headerY, scale: headerScale }}
              style={{ opacity: headerOpacity }}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1 }}>
              <motion.button
                className="mb-5 flex !cursor-default items-center justify-center gap-3 rounded-full border border-[#45454520] bg-[#161616] px-4 py-1 backdrop-blur-sm"
                whileHover={{
                  scale: 1.05,
                  boxShadow: '0 0 30px rgba(151, 252, 228, 0.3)',
                }}>
                <motion.img
                  src={DEPLOY_ICON_SRC}
                  alt="Deploy icon"
                  className="h-5 w-5 object-contain"
                  animate={{ rotate: [0, 360] }}
                  transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                />
                <p className="bg-gradient-to-r from-[#97FCE4] via-[#60F696] to-[#00DDFF] bg-clip-text text-2xl text-transparent">
                  {DEPLOY_TITLE}
                </p>
              </motion.button>
              <motion.p
                className="w-[80%] text-[1.08rem] leading-6 text-white"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.5 }}>
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7, duration: 0.6 }}>
                  Funnel handles the end-to-end deployment, bridging, & ecosystem activation across HyperCore &
                  HyperEVM.
                </motion.span>
              </motion.p>
            </motion.div>

            <div className="absolute top-1/2 right-14 h-[30rem] w-[26rem] -translate-y-1/2 transform xl:right-36">
              {cardData.map((card, index) => (
                <DeployCard
                  key={card.title}
                  card={card}
                  index={index}
                  scrollProgress={scrollYProgress}
                  isMobile={false}
                />
              ))}
            </div>
          </>
        )}

        {isMobile && (
          <div className="relative z-20 mx-auto w-full max-w-screen pl-4">
            <motion.div
              className="flex items-center gap-4 px-4 py-2"
              style={{ x: mobileX }}>
              <div
                className="h-[30rem] min-w-[16rem]"
                aria-hidden="true"
              />
              {cardData.map((card, index) => (
                <DeployCard
                  key={card.title}
                  card={card}
                  index={index}
                  scrollProgress={scrollYProgress}
                  isMobile={true}
                />
              ))}
            </motion.div>
          </div>
        )}

        <BlackOverlayStrip position="bottom" />
      </div>
    </div>
  );
};

export default memo(DeploySection);
