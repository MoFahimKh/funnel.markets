import Image from 'next/image';

const mobileTab = [
  {
    id: 'trade',
    label: 'trade',
    icon: '/assets/icons/trade.svg',
  },
  {
    id: 'orderBook',
    label: 'order book',
    icon: '/assets/icons/orderBook.svg',
  },
  {
    id: 'tables',
    label: 'tables',
    icon: '/assets/icons/tables.svg',
  },
];

export const TerminalMobileNav = ({
  selectedTab,
  setSelectedTab,
}: {
  selectedTab: 'trade' | 'orderBook' | 'tables';
  setSelectedTab: React.Dispatch<React.SetStateAction<'trade' | 'orderBook' | 'tables'>>;
}) => {
  return (
    <div className="flex w-full flex-row border-b border-[#454545]/50 md:hidden">
      {mobileTab.map((item, index) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setSelectedTab(item.id as 'trade' | 'orderBook' | 'tables')}
          className={`flex h-11 w-full flex-row items-center justify-center gap-2 ${
            selectedTab === item.id ? 'bg-[#1B1B1B]' : ''
          } ${index < mobileTab.length - 1 ? 'border-r border-[#454545]/50' : ''}`}>
          <Image
            src={item.icon}
            alt="image"
            className="size-4"
            width={100}
            height={100}
          />
          <p className="text-xs font-bold uppercase">{item.label}</p>
        </button>
      ))}
    </div>
  );
};
