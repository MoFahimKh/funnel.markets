'use client';

import { useFeatureUpdateStore } from '@/app/stores/featureUpdateStore';
import { getTour } from '@/constants/tour';
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'framer-motion';
import { ArrowLeft, ArrowRight, Book, Rocket, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef } from 'react';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';

const modalVariants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 20,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      damping: 25,
      stiffness: 300,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: {
      duration: 0.2,
      ease: 'easeInOut' as const,
    },
  },
};

const slideVariants = {
  enter: {
    opacity: 0,
    x: 20,
  },
  center: {
    opacity: 1,
    x: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 300,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    x: -20,
    transition: {
      duration: 0.2,
      ease: 'easeOut' as const,
    },
  },
};

interface MediaProps {
  media: any;
  title: string;
}

const MediaContent: React.FC<MediaProps> = ({ media, title }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (media?.type === 'video' && videoRef.current) {
      videoRef.current.load();
    }
  }, [media]);

  if (!media) return null;

  return (
    <div className="border-default relative h-auto w-full overflow-hidden rounded-xl border bg-black/20 sm:h-[280px] md:h-[340px]">
      {media.type === 'image' ? (
        <div className="relative h-full min-h-[200px] w-full">
          <Image
            src={media.src}
            alt={media.alt || title}
            fill
            className="object-cover"
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 90vw, 768px"
            quality={85}
          />
        </div>
      ) : media.type === 'video' ? (
        <video
          ref={videoRef}
          src={media.src}
          className="h-full w-full object-contain object-bottom md:object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
      ) : null}
    </div>
  );
};

const useMediaPreloader = (tour: any, currentIndex: number) => {
  useEffect(() => {
    if (!tour) return;

    const nextIndex = currentIndex + 1;
    if (nextIndex < tour.steps.length) {
      const nextStep = tour.steps[nextIndex];
      if (nextStep?.media) {
        if (nextStep.media.type === 'image') {
          const img = new window.Image();
          img.src = nextStep.media.src;
        } else if (nextStep.media.type === 'video') {
          const video = document.createElement('video');
          video.src = nextStep.media.src;
          video.preload = 'auto';
        }
      }
    }

    const prevIndex = currentIndex - 1;
    if (prevIndex >= 0) {
      const prevStep = tour.steps[prevIndex];
      if (prevStep?.media?.type === 'video') {
        const video = document.createElement('video');
        video.src = prevStep.media.src;
        video.preload = 'metadata';
      }
    }
  }, [tour, currentIndex]);
};

interface ProgressDotsProps {
  tour: any;
  currentStepIndex: number;
  isIntro: boolean;
  onStepChange: (index: number) => void;
}

const ProgressDots: React.FC<ProgressDotsProps> = ({ tour, currentStepIndex, isIntro, onStepChange }) => {
  if (!tour || isIntro) return null;

  const nonIntroSteps = tour.steps
    .map((step: any, index: number) => ({ step, originalIndex: index }))
    .filter(({ step }: any) => !step.intro);

  if (nonIntroSteps.length <= 1) return null;

  return (
    <div className="flex justify-center gap-1.5">
      {nonIntroSteps.map(({ originalIndex }: any, displayIndex: number) => (
        <button
          key={originalIndex}
          onClick={() => onStepChange(originalIndex)}
          className={twMerge(
            'h-2 w-2 touch-manipulation rounded-full transition-all duration-300 outline-none',
            originalIndex === currentStepIndex ? 'w-8 bg-white' : 'bg-white/30 hover:bg-white/50 active:bg-white/60',
          )}
          aria-label={`Go to step ${displayIndex + 1}`}
        />
      ))}
    </div>
  );
};

interface FooterProps {
  isIntro: boolean;
  isFirstStep: boolean;
  isLastStep: boolean;
  step: any;
  onPrev: () => void;
  onNext: () => void;
}

const ModalFooter: React.FC<FooterProps> = ({ isIntro, isFirstStep, isLastStep, step, onPrev, onNext }) => {
  if (isIntro) {
    return (
      <motion.div
        className="flex flex-row items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}>
        <span className="rounded-default border-default inline-flex items-center gap-2 border px-3 py-2 text-xs font-bold text-white">
          <Rocket
            size={16}
            className="text-[#00D395]"
          />
          {step.badgeText || 'New Feature!'}
        </span>

        {step.brandLogoSrc && (
          <Image
            src={step.brandLogoSrc}
            alt="Brand logo"
            width={100}
            height={24}
            className="h-5 w-auto opacity-90 transition-opacity hover:opacity-100 sm:h-6"
          />
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      className="border-default border-t px-4 py-3 sm:px-6 sm:py-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.2 }}>
      <div className="flex items-center justify-between gap-2">
        <motion.button
          onClick={onPrev}
          disabled={isFirstStep}
          className="card-bg rounded-default border-default flex touch-manipulation items-center gap-1 border px-2 py-2 text-[10px] font-semibold text-white uppercase disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:px-3 sm:text-xs"
          whileHover={!isFirstStep ? { scale: 1.05 } : {}}
          whileTap={!isFirstStep ? { scale: 0.95 } : {}}>
          <ArrowLeft
            size={14}
            className="sm:h-[15px] sm:w-[15px]"
          />
          <span className="xs:inline hidden">Previous</span>
          <span className="xs:hidden">Prev</span>
        </motion.button>

        <motion.a
          href="https://docs.funnel.markets"
          target="_blank"
          rel="noopener noreferrer"
          className="card-bg rounded-default border-default flex touch-manipulation items-center gap-1 border px-2 py-2 text-[10px] font-semibold text-white uppercase sm:gap-1.5 sm:px-3 sm:text-xs"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}>
          <Book
            size={14}
            className="sm:h-[15px] sm:w-[15px]"
          />
          Docs
        </motion.a>

        <motion.button
          onClick={onNext}
          className="rounded-default flex touch-manipulation items-center gap-1 bg-[#0031A3] px-2 py-2 text-[10px] font-semibold text-white uppercase sm:gap-1.5 sm:px-3 sm:text-xs"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}>
          {isLastStep ? 'Complete' : 'Next'}
          {!isLastStep && (
            <ArrowRight
              size={14}
              className="sm:h-[15px] sm:w-[15px]"
            />
          )}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default function FeatureUpdateModal() {
  const { open, tourId, stepIndex, close, next, prev, goTo } = useFeatureUpdateStore();
  const modalRef = useRef<HTMLDivElement>(null);

  const tour = tourId ? getTour(tourId) : undefined;
  const step = tour?.steps[stepIndex];
  const isIntro = !!step?.intro;
  const isLastStep = tour ? stepIndex === tour.steps.length - 1 : false;
  const isFirstStep = stepIndex === 0;

  useMediaPreloader(tour, stepIndex);

  useEffect(() => {
    if (open && tour) {
      tour.steps.slice(0, 3).forEach((step: any) => {
        if (step?.media) {
          if (step.media.type === 'image') {
            const img = new window.Image();
            img.src = step.media.src;
          } else if (step.media.type === 'video') {
            const video = document.createElement('video');
            video.src = step.media.src;
            video.preload = 'metadata';
          }
        }
      });
    }
  }, [open, tour]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!open) return;

      switch (e.key) {
        case 'Escape':
          close();
          break;
        case 'ArrowRight':
          if (!isIntro && !isLastStep) next();
          break;
        case 'ArrowLeft':
          if (!isIntro && !isFirstStep) prev();
          break;
        case 'Enter':
          if (isIntro) next();
          break;
      }
    },
    [open, close, next, prev, isIntro, isLastStep, isFirstStep],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (open && modalRef.current) {
      modalRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        close();
      }
    },
    [close],
  );

  const handleStepChange = useCallback(
    (newIndex: number) => {
      goTo(newIndex);
    },
    [goTo],
  );

  const hasProgressDots = !isIntro && tour && tour?.steps?.filter((s: any) => !s.intro).length > 1;

  if (typeof document === 'undefined') return null;

  return (
    <ClientPortal>
      <AnimatePresence>
        {open && tour && step && (
          <MotionConfig transition={{ type: 'spring', damping: 40, stiffness: 300 }}>
            <motion.div
              className="fixed inset-0 z-[999] bg-black/75 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}>
              <div
                onClick={handleBackdropClick}
                className="absolute inset-0 flex items-center justify-center p-2 sm:p-4">
                <LayoutGroup>
                  <motion.div
                    ref={modalRef}
                    tabIndex={-1}
                    layout
                    className="main-bg border-default relative max-h-[95vh] w-full max-w-3xl overflow-hidden overflow-y-auto rounded-lg border text-white shadow-2xl outline-none sm:max-h-[90vh] sm:rounded-xl"
                    variants={modalVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={close}
                      className="absolute top-1 right-1 z-10 touch-manipulation rounded-full bg-black/40 p-1.5 text-white/80 transition-all hover:bg-black/60 hover:text-white sm:top-4 sm:right-4 sm:p-2"
                      aria-label="Close modal">
                      <X
                        size={18}
                        className="sm:h-5 sm:w-5"
                      />
                    </button>

                    <motion.div
                      layout
                      className="px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4">
                      <div className="overflow-hidden">
                        <AnimatePresence
                          mode="popLayout"
                          initial={false}>
                          <motion.div
                            key={`step-${stepIndex}`}
                            variants={slideVariants}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            className="w-full">
                            <MediaContent
                              media={step.media}
                              title={step.title}
                            />

                            <div
                              className={`mt-4 sm:mt-6 ${isIntro ? 'grid grid-cols-1 gap-4 sm:gap-6' : 'text-center'}`}>
                              <div>
                                <h2
                                  className={`font-semibold ${
                                    isIntro ? 'text-lg sm:text-xl' : 'text-lg tracking-wide sm:text-xl'
                                  }`}>
                                  {step.title}
                                </h2>

                                <div
                                  className={twMerge(
                                    'flex',
                                    isIntro
                                      ? 'mt-2 flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4'
                                      : 'mt-2 items-start justify-center',
                                  )}>
                                  <p
                                    className={`text-muted flex items-center text-xs sm:text-[13px] ${
                                      isIntro ? 'max-w-lg' : 'mx-auto max-w-2xl'
                                    }`}
                                    style={{ whiteSpace: 'pre-line' }}>
                                    {step.body}
                                  </p>

                                  {isIntro && (
                                    <motion.button
                                      onClick={next}
                                      className="rounded-default w-full touch-manipulation bg-[#0031A3] px-4 py-2.5 text-sm font-semibold whitespace-nowrap sm:ml-4 sm:w-auto"
                                      whileHover={{ scale: 1.02, opacity: 0.9 }}
                                      whileTap={{ scale: 0.98 }}>
                                      {step.primaryCtaLabel || 'Get Started'}
                                    </motion.button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      {(step.previousUpdatesHref || hasProgressDots) && (
                        <motion.div
                          key="footerbar"
                          layout
                          className="mt-3 flex w-full items-center justify-between gap-2 sm:mt-4">
                          {step.previousUpdatesHref ? (
                            <motion.a
                              href={step.previousUpdatesHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.preventDefault()}
                              className="inline-block cursor-not-allowed text-[10px] font-semibold text-white/40 transition-colors sm:text-xs"
                              whileHover={{ x: 0 }}>
                              <span className="hidden sm:inline">See previous updates →</span>
                              <span className="sm:hidden">Previous →</span>
                            </motion.a>
                          ) : (
                            <div />
                          )}

                          {hasProgressDots && (
                            <ProgressDots
                              tour={tour}
                              currentStepIndex={stepIndex}
                              isIntro={isIntro}
                              onStepChange={handleStepChange}
                            />
                          )}
                        </motion.div>
                      )}
                    </motion.div>

                    <ModalFooter
                      isIntro={isIntro}
                      isFirstStep={isFirstStep}
                      isLastStep={isLastStep}
                      step={step}
                      onPrev={prev}
                      onNext={next}
                    />
                  </motion.div>
                </LayoutGroup>
              </div>
            </motion.div>
          </MotionConfig>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
}
