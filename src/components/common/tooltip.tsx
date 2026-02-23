import { AnimatePresence, motion } from 'framer-motion';
import React, {
  useLayoutEffect,
  useRef,
  useState,
  CSSProperties,
  useEffect,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';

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

const BASE_MARGIN = 8;

export const Tooltip: React.FC<TooltipProps> = ({
  children,
  text,
  placement = 'top',
  toolTipClassName,
  containerClassName,
  link,
  linkText = 'Learn More',
}) => {
  if (!text) return <>{children}</>;

  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);

  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [actualPlacement, setActualPlacement] = useState<Placement>(placement);

  const isTouch =
    typeof window !== 'undefined' &&
    typeof matchMedia !== 'undefined' &&
    matchMedia('(pointer: coarse)').matches;

  const margin = `max(${BASE_MARGIN}px, env(safe-area-inset-left, 0px))`;

  const baseStyle: CSSProperties = {
    position: 'fixed',
    background: '#222',
    color: '#fff',
    padding: '6px 10px',
    borderRadius: 6,
    fontSize: 12,
    zIndex: 1000,
    width: 'max-content',
    maxWidth: 'min(320px, calc(100vw - 16px))',
    whiteSpace: 'normal',
    wordBreak: 'break-word',
    textAlign: 'left',
    pointerEvents: 'auto',
    boxShadow: '0 6px 24px rgba(0,0,0,0.2)',
  };

  const computePosition = useCallback(() => {
    if (!triggerRef.current) return;

    const trigger = triggerRef.current!;
    const tipEl = tipRef.current;

    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const tipW = tipEl?.offsetWidth ?? 200;
    const tipH = tipEl?.offsetHeight ?? 40;

    const MARGIN = BASE_MARGIN;

    const placements: Placement[] = [
      placement,
      ...(placement.startsWith('top')
        ? (['bottom', 'bottomLeft', 'bottomRight'] as Placement[])
        : []),
      ...(placement.startsWith('bottom')
        ? (['top', 'topLeft', 'topRight'] as Placement[])
        : []),
      ...(placement === 'left'
        ? (['right', 'top', 'bottom'] as Placement[])
        : []),
      ...(placement === 'right'
        ? (['left', 'top', 'bottom'] as Placement[])
        : []),
      ...(placement.endsWith('Left')
        ? (['top', 'bottom', 'right'] as Placement[])
        : []),
      ...(placement.endsWith('Right')
        ? (['top', 'bottom', 'left'] as Placement[])
        : []),
    ].filter((v, i, a) => a.indexOf(v) === i);

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const tryPlace = (p: Placement) => {
      let top = 0;
      let left = 0;

      switch (p) {
        case 'top':
          top = rect.top - tipH - 8;
          left = centerX - tipW / 2;
          break;
        case 'bottom':
          top = rect.bottom + 8;
          left = centerX - tipW / 2;
          break;
        case 'left':
          top = centerY - tipH / 2;
          left = rect.left - tipW - 8;
          break;
        case 'right':
          top = centerY - tipH / 2;
          left = rect.right + 8;
          break;
        case 'bottomLeft':
          top = rect.bottom + 8;
          left = rect.left;
          break;
        case 'bottomRight':
          top = rect.bottom + 8;
          left = rect.right - tipW;
          break;
        case 'topLeft':
          top = rect.top - tipH - 8;
          left = rect.left;
          break;
        case 'topRight':
          top = rect.top - tipH - 8;
          left = rect.right - tipW;
          break;
      }

      const clampedTop = Math.min(Math.max(top, MARGIN), vh - tipH - MARGIN);
      const clampedLeft = Math.min(Math.max(left, MARGIN), vw - tipW - MARGIN);

      const fits =
        top >= MARGIN &&
        left >= MARGIN &&
        top + tipH <= vh - MARGIN &&
        left + tipW <= vw - MARGIN;

      return {
        top: Math.round(clampedTop),
        left: Math.round(clampedLeft),
        fits,
      };
    };

    let chosen = tryPlace(placements[0]);
    let chosenPlacement = placements[0];

    if (!chosen.fits) {
      for (let i = 1; i < placements.length; i++) {
        const t = tryPlace(placements[i]);
        if (t.fits) {
          chosen = t;
          chosenPlacement = placements[i];
          break;
        }
      }
    }

    setCoords({ top: chosen.top, left: chosen.left });
    setActualPlacement(chosenPlacement);
  }, [placement]);

  useLayoutEffect(() => {
    if (!show) return;
    computePosition();
  }, [show, computePosition]);

  useEffect(() => {
    if (!show) return;
    let id1 = 0;
    let id2 = 0;
    id1 = requestAnimationFrame(() => {
      computePosition();
      id2 = requestAnimationFrame(() => {
        computePosition();
      });
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [show, computePosition]);

  useEffect(() => {
    if (!show) return;
    const onScroll = () => computePosition();
    const onResize = () => computePosition();
    const onOrient = () => computePosition();

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrient);

    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrient);
    };
  }, [show, computePosition]);

  useEffect(() => {
    if (!show || !tipRef.current) return;
    const el = tipRef.current;
    const ro = new ResizeObserver(() => {
      computePosition();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [show, computePosition]);

  useEffect(() => {
    if (!show) return;
    const onDocClick = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (
        !triggerRef.current?.contains(t) &&
        !tipRef.current?.contains(t as Node)
      ) {
        setShow(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShow(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('touchstart', onDocClick, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('touchstart', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [show]);

  const triggerHandlers = isTouch
    ? { onClick: () => setShow((s) => !s) }
    : {
        onMouseEnter: () => setShow(true),
        onMouseLeave: () => setShow(false),
        onFocus: () => setShow(true),
        onBlur: () => setShow(false),
      };

  const tipNode = (
    <AnimatePresence>
      {show && coords && (
        <motion.div
          ref={tipRef}
          key="tooltip"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.12 }}
          className={toolTipClassName}
          {...triggerHandlers}
          style={{
            ...baseStyle,
            top: coords.top,
            left: coords.left,
            marginInline: margin,
          }}
          role="tooltip"
          aria-live="polite"
        >
          <div>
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <span
        ref={triggerRef}
        className={containerClassName}
        style={{ position: 'relative', display: 'inline-block' }}
        {...triggerHandlers}
      >
        {children}
      </span>
      {typeof window !== 'undefined'
        ? createPortal(tipNode, document.body)
        : null}
    </>
  );
};
