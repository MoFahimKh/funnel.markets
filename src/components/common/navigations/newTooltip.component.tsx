'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ClientPortal } from '../ClientPortal';

type Placement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'bottomLeft'
  | 'bottomRight'
  | 'topLeft'
  | 'topRight';

interface TooltipProps {
  children: React.ReactNode;
  text: React.ReactNode;
  placement?: Placement;
  toolTipClassName?: string;
  containerClassName?: string;
  link?: string;
  linkText?: string;
}

export const TooltipPortal: React.FC<TooltipProps> = ({
  children,
  text,
  placement = 'top',
  toolTipClassName,
  containerClassName,
  link,
  linkText = 'Learn More',
}) => {
  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (show && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const spacing = 8;
      let top = 0;
      let left = 0;

      switch (placement) {
        case 'top':
          top = rect.top - spacing;
          left = rect.left + rect.width / 2;
          break;
        case 'bottom':
          top = rect.bottom + spacing;
          left = rect.left + rect.width / 2;
          break;
        case 'left':
          top = rect.top + rect.height / 2;
          left = rect.left - spacing;
          break;
        case 'right':
          top = rect.top + rect.height / 2;
          left = rect.right + spacing;
          break;
        case 'bottomLeft':
          top = rect.bottom + spacing;
          left = rect.left;
          break;
        case 'bottomRight':
          top = rect.bottom + spacing;
          left = rect.right;
          break;
        case 'topLeft':
          top = rect.top - spacing;
          left = rect.left;
          break;
        case 'topRight':
          top = rect.top - spacing;
          left = rect.right;
          break;
      }

      setCoords({ top, left });
    }
  }, [show, placement]);

  return (
    <span
      ref={ref}
      className={containerClassName}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      style={{ display: 'inline-block' }}
    >
      {children}
      {typeof window !== 'undefined' && (
        <ClientPortal>
          <AnimatePresence>
            {show && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className={toolTipClassName}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  transform:
                    placement === 'top' || placement === 'bottom'
                      ? 'translateX(-50%)'
                      : placement === 'left' || placement === 'right'
                      ? 'translateY(-50%)'
                      : 'none',
                  background: '#222',
                  color: '#fff',
                  padding: '6px 10px',
                  borderRadius: 4,
                  fontSize: 12,
                  zIndex: 9999,
                  maxWidth: 420,
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                  lineHeight: 1.4,
                  display: '-webkit-box',
                  WebkitBoxOrient: 'vertical',
                  WebkitLineClamp: 3,
                  overflow: 'hidden',
                }}
              >
                {text}
                {link && (
                  <a
                    href={link}
                    className="ml-1 text-blue-400 text-xs font-medium underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {linkText}
                  </a>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </ClientPortal>
      )}
    </span>
  );
};
