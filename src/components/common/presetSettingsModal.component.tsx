import { Info, Percent, X } from 'lucide-react';
import SliderOptionSelector from './slider.component';
import { useState } from 'react';
import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { toast } from 'sonner';
import { AnimatePresence } from 'framer-motion';

type PresetKey = 'P1' | 'P2' | 'P3';
type Side = 'BUY' | 'SELL';

export const MIN_SLIPPAGE = 0;
export const MAX_SLIPPAGE = 50;
export const AUTO_SLIPPAGE = '20';

const clampSlippage = (value: string): string => {
  if (value === '') return '';
  const num = parseFloat(value);
  if (isNaN(num)) return '';
  if (num > MAX_SLIPPAGE) return String(MAX_SLIPPAGE);
  if (num < MIN_SLIPPAGE) return String(MIN_SLIPPAGE);
  return value;
};

export const PresetHeaderSettingsModal = ({
  setSettingModalOpen,
  onClose,
  settingModalOpen,
}: {
  setSettingModalOpen: (inp: boolean) => void;
  onClose: () => void;
  settingModalOpen?: boolean;
}) => {
  const {
    buyPresets: storeBuyPresets,
    sellPresets: storeSellPresets,
    selectedBuyPreset,
    selectedSellPreset,
    setBuySlippage,
    setSellSlippage,
    setSelectedBuyPreset,
    setSelectedSellPreset,
  } = usePresetSettingsStore();

  const [localBuyPresets, setLocalBuyPresets] = useState(storeBuyPresets);
  const [localSellPresets, setLocalSellPresets] = useState(storeSellPresets);
  const [selectedTradeOption, setSelectedTradeOption] = useState<Side>('BUY');
  const [slippageError, setSlippageError] = useState('');

  const isBuySide = selectedTradeOption === 'BUY';
  const activePresets = isBuySide ? localBuyPresets : localSellPresets;
  const selectedKey = isBuySide ? selectedBuyPreset : selectedSellPreset;
  const customSlip = activePresets[selectedKey].slippage ?? '';

  const handleSlippageChange = (value: string) => {
    let error = '';
    if (value) {
      const slippageNum = parseFloat(value);
      if (
        isNaN(slippageNum) ||
        slippageNum < MIN_SLIPPAGE ||
        slippageNum > MAX_SLIPPAGE
      ) {
        error = `Slippage must be between ${MIN_SLIPPAGE}% and ${MAX_SLIPPAGE}%.`;
      }
    }
    setSlippageError(error);

    const updater = isBuySide ? setLocalBuyPresets : setLocalSellPresets;
    updater((prevPresets) => ({
      ...prevPresets,
      [selectedKey]: { ...prevPresets[selectedKey], slippage: value },
    }));
  };

  const cleanupCurrentPreset = () => {
    const valueToClean = activePresets[selectedKey].slippage;
    if (valueToClean === undefined || valueToClean === null) return;

    const cleanedValue = clampSlippage(valueToClean);

    if (cleanedValue !== valueToClean) {
      const updater = isBuySide ? setLocalBuyPresets : setLocalSellPresets;
      updater((prev) => ({
        ...prev,
        [selectedKey]: { ...prev[selectedKey], slippage: cleanedValue },
      }));
    }
  };

  const handleConfirm = () => {
    if (slippageError) {
      toast.error('Please fix the errors before confirming.');
      return;
    }

    cleanupCurrentPreset();

    Object.keys(localBuyPresets).forEach((key) => {
      setBuySlippage(
        key as PresetKey,
        clampSlippage(localBuyPresets[key as PresetKey].slippage ?? '') || null,
      );
    });

    Object.keys(localSellPresets).forEach((key) => {
      setSellSlippage(
        key as PresetKey,
        clampSlippage(localSellPresets[key as PresetKey].slippage ?? '') ||
          null,
      );
    });

    setSettingModalOpen(false);
    toast.success('Settings saved successfully!');
  };

  const handleSideChange = (val: string) => {
    cleanupCurrentPreset(); // Clean the preset before switching sides
    setSelectedTradeOption(val === 'BUY SETTINGS' ? 'BUY' : 'SELL');
    setSlippageError('');
  };

  const handlePresetChange = (key: PresetKey) => {
    cleanupCurrentPreset();
    if (isBuySide) {
      setSelectedBuyPreset(key);
    } else {
      setSelectedSellPreset(key);
    }
    setSlippageError('');
  };

  const isAuto = customSlip === '' || customSlip === AUTO_SLIPPAGE;

  const handleClickOutside = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {settingModalOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          <div
            onClick={handleClickOutside}
            className="absolute inset-0 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
          >
            <div className="bg-[#1D1D1D] px-7 py-5 rounded-lg w-[590px] shadow-lg">
              <div className="flex items-start justify-between mb-6">
                <h1 className="uppercase font-medium text-sm">
                  quick trend settings
                </h1>
                <X
                  onClick={() => setSettingModalOpen(false)}
                  className="hover:rotate-180 duration-300 cursor-pointer"
                  size={17}
                />
              </div>

              <SliderOptionSelector
                options={['BUY SETTINGS', 'SELL SETTINGS']}
                selectedIndex={isBuySide ? 0 : 1}
                onSelectionChange={(_, val) => handleSideChange(val as string)}
                selectedColor="bg-[#2B2B2B]"
                className="mb-5"
              />

              <h1 className="text-muted text-xs font-medium mb-2">PRESETS</h1>
              <SliderOptionSelector
                options={['P1', 'P2', 'P3']}
                selectedIndex={['P1', 'P2', 'P3'].indexOf(selectedKey)}
                onSelectionChange={(_, val) =>
                  handlePresetChange(val as PresetKey)
                }
                selectedColor="bg-[#2B2B2B]"
                className="mb-5"
                optionsClassName="!py-1 !px-1 !text-xs !font-semibold"
              />

              <div className="card-bg px-4 py-3 mb-4 rounded-default border border-default space-y-6">
                <div className="space-y-3">
                  <h1 className="uppercase font-medium text-sm">
                    Slippage limit
                    <Info
                      size={10}
                      className="inline-block ml-2 text-gray-400 hover:text-white cursor-pointer transition-colors duration-200"
                    />
                  </h1>
                  <div className="flex items-center justify-between gap-4 relative">
                    <button
                      onClick={() => handleSlippageChange('')}
                      className={`shrink-0 py-1.5 px-3 uppercase border rounded-default text-xs font-medium transition-colors duration-200 ${
                        isAuto
                          ? 'border-white text-white'
                          : 'border-white/10 hover:border-white/50 text-gray-400'
                      }`}
                    >
                      AUTO 20%
                    </button>
                    <input
                      type="number"
                      value={customSlip}
                      onChange={(e) => handleSlippageChange(e.target.value)}
                      className="px-3 py-2 w-full bg-[#2B2B2B] text-white border-none outline-none rounded-default text-xs font-medium"
                      placeholder="Custom"
                    />
                    <Percent size={15} className="absolute right-3" />
                  </div>
                  {slippageError && (
                    <p className="text-red-500 text-xs mt-2">{slippageError}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => setSettingModalOpen(false)}
                  className="w-full py-2 bg-[#2B2B2B] text-white text-sm font-medium rounded-default uppercase border border-default"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  className="w-full py-2 bg-offwhite text-black font-medium text-sm rounded-default uppercase"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
