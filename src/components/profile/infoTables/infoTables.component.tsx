import { useState } from 'react';
import { twMerge } from 'tailwind-merge';
import PnlTable from './recentPnlTable.component';
import DeployedTokenTable from './deployedTokenTable.component';
import { DashCheckbox } from '@/components/common/customCheckbox.component';

const TABLE_COMPONENTS: Record<string, React.FC<any>> = {
  // 'All Wallets': AllWalletTables,
  Holdings: PnlTable,
  // holdings: HoldingTable,
  // activity: ActivityTable,
  'deployed token': DeployedTokenTable,
};

export const InfoTables = ({ user }: { user: any }) => {
  const [selectedFilter, setSelectedFilter] = useState('Holdings');
  const [hideSmallBalances, setHideSmallBalances] = useState(true);
  const TableComponent =
    TABLE_COMPONENTS[selectedFilter] || (() => <div>No data</div>);

  const renderTableContent = () => {
    if (selectedFilter === 'deployed token') {
      return <DeployedTokenTable deployerAddress={user?.wallet?.address} />;
    } else if (selectedFilter === 'Holdings') {
      return <PnlTable user={user} hideSmallBalances={hideSmallBalances} />;
    }
    return <TableComponent />;
  };

  return (
    <div>
      <div className="flex items-center justify-between px-4 py-1 border-b border-default">
        <div className="flex items-center gap-2">
          {Object.keys(TABLE_COMPONENTS).map((item) => (
            <button
              key={item}
              onClick={() => setSelectedFilter(item)}
              className={twMerge(
                'px-3 py-1.5 font-medium text-xs  uppercase transition-all duration-200 rounded-default',
                selectedFilter === item ? 'bg-[#2B2B2B] green' : 'text-muted',
              )}
            >
              {item}
            </button>
          ))}
        </div>
        {selectedFilter === 'Holdings' && (
          <div className="flex items-center gap-2">
            <DashCheckbox
              defaultChecked={true}
              size={0.55}
              onChange={() => setHideSmallBalances((prev) => !prev)}
              colors={{
                bg: '#1b1b1b',
                border: '#d1d6ee99',
                borderActive: '#fffff',
                borderHover: '#bbc1e1',
              }}
              label="Hide Small Balances"
              labelClassname="text-xs text-muted font-semibold"
            />
          </div>
        )}
      </div>
      <div>{renderTableContent()}</div>
    </div>
  );
};
