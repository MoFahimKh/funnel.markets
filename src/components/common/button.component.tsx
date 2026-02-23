import { motion, Variants } from 'framer-motion';
import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  className?: string;
  motionProps?: {
    variants?: Variants;
    whileHover?: any;
    whileTap?: any;
  };
}
const Button: React.FC<ButtonProps> = ({ icon, children, className = '', motionProps, ...htmlButtonProps }) => {
  const defaultVariants: Variants = {
    initial: { scale: 1 },
    hover: { scale: 1.01 },
    tap: { scale: 1 },
  };

  return (
    <motion.button
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      variants={motionProps?.variants ?? defaultVariants}
      {...(motionProps?.whileHover && { whileHover: motionProps.whileHover })}
      {...(motionProps?.whileTap && { whileTap: motionProps.whileTap })}
      className={[
        'rounded-default flex transform items-center justify-center space-x-2 bg-[#F5F5F5] px-4 py-2 text-xs font-medium text-black transition-all duration-200 hover:scale-[1.01] hover:shadow-lg active:scale-95',
        htmlButtonProps.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...htmlButtonProps}>
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children && <span>{children}</span>}
    </motion.button>
  );
};

export default Button;
