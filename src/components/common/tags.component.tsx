import { motion, useReducedMotion } from 'framer-motion';
import { JSX } from 'react';

export type TagType =
  | 'BEST APR'
  | 'BEST TVL'
  | 'BEST VOLUME'
  | 'SUPPORT'
  | 'BURN'
  | 'CREATOR'
  | '2X FUN POINTS'
  | 'LISTING'
  | '1.5X FUN POINTS';

interface TagsComponentProps {
  tag: TagType;
}

const TAG_STYLES: Record<
  TagType,
  {
    icon?: JSX.Element;
    className?: string;
    link?: string;
  }
> = {
  'BEST APR': {
    className: 'text-[#00FF26] !rounded-sm bg-[#065C004D] !text-[10px]',
  },
  'BEST TVL': {
    className: 'text-[#BE88FF] !rounded-sm bg-[#9702D74D] !text-[10px]',
  },
  'BEST VOLUME': {
    className: 'text-[#05BCFF] !rounded-sm bg-[#0250D74D] !text-[10px]',
  },
  SUPPORT: {
    icon: (
      <img
        src="/assets/icons/pools/support.svg"
        className="h-3 w-3 object-contain brightness-125"
      />
    ),
    className: 'bg-gradient-to-r from-[#ffee004c] to-[#cc99004c] text-[#FFEE00]',
    link: 'https://docs.funnel.markets/for-tokens/support-pools',
  },
  BURN: {
    icon: (
      <img
        src="/assets/icons/pools/burn.svg"
        className="h-3 w-3 object-contain brightness-125"
      />
    ),
    className: 'bg-gradient-to-r from-[#ee9b004c] to-[#FF17004c] text-[#EE9B00]',
    link: 'https://docs.funnel.markets/for-tokens',
  },
  CREATOR: {
    icon: (
      <img
        src="/assets/icons/pools/creator.svg"
        className="h-3 w-3 object-contain brightness-125"
      />
    ),
    className: 'bg-gradient-to-r from-[#C711994c] to-[#008CFF4c] text-[#DA00DE]',
    link: 'https://docs.funnel.markets/for-tokens',
  },
  LISTING: {
    icon: (
      <img
        src="/assets/icons/pools/hip.svg"
        className="h-3 w-3 object-contain brightness-125"
      />
    ),
    className: 'bg-gradient-to-r from-[#B5E48C4c] to-[#52B69A4c] text-[#B5E48C]',
    link: 'https://docs.funnel.markets/for-tokens/hypercore-tokens',
  },
  '2X FUN POINTS': {
    icon: (
      <div className="h-3 w-3 object-cover">
        <img
          src="/assets/icons/pools/points.svg"
          className="relative top-[1px] h-full w-full scale-150 object-contain brightness-125"
        />
      </div>
    ),
    className: 'bg-gradient-to-l from-[#000b3db2] to-[#0020b0b2] text-[#05A5FF]',
    link: 'https://docs.funnel.markets/rewards/fun-points',
  },
  '1.5X FUN POINTS': {
    icon: (
      <div className="h-3 w-3 object-cover">
        <img
          src="/assets/icons/pools/points.svg"
          className="relative top-[1px] h-full w-full scale-150 object-contain brightness-125"
        />
      </div>
    ),
    className: 'bg-gradient-to-l from-[#000b3db2] to-[#0020b0b2] text-[#05A5FF]',
    link: 'https://docs.funnel.markets/rewards/fun-points',
  },
};

export const TagsComponent: React.FC<TagsComponentProps> = ({ tag }) => {
  const tagData = TAG_STYLES[tag];

  if (!tagData) return null;

  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
      type="button"
      onClick={() => {
        if (tagData.link) {
          window.open(tagData.link, '_blank');
        }
      }}
      className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-full px-2 py-0.5 text-xs font-bold ${tagData.className}`}>
      {tagData.icon}
      {tag}
      {(tag === '2X FUN POINTS' || tag === '1.5X FUN POINTS') && !useReducedMotion() && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12"
          initial={{ x: '-120%' }}
          animate={{ x: ['-120%', '400%'] }}
          transition={{
            duration: 2.6,
            repeat: Infinity,
            repeatDelay: 1.2,
            ease: 'easeInOut',
          }}
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%)',
            mixBlendMode: 'overlay',
            opacity: 0.45,
          }}
        />
      )}
    </motion.button>
  );
};
