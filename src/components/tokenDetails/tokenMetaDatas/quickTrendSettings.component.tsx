import { usePresetAmountStore } from '@/app/stores/presetAmountStore';
import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import SliderOptionSelector from '@/components/common/slider.component';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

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

export const QuickTrendSettingsModal = ({
  buySellSettingOpen,
  setBuySellSettingOpen,
}: any) => {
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

  const {
    buyPresetAmounts: storeBuyAmounts,
    sellPresetAmounts: storeSellAmounts,
    setBuyPresetAmounts,
    setSellPresetAmounts,
  } = usePresetAmountStore();

  const [localBuyPresets, setLocalBuyPresets] = useState(storeBuyPresets);
  const [localSellPresets, setLocalSellPresets] = useState(storeSellPresets);
  const [localBuyAmounts, setLocalBuyAmounts] = useState(storeBuyAmounts);
  const [localSellAmounts, setLocalSellAmounts] = useState(storeSellAmounts);

  const [selectedTradeOption, setSelectedTradeOption] = useState<Side>('BUY');
  const [slippageError, setSlippageError] = useState('');

  const isBuySide = selectedTradeOption === 'BUY';
  const activePresets = isBuySide ? localBuyPresets : localSellPresets;
  const selectedKey = isBuySide ? selectedBuyPreset : selectedSellPreset;
  const customSlip = activePresets[selectedKey].slippage ?? '';
  const activeAmounts = isBuySide ? localBuyAmounts : localSellAmounts;

  useEffect(() => {
    if (buySellSettingOpen) {
      setLocalBuyPresets(storeBuyPresets);
      setLocalSellPresets(storeSellPresets);
      setLocalBuyAmounts(storeBuyAmounts);
      setLocalSellAmounts(storeSellAmounts);
      setSlippageError('');
    }
  }, [
    buySellSettingOpen,
    storeBuyPresets,
    storeSellPresets,
    storeBuyAmounts,
    storeSellAmounts,
  ]);

  const cleanupCurrentSlippage = () => {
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

  const handleSlippageChange = (value: string) => {
    let error = '';
    if (value) {
      const num = parseFloat(value);
      if (isNaN(num) || num < MIN_SLIPPAGE || num > MAX_SLIPPAGE) {
        error = `Slippage must be between ${MIN_SLIPPAGE} and ${MAX_SLIPPAGE}.`;
      }
    }
    setSlippageError(error);

    const updater = isBuySide ? setLocalBuyPresets : setLocalSellPresets;
    updater((prev) => ({
      ...prev,
      [selectedKey]: { ...prev[selectedKey], slippage: value },
    }));
  };

  const handleAmountChange = (value: string, index: number) => {
    const newAmounts = [...activeAmounts];
    newAmounts[index] = value;
    const updater = isBuySide ? setLocalBuyAmounts : setLocalSellAmounts;
    updater(newAmounts);
  };

  const handleSideChange = (val: string) => {
    cleanupCurrentSlippage();
    setSelectedTradeOption(val === 'BUY SETTINGS' ? 'BUY' : 'SELL');
    setSlippageError('');
  };

  const handlePresetChange = (key: PresetKey) => {
    cleanupCurrentSlippage();
    if (isBuySide) {
      setSelectedBuyPreset(key);
    } else {
      setSelectedSellPreset(key);
    }
    setSlippageError('');
  };

  const handleConfirm = () => {
    if (slippageError) {
      toast.error('Please fix the slippage error before confirming.');
      return;
    }

    cleanupCurrentSlippage();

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

    setBuyPresetAmounts(localBuyAmounts);
    setSellPresetAmounts(localSellAmounts);

    setBuySellSettingOpen(false);
    toast.success('Settings saved successfully!');
  };

  const isAuto = customSlip === '' || customSlip === AUTO_SLIPPAGE;

  return (
    <AnimatePresence>
      {buySellSettingOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50"
          onClick={() => setBuySellSettingOpen(false)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="card-bg border border-default rounded-lg w-[480px] max-h-[80vh] overflow-y-auto p-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-medium text-white uppercase tracking-wider">
                  Quick Trend Settings
                </h2>
                <X
                  size={18}
                  className="text-gray-400 hover:text-white cursor-pointer"
                  onClick={() => setBuySellSettingOpen(false)}
                />
              </div>

              <SliderOptionSelector
                options={['BUY SETTINGS', 'SELL SETTINGS']}
                selectedIndex={isBuySide ? 0 : 1}
                onSelectionChange={(_, val) => handleSideChange(val as string)}
                selectedColor="bg-[#2B2B2B]"
                className="mb-5"
              />

              <div className="my-4 space-y-6">
                <div>
                  <h3
                    className={twMerge(
                      'text-xs font-medium uppercase tracking-wider mb-3',
                      isBuySide ? 'green' : 'text-red',
                    )}
                  >
                    Custom {isBuySide ? 'Buy' : 'Sell'} Amount
                  </h3>
                  <div className="grid grid-cols-4 gap-2">
                    {activeAmounts.map((amount, index) => (
                      <input
                        key={index}
                        type="text"
                        value={amount}
                        onChange={(e) =>
                          handleAmountChange(e.target.value, index)
                        }
                        className="bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-xs text-white text-center focus:border-gray-500 outline-none"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                    Presets
                  </h3>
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
                </div>

                <div className="main-bg p-4 space-y-6 rounded-default">
                  <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                    Slippage Limit
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSlippageChange('')}
                      className={twMerge(
                        'py-2 px-4 rounded text-xs font-medium border transition-colors',
                        isAuto
                          ? 'bg-blue-400/20 border-blue-400 text-blue-400'
                          : 'bg-[#2a2a2a] border-gray-600 text-gray-400 hover:border-gray-500',
                      )}
                    >
                      Auto 20.00%
                    </button>
                    <div className="flex items-center gap-2 flex-1 bg-[#2a2a2a] border border-gray-600 rounded pr-3">
                      <input
                        type="text"
                        placeholder="Custom"
                        value={customSlip}
                        onChange={(e) => handleSlippageChange(e.target.value)}
                        className=" px-3 py-2 text-xs text-white flex-1 focus:border-gray-500 outline-none"
                      />
                      <span className="text-xs text-gray-400">%</span>
                    </div>
                  </div>
                  {slippageError && (
                    <p className="text-red-500 text-xs mt-2">{slippageError}</p>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setBuySellSettingOpen(false);
                  }}
                  className="flex-1 py-2 px-4 text-xs font-medium text-gray-400 bg-[#2a2a2a] border border-default rounded hover:border-gray-500 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 py-2 px-4 text-xs font-medium text-black bg-white rounded hover:bg-gray-200 transition-colors"
                >
                  CONFIRM
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
