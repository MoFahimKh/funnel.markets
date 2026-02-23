import React from 'react';

const sizeClassMap: Record<number, string> = {
  4: 'h-4 w-4',
  6: 'h-6 w-6',
  8: 'h-8 w-8',
  10: 'h-10 w-10',
  12: 'h-12 w-12',
};

export const Spinner: React.FC<{ size?: number; className?: string }> = ({
  size = 4,
  className = '',
}) => {
  const sizeClass = sizeClassMap[size] || sizeClassMap[4];
  return (
    <svg
      className={`animate-spin ${sizeClass} text-white ${className}`}
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V8a4 4 0 00-4 4H4z"
      />
    </svg>
  );
};
