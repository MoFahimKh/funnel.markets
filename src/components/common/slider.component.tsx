'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

type SliderOptionSelectorProps = {
  options?: (string | number)[];
  selectedIndex?: number;
  onSelectionChange?: (index: number, value: string | number) => void;
  selectedColor?: string;
  className?: string;
  optionsClassName?: string;
};

const SliderOptionSelector = ({
  options = ['P1', 'P2', 'P3'],
  selectedIndex = 0,
  onSelectionChange = () => {},
  selectedColor = 'bg-green-500',
  className = '',
  optionsClassName = '',
}: SliderOptionSelectorProps) => {
  const [selected, setSelected] = useState(selectedIndex);

  useEffect(() => {
    setSelected(selectedIndex);
  }, [selectedIndex]);

  const handleClick = (index: number) => {
    setSelected(index);
    onSelectionChange(index, options[index]);
  };

  const sliderWidth = 100 / options.length;

  return (
    <div
      className={`card-bg border border-default rounded-lg sm:rounded-[4px] p-1 flex gap-1 relative ${className}`}
    >
      <div className="flex gap-1 relative overflow-hidden rounded-lg sm:rounded-[4px] w-full">
        <motion.div
          className={`absolute h-[calc(100%)] ${selectedColor} rounded-lg sm:rounded-[4px]`}
          style={{ width: `${sliderWidth}%` }}
          animate={{ x: `${selected * 100}%` }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />

        {options.map((option, index) => (
          <div
            key={index}
            className={`flex-1 py-2 flex items-center justify-center rounded-md text-sm font-semibold cursor-pointer select-none relative z-10 transition-colors ${optionsClassName} ${
              selected === index ? 'text-white' : 'text-muted'
            }`}
            onClick={() => handleClick(index)}
          >
            {option}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SliderOptionSelector;
