import React from 'react';

interface ComingSoonProps {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
}

const ComingSoon: React.FC<ComingSoonProps> = ({
  top,
  right,
  bottom,
  left,
}) => {
  const style: React.CSSProperties = {
    position: 'absolute',
    ...(top !== undefined ? { top } : {}),
    ...(right !== undefined ? { right } : {}),
    ...(bottom !== undefined ? { bottom } : {}),
    ...(left !== undefined ? { left } : {}),
  };

  return (
    <span
      className="bg-[#005F43] rounded-full py-[1px] text-[0.5rem] font-medium text-center uppercase text-white w-[70px]"
      style={style}
    >
      coming soon!
    </span>
  );
};

export default ComingSoon;
