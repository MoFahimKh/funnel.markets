import { BadgeAlert, ChevronRight } from 'lucide-react';

export const RugWarning = () => {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-[#5a000062] border-b border-default">
      <div className="flex items-center gap-1 cursor-pointer hover:scale-[1.01] transition-all duration-100">
        <BadgeAlert size={15} className="text-red" />
        <p className="font-medium text-xs text-red uppercase leading-2.5">
          Warning
        </p>
      </div>
      <div className="flex items-center gap-1 cursor-pointer hover:scale-[1.01] transition-all duration-100">
        <img
          src="/assets/icons/tokenDetails/sprint.svg"
          alt="sprint"
          className="w-5 h-5 object-contain"
        />
        <p className="font-medium text-xs text-white uppercase">RUN</p>
        <p className="font-medium text-xs text-red uppercase leading-2.5">
          100%
        </p>
        <ChevronRight
          size={12}
          strokeWidth={4}
          className="cursor-pointer hover:scale-110"
        />
      </div>
      <div className="flex items-center gap-1 cursor-pointer hover:scale-[1.01] transition-all duration-100">
        <img
          src="/assets/icons/tokenDetails/cube.svg"
          alt="sprint"
          className="w-4 h-4 object-contain"
        />
        <p className="font-medium text-xs text-white uppercase">SAME NAME</p>
        <p className="font-medium text-xs text-red uppercase leading-2.5">2</p>
        <ChevronRight size={12} strokeWidth={4} className="cursor-pointer" />
      </div>
    </div>
  );
};
