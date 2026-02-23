import { motion } from 'framer-motion';
import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SliderProps {
  initialValue?: number;
  onChange?: (value: number) => void;
}

export default function Slider({ initialValue = 0, onChange }: SliderProps) {
  const [value, setValue] = useState(initialValue);
  const trackRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  const updateValueFromClientX = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return;

      const rect = trackRef.current.getBoundingClientRect();
      const percentage = ((clientX - rect.left) / rect.width) * 100;

      const clamped = Math.min(100, Math.max(0, percentage));
      const rounded = Math.round(clamped);

      setValue((prev) => {
        if (prev !== rounded) {
          onChange?.(rounded);
          return rounded;
        }
        return prev;
      });
    },
    [onChange],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDragging.current) return;
      e.preventDefault();
      updateValueFromClientX(e.clientX);
    },
    [updateValueFromClientX],
  );

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
    document.body.style.cursor = '';
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
  }, [handlePointerMove]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    isDragging.current = true;

    updateValueFromClientX(e.clientX);

    document.body.style.cursor = 'grabbing';

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const commitValue = (newValue: number) => {
    setValue(newValue);
    onChange?.(newValue);
  };

  return (
    <div className="mt-1 flex w-full items-start gap-3 pl-1 select-none">
      <div className="relative w-full">
        <div className="relative flex h-5 w-full touch-none items-center">
          <div
            ref={trackRef}
            className="absolute inset-0 z-20 cursor-pointer"
            onPointerDown={handlePointerDown}
          />

          <div className="pointer-events-none relative h-1.5 w-full rounded-full border border-[#2ed2ff30] bg-[#0b1324]">
            <motion.div
              className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-[#1e3cff] to-[#2ed3ff]"
              style={{ width: `${value}%` }}
            />
          </div>

          <motion.div
            className="pointer-events-none absolute z-30 h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#8efbff] to-[#2ed3ff] shadow-[0_0_10px_2px_rgba(46,211,255,0.4)]"
            style={{
              left: `calc(${value}% - 8px)`,
            }}
          />
        </div>

        <div className="mt-2 flex justify-between text-xs font-bold tracking-tighter text-white uppercase">
          {[0, 50, 75, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => commitValue(preset)}
              className="transition-colors hover:text-[#2ed3ff] focus:outline-none">
              {preset}%
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-default border-default relative w-12 border bg-[#171717] py-0.5 text-center text-[11px] font-bold text-white">
        {value}%
      </div>
    </div>
  );
}
