import { twMerge } from 'tailwind-merge';

export const Divider = ({ color = '', height = 'h-8', className = '' }) => {
  return (
    <div
      className={twMerge(
        `text-2xl font-extralight ${height} flex items-center justify-center ${className}`,
        color != '' ? `text-${color}` : 'text-white/10',
      )}
    >
      |
    </div>
  );
};
