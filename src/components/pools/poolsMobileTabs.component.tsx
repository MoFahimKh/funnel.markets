'use client';

import type { LucideIcon } from 'lucide-react';
import { LayoutGrid } from 'lucide-react';

export type MobileTabId = 'explore' | 'positions';

type MobileTabConfig = {
  id: MobileTabId;
  label: string;
  icon?: LucideIcon;
  iconSrc?: string;
};

const mobileTabs: MobileTabConfig[] = [
  { id: 'explore', label: 'Explore', icon: LayoutGrid },
  {
    id: 'positions',
    label: 'My Positions',
    iconSrc: '/assets/icons/header/viewPosition.webp',
  },
];

type PoolsMobileTabsProps = {
  activeTab: MobileTabId;
  onSelect: (tab: MobileTabId) => void;
};

export const PoolsMobileTabs: React.FC<PoolsMobileTabsProps> = ({
  activeTab,
  onSelect,
}) => (
  <div className="flex w-full items-stretch border border-[#2F2F2F] bg-[#121212] text-[#8A8F98]">
    {mobileTabs.map(({ id, label, icon: Icon, iconSrc }) => {
      const isActive = id === activeTab;
      const hasIcon = Boolean(Icon || iconSrc);

      return (
        <button
          key={id}
          type="button"
          className={`flex-1 px-4 py-3 text-[0.75rem] font-bold uppercase transition-colors focus-visible:outline-none ${
            isActive ? 'bg-[#1F1F1F] text-white' : 'hover:text-white'
          } ${id !== 'explore' ? 'border-l border-[#2F2F2F]' : ''}`}
          onClick={() => onSelect(id)}
        >
          <span
            className={`flex items-center justify-center ${
              hasIcon ? 'gap-2' : 'gap-0'
            }`}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {!Icon && iconSrc && (
              <img src={iconSrc} alt={`${label} icon`} className="h-4 w-4" />
            )}
            {label}
          </span>
        </button>
      );
    })}
  </div>
);

