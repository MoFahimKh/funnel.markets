import { useRef, memo, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import { Dot } from 'lucide-react';
import { BlackOverlayStrip } from '../common/blackOverlay.component';

const cardData = [
  {
    title: 'Monitor',
    borderColor: 'border-[#457b9d80]',
    bgColor: 'bg-[#1d355799]',
    imageSrc: '/assets/images/landingPagev2/monitor.png',
    imageContainerClass: 'absolute -bottom-16 sm:-bottom-20 md:-bottom-35 left-0 w-full',
    imageClass: 'w-full h-full object-cover scale-x-[120%] relative left-6 sm:left-8 md:left-11',
    features: [
      'Track any Hyperliquid Spot asset - across HyperCore & HyperEVM',
      'Smart watchlists for tokens, pairs, and deployers',
      'See all active points programs tied to that asset or DEX',
    ],
  },
  {
    title: 'Analyse',
    borderColor: 'border-[#83C5BE80]',
    bgColor: 'bg-[#006d7799]',
    imageSrc: '/assets/images/landingPagev2/analyse.png',
    imageContainerClass: 'absolute bottom-0 left-0 w-full',
    imageClass: 'w-full h-full object-cover',
    features: [
      'Cross-ecosystem analytics (HyperCore + HyperEVM)',
      'Liquidity, depth, top traders, LP burn, flows',
      'Bubble maps & AI-powered asset health checks (coming soon)',
    ],
  },
  {
    title: 'Trade',
    borderColor: 'border-[#B5179E80]',
    bgColor: 'bg-[#7209B799]',
    imageSrc: '/assets/images/landingPagev2/trade.png',
    imageContainerClass: 'absolute bottom-0 left-0 w-full',
    imageClass: 'w-full h-full object-cover',
    features: [
      '1-click trading across HyperCore Spot & HyperEVM DEXs',
      'Smart routing that finds the best depth & execution',
      'Highlighted points-earning paths for maximum rewards',
    ],
  },
];

const TradeCard = memo(
  ({
    card,
    index,
    scrollProgress,
    isMobile,
  }: {
    card: (typeof cardData)[number];
    index: number;
    scrollProgress: any;
    isMobile?: boolean;
  }) => {
    const cardScale = useTransform(
      scrollProgress,
      [0.2, 0.4 + index * 0.05, 0.6 + index * 0.05, 0.9],
      isMobile ? [1, 1.02, 1.02, 1] : [0.8, 0.8, 1, 1.02],
    );

    const imageY = useTransform(scrollProgress, [0.3, 1], ['10%', '-10%']);

    const borderGlow = useTransform(
      scrollProgress,
      isMobile
        ? [0.1 + index * 0.05, 0.3 + index * 0.05, 0.4 + index * 0.05]
        : [0.3 + index * 0.05, 0.6 + index * 0.05, 0.9 + index * 0.05],
      isMobile ? [0, 1, 1] : [0, 1, 0.5],
    );

    return (
      <motion.div
        className={`md:w-[30rem] md:h-[27rem] w-[20rem] h-[24rem] border-2 rounded-lg flex-shrink-0 relative overflow-hidden ${card.borderColor} ${card.bgColor}`}
        style={{
          scale: cardScale,
        }}
      >
        <motion.div className={card.imageContainerClass} style={{ y: imageY }}>
          <motion.img
            src={card.imageSrc}
            alt={`${card.title} visual`}
            className={card.imageClass}
            loading="lazy"
            style={{
              filter: useTransform(
                scrollProgress,
                [0.4 + index * 0.05, 0.6 + index * 0.05],
                ['brightness(0.8)', 'brightness(1.1)'],
              ),
            }}
          />
        </motion.div>

        <motion.div
          className={`flex items-center justify-between border-b-2 px-4 py-3 sm:px-6 sm:py-4 ${card.borderColor} bg-black/20 backdrop-blur-sm`}>
          <motion.p className="text-lg font-semibold text-white sm:text-xl">{card.title}</motion.p>
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.7, 1, 0.7],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: index * 0.5,
            }}>
            <Dot
              className="text-white"
              size={21}
              strokeWidth={10}
            />
          </motion.div>
        </motion.div>

        <div className="flex flex-col items-start gap-4 p-6 relative z-10">
          {card.features.map((feature, featureIndex) => (
            <motion.div
              key={feature}
              className="text-white font-normal tracking-wider text-lg md:text-xl flex gap-2"
              style={{
                opacity: useTransform(
                  scrollProgress,
                  [
                    0.3 + index * 0.05 + featureIndex * 0.02,
                    0.6 + index * 0.05 + featureIndex * 0.02,
                  ],
                  isMobile ? [1, 1] : [0, 1],
                ),
                x: useTransform(
                  scrollProgress,
                  [
                    0.3 + index * 0.05 + featureIndex * 0.02,
                    0.6 + index * 0.05 + featureIndex * 0.02,
                  ],
                  isMobile ? [0, 0] : [-20, 0],
                ),
              }}
            >
              <motion.p>
                <Dot
                  className="text-white relative top-2 flex-shrink-0"
                  size={13}
                  strokeWidth={10}
                />
              </motion.p>
              <span>{feature}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    );
  },
);

const TradeSection = () => {
  const componentRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const isInView = useInView(componentRef, {
    once: true,
    margin: isMobile ? '-70px' : '-170px',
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

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '5%']);
  const backgroundScale = useTransform(scrollYProgress, [0, 1], [1, 1.05]);

  const titleY = useTransform(
    scrollYProgress,
    [0, 0.15, 0.3],
    isMobile ? [0, -200, -270] : [0, -200, -320],
  );

  const titleScale = useTransform(
    scrollYProgress,
    [0, 0.15, 0.3],
    [1.1, 1, 0.9],
  );

  const titleOpacity = useTransform(
    scrollYProgress,
    [0, 0.1, 0.85, 1],
    [1, 1, 1, 0.7],
  );

  const descriptionOpacity = useTransform(
    scrollYProgress,
    [0, 0.2, 0.85, 1],
    [0.7, 1, 1, 0.7],
  );

  const descriptionY = useTransform(
    scrollYProgress,
    [0.1, 0.2, 0.3],
    [20, 0, -10],
  );

  const x = useTransform(
    scrollYProgress,
    [0, 0.9],
    ['100%', isMobile ? '-175%' : '-75%'],
  );

  const cardContainerOpacity = useTransform(
    scrollYProgress,
    isMobile ? [0, 0.35] : [0.2, 0.4],
    isMobile ? [0, 1] : [0, 1],
  );

  return (
    <div ref={scrollTargetRef} className="relative h-[300vh]">
      <div className="sticky top-0 h-screen w-full flex flex-col items-center justify-center overflow-hidden">
        <BlackOverlayStrip position="top" />

        <motion.div
          className="absolute top-0 left-0 w-full h-full"
          style={{
            y: backgroundY,
            scale: backgroundScale,
          }}
        >
          <img
            src="/assets/images/landingPagev2/tradeBg.webp"
            alt="Abstract background"
            className="w-full h-full object-cover opacity-50"
            loading="lazy"
          />
        </motion.div>

        <motion.div
          className="z-20 flex flex-col items-center justify-center"
          style={{
            y: titleY,
            scale: titleScale,
            opacity: titleOpacity,
          }}
        >
          <motion.button
            ref={componentRef}
            className="mb-4 flex !cursor-default items-center justify-center gap-2 rounded-full border border-[#45454520] bg-[#161616] px-3 py-1 backdrop-blur-sm sm:mb-5 sm:gap-3 sm:px-4"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={
              isInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }
            }
            transition={{ duration: 1, type: 'spring', stiffness: 100 }}
            whileHover={{
              scale: 1.05,
              boxShadow: '0 0 30px rgba(151, 252, 228, 0.3)',
            }}
          >
            <motion.img
              src="/assets/images/landingPagev2/tradeColor.svg"
              alt="Trade icon"
              className="h-3.5 w-3.5 object-contain sm:h-4.5 sm:w-4.5"
              transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
            />
            <p className="bg-gradient-to-r from-[#97FCE4] via-[#60F696] to-[#00DDFF] bg-clip-text text-xl text-transparent sm:text-2xl">
              Trade
            </p>
          </motion.button>

          <motion.p
            className="mx-auto w-[90%] text-center text-lg font-light text-white sm:w-[70%] md:w-[60%]"
            style={{
              opacity: descriptionOpacity,
              y: descriptionY,
            }}>
            <span>
              All Hyperliquid assets on a single interface - with smart routing across HyperCore Spot & HyperEVM for the
              best execution every time.
            </span>
          </motion.p>
        </motion.div>

        <motion.div
          className="absolute inset-0 flex items-center"
          style={{
            opacity: cardContainerOpacity,
          }}>
          <div className="relative top-14 mx-auto w-full max-w-screen pl-4 md:top-0">
            <motion.div
              className="flex items-center gap-4 px-4 py-2 sm:gap-6 md:gap-8"
              style={{ x }}>
              <div className="hidden h-[20rem] min-w-[8rem] sm:h-[23rem] sm:min-w-[15rem] md:block md:h-[25rem] md:min-w-[20rem] lg:h-[27rem] lg:min-w-[25rem] xl:min-w-[30rem]" />

              {cardData.map((card, index) => (
                <TradeCard
                  key={index}
                  card={card}
                  index={index}
                  scrollProgress={scrollYProgress}
                  isMobile={isMobile}
                />
              ))}
            </motion.div>
          </div>
        </motion.div>

        <BlackOverlayStrip position="bottom" />
      </div>
    </div>
  );
};

export default memo(TradeSection);
