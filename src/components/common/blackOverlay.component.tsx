import { twMerge } from 'tailwind-merge';

export const BlackOverlayStrip = ({
  height = 15,
  position,
}: {
  height?: number;
  position: 'top' | 'bottom';
}) => {
  return (
    <div
      className={twMerge(
        `absolute z-10 w-full from-black/90 via-black/40 to-black/0 left-0`,
        position === 'top'
          ? 'top-0 bg-gradient-to-b'
          : 'bottom-0 bg-gradient-to-t',
      )}
      style={{ height: `${height}vh` }}
    />
  );
};
