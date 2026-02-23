import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_TOP_PERCENT = 70;
const MIN_TOP_PERCENT = 15;
const MAX_TOP_PERCENT = 85;

export const useVerticalSplit = () => {
  const [topHeightPercent, setTopHeightPercent] = useState(DEFAULT_TOP_PERCENT);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number | null>(null);

  const clampPercent = useCallback((value: number) => {
    const safeValue = Number.isFinite(value) ? value : DEFAULT_TOP_PERCENT;
    return Math.min(MAX_TOP_PERCENT, Math.max(MIN_TOP_PERCENT, safeValue));
  }, []);

  const handleResizeStart = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!containerRef.current) return;
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMouseMove = (event: MouseEvent) => {
      if (!containerRef.current) return;
      if (requestRef.current) cancelAnimationFrame(requestRef.current);

      requestRef.current = requestAnimationFrame(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const relativeY = event.clientY - rect.top;
        const newPercent = (relativeY / rect.height) * 100;
        setTopHeightPercent(clampPercent(newPercent));
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [isDragging, clampPercent]);

  return { containerRef, topHeightPercent, isDragging, handleResizeStart };
};
