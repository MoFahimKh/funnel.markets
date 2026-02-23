import useIsMobile from '@/hooks/useIsMobile';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { BlackOverlayStrip } from '../common/blackOverlay.component';

export const SocialSection = () => {
  const router = useRouter();
  const ref = useRef(null);
  const isMobile = useIsMobile();
  const isInView = useInView(ref, {
    once: true,
    margin: isMobile ? '-70px' : '-300px',
  });
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '15%']);
  const backgroundScale = useTransform(scrollYProgress, [0, 0.5, 1], [1, 1.05, 1.1]);

  const titleScale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.95, 1, 1, 1.02]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0.8, 1, 1, 0.9]);

  const textRotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-15, 0, 15]);

  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [8, 0, -8]);
  const rotateY = useTransform(scrollYProgress, [0, 1], [0, 3]);

  return (
    <motion.div
      ref={ref}
      className="relative flex min-h-[85vh] w-full flex-col items-center justify-center overflow-hidden py-10 md:min-h-[95vh]"
      style={{
        rotateX,
        rotateY,
        perspective: 1000,
      }}>
      <BlackOverlayStrip
        position="top"
        height={10}
      />

      <motion.div
        className="absolute top-0 left-0 hidden h-full w-full md:block"
        style={{
          y: backgroundY,
          scale: backgroundScale,
        }}>
        <img
          src="/assets/images/landingPagev2/socialBg.png"
          alt=""
          className="h-full w-full object-cover opacity-80"
        />
      </motion.div>

      <motion.div
        className="absolute top-0 left-0 block h-full w-full md:hidden"
        style={{
          y: backgroundY,
          scale: backgroundScale,
        }}>
        <img
          src="/assets/images/landingPagev2/socialBgMobo.png"
          alt=""
          className="h-full w-full object-cover opacity-80"
        />
      </motion.div>

      <motion.p
        className="z-10 text-6xl font-normal tracking-wide text-white md:text-8xl"
        initial={{ opacity: 0, y: 100 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 100 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        style={{
          scale: titleScale,
          opacity: titleOpacity,
          rotateY: textRotateY,
        }}>
        Enter Funnel
      </motion.p>

      <motion.a
        href="/hype/core/HYPE"
        target="_blank"
        rel="noopener noreferrer"
        className="relative z-10 mt-8 mb-4 flex items-center justify-center overflow-hidden rounded-2xl border-[0.1px] border-white/20 bg-[#022d9280] px-4 py-2 text-2xl font-semibold uppercase backdrop-blur-xs transition-all duration-300 hover:scale-105 hover:bg-[#022d92] md:px-8 md:py-4 md:text-4xl"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={isInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        whileTap={{ scale: 0.95 }}>
        <motion.span
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}>
          Launch App
        </motion.span>
      </motion.a>

      <motion.div
        className="z-10 mt-6 flex items-center justify-center gap-8"
        initial={{ opacity: 0, y: 50 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
        transition={{ duration: 0.6, delay: 0.8 }}>
        {[
          {
            href: 'https://t.me/funnelmarkets',
            icon: '/assets/images/landingPagev2/telegram.png',
            alt: 'discord',
            delay: 0,
          },
          {
            href: 'https://x.com/funnel_markets',
            icon: '/assets/images/landingPagev2/x.png',
            alt: 'x',
            delay: 0.1,
          },
        ].map((social, index) => (
          <motion.div
            key={social.alt}
            initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{
              duration: 0.8,
              delay: 1 + social.delay,
              type: 'spring',
              stiffness: 200,
            }}>
            <Link
              href={social.href}
              target="_blank"
              className="group relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-white transition-all duration-300">
              <motion.img
                src={social.icon}
                alt={social.alt}
                className="relative z-10 h-7 w-7 object-contain"
                whileHover={{
                  scale: 1.2,
                  rotate: 6,
                  filter: 'brightness(1.2)',
                }}
              />
            </Link>
          </motion.div>
        ))}
      </motion.div>

      <BlackOverlayStrip
        position="bottom"
        height={10}
      />
    </motion.div>
  );
};
