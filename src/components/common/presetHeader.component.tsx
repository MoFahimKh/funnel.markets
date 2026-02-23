import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { quickBuyAmountStore } from '@/app/stores/quickBuyStore';
import useIsMobile from '@/hooks/useIsMobile';
import { Info } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { HipTokensNavFilters } from './navigations/hipTokensNav/hipTokensNavFilters.component';
import { PresetHeaderSettingsModal } from './presetSettingsModal.component';
import { Tooltip } from './tooltip';

export const PresetHeader = () => {
  const router = useRouter();
  const path = usePathname();
  const { selectedBuyPreset, setSelectedBuyPreset } = usePresetSettingsStore();
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [settingModalOpen, setSettingModalOpen] = useState(false);
  const { buyAmount, setBuyAmount } = quickBuyAmountStore();
  const isMobile = useIsMobile();

  useEffect(() => {
    const savedAmount = localStorage.getItem('buyAmount');
    if (savedAmount) {
      setBuyAmount(savedAmount);
    }

    if (path.includes('/discover/trending')) {
      setActiveTab('trending');
    } else if (path.includes('/discover/new-pair')) {
      setActiveTab('new-pairs');
    } else if (path.includes('/list/hip')) {
      setActiveTab('hip');
    } else {
      setActiveTab(null);
    }
  }, [path, setBuyAmount]);

  return (
    <div className="border-default flex items-center justify-between border-b px-4 py-2">
      {!isMobile && (
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              router.push('/discover/hip');
              setActiveTab('hip');
            }}
            className={twMerge(
              'rounded-default flex items-center justify-center gap-1 border border-transparent px-3 py-1.5 text-white transition-colors duration-200',
              activeTab === 'hip' ? 'bg-[#022D9299] font-bold text-white' : 'text-muted',
            )}>
            {activeTab === 'hip' ? (
              <img
                src="/assets/icons/listing.svg"
                alt="HIP"
                className="h-4 w-4 object-contain"
              />
            ) : (
              <img
                src="/assets/icons/listing_unactive.svg"
                alt="HIP"
                className="h-4 w-4 object-contain"
              />
            )}
            <p className="ml-[2px] text-sm font-semibold">Listings</p>
          </button>
          {/* <button
            onClick={() => {
              router.push('/discover/trending');
              setActiveTab('trending');
            }}
            className={twMerge(
              'rounded-default flex items-center justify-center gap-1 border border-transparent px-3 py-1.5 text-white transition-colors duration-200',
              activeTab === 'trending' ? 'bg-[#022D9299] font-bold text-white' : 'text-muted',
            )}>
            <Flame className="h-4 w-4 object-contain" />
            <p className="text-sm font-semibold">Trending</p>
          </button> */}
        </div>
      )}

      <div className="flex items-center space-x-5">
        {path.includes('/list/hip') && <HipTokensNavFilters />}
        {path.includes('/discover/trending') && (
          <div className="flex items-center gap-1">
            <img
              src="/assets/images/funnelWhiteNew.svg"
              alt="Funnel"
              className="mr-0.5 h-5 w-5 object-contain"
            />
            <p className="text-base font-bold">BUY</p>
            <Tooltip
              text="Executes an instant market buy. Edit Amount by updating your selected preset (P1/P2/P3)."
              placement="left"
              toolTipClassName="mt-1 !capitalize text-xs font-semibold !text-white/70">
              <Info
                size={12}
                className="mt-0.5 mr-2 ml-0.5 cursor-pointer text-[#727272] transition-colors duration-200 hover:text-white"
              />
            </Tooltip>
            <div className="rounded-default flex h-7 w-26 items-center gap-1 overflow-hidden border border-transparent bg-[#262626] px-2 transition-all duration-200 ease-in-out hover:border-white active:border-white">
              <div className="h-4 w-4 shrink-0">
                <img
                  src="/assets/icons/tokens/hype.svg"
                  alt="Hype"
                  className="h-full w-full scale-110 object-contain"
                />
              </div>
              <input
                type="number"
                value={buyAmount}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '-') {
                    setBuyAmount('');
                    return;
                  }
                  if (val.startsWith('-')) {
                    setBuyAmount(val.replace(/^-+/, ''));
                    return;
                  }
                  setBuyAmount?.(val);
                  localStorage.setItem('buyAmount', val);
                }}
                onKeyDown={(e) => {
                  if (e.key === '-' || e.key === 'e' || e.key === 'E' || e.key === '+') {
                    e.preventDefault();
                  }
                }}
                className="w-full bg-transparent px-1.5 py-1 text-xs font-medium text-white outline-none"
                placeholder="0.00"
                min={0}
                step="0.0001"
                inputMode="decimal"
                pattern="[0-9]*"
              />
            </div>
          </div>
        )}
        {/* <div className="flex items-center gap-4 border-l pl-3 ml-3 border-default">
          <SliderOptionSelector
            options={['P1', 'P2', 'P3']}
            selectedIndex={['P1', 'P2', 'P3'].indexOf(selectedBuyPreset)}
            onSelectionChange={(_, val) => {
              setSelectedBuyPreset(val as 'P1' | 'P2' | 'P3');
            }}
            className="relative z-10 font-medium text-xs w-32 !p-0"
            selectedColor="bg-[#2B2B2B] text-green"
            optionsClassName="!py-1 !px-1 !text-xs !font-semibold"
          />
          <button
            onClick={() => setSettingModalOpen(true)}
            className="cursor-pointer hover:rotate-180 duration-300 transition-all ease-in-out"
          >
            <Settings size={16} className="text-white" />
          </button>
        </div> */}
      </div>
      {settingModalOpen && (
        <PresetHeaderSettingsModal
          setSettingModalOpen={setSettingModalOpen}
          onClose={() => setSettingModalOpen(false)}
          settingModalOpen={settingModalOpen}
        />
      )}
    </div>
  );
};
