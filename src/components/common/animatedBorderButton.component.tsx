'use client';
import React from 'react';
import { motion } from 'framer-motion';

const AnimatedBorderButton = ({
  children,
  className,
  href,
  newTab = false,
  onClick,
  ...rest
}: any) => {
  const borderWidth = '2px';
  const borderRadiusMd = '0.5rem';
  const innerBorderRadius = `calc(${borderRadiusMd} - ${borderWidth})`;

  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    if (onClick) {
      onClick(e);
    }

    if (href) {
      if (newTab) {
        window.open(href, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = href;
      }
    }
  };

  return (
    <motion.button
      {...rest}
      onClick={handleClick}
      className={`relative group rounded-lg cursor-pointer overflow-hidden ${
        className || ''
      }`}
      style={{
        padding: borderWidth,
        background: 'transparent',
        border: 'none',
        ...(rest.style || {}),
      }}
      whileHover={{ scale: 1.01, ...(rest.whileHover || {}) }}
      whileTap={{ scale: 0.95, ...(rest.whileTap || {}) }}
    >
      <motion.div
        className="absolute inset-0 w-full h-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-in-out"
        style={{
          zIndex: 1,
          borderRadius: 'inherit',
          backgroundImage:
            'conic-gradient(from var(--gradient-angle, 0deg), #ff0000, #ff7f00, #ffff00, #00ff00, #0000ff, #4b0082, #ee82ee, #ff0000)',
        }}
        initial={{ '--gradient-angle': '0deg' }}
        animate={{ '--gradient-angle': '360deg' }}
        transition={{
          duration: 4,
          ease: 'linear',
          repeat: Infinity,
          repeatType: 'loop',
        }}
      />

      <div
        className={`relative z-10 bg-white text-black px-3.5 py-1.5 flex items-center justify-center gap-3 w-full h-full tracking-tight`}
        style={{
          borderRadius: innerBorderRadius,
        }}
      >
        {children}
      </div>
    </motion.button>
  );
};

export default AnimatedBorderButton;
