'use client';

import { usePrivy } from '@privy-io/react-auth';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { twMerge } from 'tailwind-merge';
import BalancesTable from '../tokenDetails/tokenCharting/balancesTable.component';
import OpenOrdersTable from '../tokenDetails/tokenCharting/openOrdersTable.component';
import OrdersTable from '../tokenDetails/tokenCharting/orderTable.component';
import { PositionsTable } from '../tokenDetails/tokenCharting/positionTable.component';
import TradeHistoryTable from '../tokenDetails/tokenCharting/tradeHistoryTable.component';

type TableComponentProps = { searchTerm: string };

const TABLE_COMPONENTS: Record<string, React.FC<TableComponentProps>> = {
  Balances: BalancesTable,
  Positions: PositionsTable,
  'Open Orders': OpenOrdersTable,
  'Trade History': TradeHistoryTable,
  'Order History': OrdersTable,
};

export const TableSection = () => {
  const [selectedFilter, setSelectedFilter] = useState('Balances');
  const { authenticated, login, ready } = usePrivy();
  const [searchInput, setSearchInput] = useState('');

  const TableComponent =
    TABLE_COMPONENTS[selectedFilter] || (() => <div className="text-muted p-4 text-center">Component not found</div>);

  return (
    <div className="flex h-full min-h-0 flex-1 shrink-0 flex-col overflow-hidden">
      <div className="invisible-scroll flex shrink-0 items-center justify-between overflow-x-auto border-y border-[#454545]/50 px-3 py-1">
        <div className="flex shrink-0 flex-nowrap items-center">
          {Object.keys(TABLE_COMPONENTS).map((item, index) => (
            <button
              key={`${item}-${index}`}
              className={twMerge(
                'rounded-default mx-2 flex-shrink-0 border-none px-3 py-1.5 text-xs font-semibold uppercase transition-all duration-200 outline-none',
                selectedFilter === item ? 'bg-[#022D9299] text-white' : 'text-muted',
              )}
              onClick={() => setSelectedFilter(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="hidden shrink-0 items-center justify-between gap-2 md:flex">
          <div className="rounded-default flex flex-wrap-reverse items-center justify-between bg-[#1B1B1B] px-2 py-0.5">
            <input
              type="text"
              name="search"
              placeholder="Search"
              onChange={(e) => setSearchInput(e.target.value)}
              value={searchInput}
              className="bg-transparent text-sm font-semibold text-white placeholder:text-[#727272] focus:outline-none"
            />
            <Search className="size-3 font-bold text-[#727272]" />
          </div>
        </div>
      </div>
      <div className="invisible-scroll min-h-0 flex-1 shrink-0 overflow-x-auto overflow-y-auto">
        {ready && !authenticated ? (
          <div className="flex h-[200px] flex-col items-center justify-center gap-3">
            <p className="text-sm font-medium text-white/50">
              Please connect wallet to see {selectedFilter.toLowerCase()}
            </p>
            <button
              onClick={login}
              className="rounded-default mt-3 bg-white px-4 py-2 text-xs font-bold text-black uppercase transition-transform active:scale-95">
              Connect Wallet
            </button>
          </div>
        ) : (
          <TableComponent searchTerm={searchInput} />
        )}
      </div>
    </div>
  );
};
