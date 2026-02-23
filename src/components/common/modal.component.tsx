import React, { useEffect, useRef } from 'react';
import { ClientPortal } from './ClientPortal';
import { AnimatePresence, motion } from 'framer-motion';

interface ModalProps {
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  isOpen?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  title?: React.ReactNode;
  closeOnEsc?: boolean;
  closeOnBackdrop?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement>;
  className?: string;
  childClassName?: string;
}

export function Modal({
  children,
  onClose,
  wide = false,
  isOpen = true,
  size,
  title,
  closeOnEsc = true,
  closeOnBackdrop = true,
  initialFocusRef,
  className = '',
  childClassName = '',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  const resolvedSize = size || (wide ? 'lg' : 'md');
  const desktopWidthClass =
    resolvedSize === 'sm'
      ? 'md:max-w-md'
      : resolvedSize === 'md'
        ? 'md:w-[574px] md:max-w-[574px]'
        : resolvedSize === 'lg'
          ? 'md:max-w-3xl'
          : 'md:max-w-4xl';

  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !closeOnEsc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeOnEsc, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const el = initialFocusRef?.current || panelRef.current;
    if (el && 'focus' in el) setTimeout(() => el.focus(), 0);
  }, [isOpen, initialFocusRef]);

  useEffect(() => {
    if (!isOpen) return;
    const root = panelRef.current;
    interface FocusableElement extends HTMLElement {
      focus: () => void;
    }

    const handleFocus = (e: FocusEvent) => {
      if (!root) return;
      if (root.contains(e.target as Node)) return;

      const focusables = root.querySelectorAll<FocusableElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const first = focusables[0] as FocusableElement;
      if (first) first.focus();
      else root.focus();
    };
    document.addEventListener('focus', handleFocus, true);
    return () => document.removeEventListener('focus', handleFocus, true);
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return (
    <ClientPortal>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:justify-center"
          aria-modal="true"
          role="dialog"
          aria-labelledby={title ? 'modal-title' : undefined}
        >
            <motion.div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={closeOnBackdrop ? onClose : undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            className={`relative w-full mx-0 max-w-none rounded-t-2xl md:mx-4 ${desktopWidthClass} md:rounded-2xl border border-default bg-[#0D0D0F] p-0 shadow-2xl outline-none ${className}`}
            initial={{ opacity: 0, y: 250, scale: 0.98 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { type: 'spring', stiffness: 300, damping: 30 },
            }}
            exit={{ opacity: 0, y: 250, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`md:px-6 md:pb-6 md:pt-3 ${childClassName}`}>
              {children}
            </div>
          </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
}
