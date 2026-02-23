type DragHandleProps = {
  onMouseDown: (event: React.MouseEvent<HTMLDivElement>) => void;
};

export const DragHandle = ({ onMouseDown }: DragHandleProps) => (
  <div
    onMouseDown={onMouseDown}
    className="group absolute -bottom-[2px] left-0 z-40 h-0.5 w-full cursor-row-resize rounded-full transition-all duration-200 hover:bg-blue-500/30 active:bg-[#022d9289]"
    style={{ pointerEvents: 'auto' }}>
    <div className="absolute -bottom-[0.2px] left-1/2 flex h-[3px] w-20 -translate-x-1/2 items-center justify-center overflow-hidden rounded-full bg-black text-[8px] text-neutral-600 transition-all duration-200 group-hover:text-neutral-300 group-active:text-neutral-300">
      <div className="flex h-full w-full items-center justify-center border-y-[0.1px] border-white/5 bg-[#022d92]/70 transition-all duration-200 group-hover:bg-[#022d92]/90">
        <p className="relative bottom-[1px] tracking-wider text-white/50 transition-all duration-200 group-hover:text-white/70 group-active:text-white">
          • • •
        </p>
      </div>
    </div>
  </div>
);
