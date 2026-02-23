import { XSquare } from 'lucide-react';

export const TableEmptyState = ({ message = 'No data available.' }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center text-sm text-[#727272]">
    <XSquare size={48} />
    <p className="capitalize font-semibold text-sm">{message}</p>
  </div>
);
