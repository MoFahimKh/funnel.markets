'use client';

import React from 'react';
import { CircularProgressbar } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css'; // Import styles
import { Divider } from '../common/divider.component'; // Adjust path
import { Copy, Search } from 'lucide-react';
import { useRouter } from 'next/navigation'; // Corrected import
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { TokenIcon } from '../common/tokenIcon.component';

export interface TokenCardProps {
  id: string;
  name: string;
  symbol: string;
  logoUrl: string | null; // e.g., "/assets/icons/tokens/unknown.svg"
  currentPriceUSDString: string; // Formatted e.g., "$0.047"
  marketCapString: string; // Formatted e.g., "$5.58B"
  holderCountString: string; // Formatted e.g., "11,901" or "N/A"
  txCountLastPeriodString: string; // Formatted e.g., "3" or "N/A" (e.g., 1h txns)
  buySellRatio: { buy: number; sell: number }; // e.g. { buy: 60, sell: 40 } for the bar
  volumeLastPeriodString: string; // Formatted e.g., "$5.58K" (e.g., 1h volume)

  // Static or placeholder data for now, can be made dynamic later
  ageString?: string; // e.g., "7s"
  addressShort?: string; // e.g., "Gmed5...ump" (this is likely the token address)
  customStat1?: string; // e.g., "2.4%"
  customStat2?: string; // e.g., "2%"
  customStat3?: string; // e.g., "1%"
  customStat4?: string; // e.g., "1"
  circularProgressValue?: number; // e.g., 40
  onCardClick?: (tokenId: string) => void; // Optional click handler
  tokenAddressFull?: string; // Full token address for copy
}

export const TokenCard: React.FC<TokenCardProps> = ({
  id,
  name,
  symbol,
  logoUrl,
  currentPriceUSDString,
  marketCapString,
  holderCountString,
  txCountLastPeriodString,
  buySellRatio,
  volumeLastPeriodString,
  ageString = 'N/A',
  addressShort = 'N/A',
  customStat1 = '2.4%',
  customStat2 = '2%',
  customStat3 = '1%',
  customStat4 = '1',
  circularProgressValue = 40,
  onCardClick,
  tokenAddressFull,
}) => {
  const router = useRouter();

  const handleCardClick = () => {
    if (onCardClick) {
      onCardClick(id);
    } else {
      router.push(`/hype/token/${id}`); // Default navigation
    }
  };

  const buyFlex =
    buySellRatio.buy === 0 && buySellRatio.sell === 0 ? 1 : buySellRatio.buy;
  const sellFlex =
    buySellRatio.buy === 0 && buySellRatio.sell === 0 ? 1 : buySellRatio.sell;

  return (
    <div
      onClick={handleCardClick}
      className="border-b border-r border-default p-3 shrink-0 flex items-center gap-4 hover:bg-[#242527] transition-all duration-100 cursor-pointer"
    >
      <div className="w-[4.3rem] h-[4.3rem] p-1 rounded-full object-contain shrink-0 relative">
        <div className="absolute inset-0">
          <CircularProgressbar
            value={circularProgressValue}
            strokeWidth={3}
            styles={{
              path: { stroke: '#00C220' },
              trail: { stroke: '#454545' },
            }}
          />
        </div>
        <TokenIcon src={logoUrl} symbol={symbol} size={'4.3rem'} />
      </div>
      <div className="flex flex-col gap-1 w-full">
        <div className="flex items-end w-full justify-between">
          <div className="flex items-center gap-3">
            <h2
              className="text-sm font-semibold uppercase truncate"
              title={name}
            >
              {name}
            </h2>
            <p className="text-xs font-medium text-muted uppercase">{symbol}</p>
            {/* <div className="flex items-center gap-2 ml-2">
              <img
                src="/assets/icons/explorer.svg"
                alt="explorer"
                className="icon object-contain cursor-pointer hover:scale-[1.1] transition-transform duration-300"
              />
              <img
                src="/assets/icons/screener.svg"
                alt="screener"
                className="icon object-contain cursor-pointer hover:scale-[1.1] transition-transform duration-300"
              />
              <img
                src="/assets/icons/x.svg"
                alt="x"
                className="bg-[#727272] p-0.5 icon rounded-full object-contain cursor-pointer hover:scale-[1.1] transition-transform duration-300"
              />
            </div> */}
          </div>
          <button className="flex items-center gap-2 bg-[#00C220] px-2 py-1 rounded-md hover:bg-[#00A61F] transition-colors duration-300">
            <img
              src="/assets/icons/acc8Black.svg"
              alt="acc8"
              className="w-4 h-4"
            />
            <p className="text-black font-semibold text-sm ">BUY</p>
          </button>
        </div>
        <div className="flex items-end w-full justify-between">
          <div className="flex items-center relative top-1 gap-2">
            {/* <p className="text-green-400 font-medium text-sm">{ageString}</p>{' '} */}
            {/* Placeholder */}
            <p className="uppercase text-[#727272] font-medium text-sm">
              {addressShort}
            </p>{' '}
            <div className="flex items-center gap-2 ml-2">
              <CopyWithFeedback
                textToCopy={tokenAddressFull || id}
                successMessage="Address copied!"
              />
              <Divider className="text-sm" color="[#727272]" />
              <Search
                size={13}
                className="text-[#727272] hover:scale-[1.1] transition-transform duration-300 cursor-pointer"
              />
            </div>
          </div>
          <div className="flex items-center flex-col justify-center">
            <div className="flex items-center">
              <img
                src="/assets/icons/home/group.svg"
                alt="group"
                className="w-4 h-4 object-contain mr-2"
              />
              <p className="text-white font-medium text-sm">
                {holderCountString}
              </p>
              <Divider className="text-sm mx-2" color="[#727272]" />
              <p className="text-muted uppercase font-medium text-sm mr-2">
                TX
              </p>
              <p className="text-white font-medium text-sm">
                {txCountLastPeriodString}
              </p>
            </div>
            <div className="flex items-center gap-1 w-full">
              <span
                className="h-0.5 rounded-full bg-[#00C220]"
                style={{ flexGrow: buyFlex }}
              ></span>
              <span
                className="h-0.5 rounded-full bg-[#FF0004]"
                style={{ flexGrow: sellFlex }}
              ></span>
            </div>
          </div>
        </div>
        <div className="flex items-center w-full justify-between">
          <div className="flex items-center gap-2">
            <p className="green font-medium text-xs cursor-pointer hover:scale-[1.05] duration-200 transition-all">
              {customStat1}
            </p>
            <Divider className="text-base" color="[#727272]" />
            <p className="green font-medium text-xs flex items-center gap-2 cursor-pointer hover:scale-[1.05] duration-200 transition-all">
              <img
                src="/assets/icons/home/crown.svg"
                alt="hat"
                className="w-3.5 h-3.5 object-contain"
              />
              <span>{customStat2}</span>
            </p>
            <Divider className="text-base" color="[#727272]" />
            <p className="green font-medium text-xs flex items-center gap-2 cursor-pointer hover:scale-[1.05] duration-200 transition-all">
              <img
                src="/assets/icons/home/chef_hat.svg"
                alt="hat"
                className="w-3.5 h-3.5 object-contain"
              />
              <span>{customStat3}</span>
            </p>
            {/* <Divider className="text-base" color="[#727272]" /> */}
            {/* <p className="green font-medium text-xs flex items-center gap-2 cursor-pointer hover:scale-[1.05] duration-200 transition-all">
              <img
                src="/assets/icons/home/target.svg"
                alt="hat"
                className="w-3.5 h-3.5 object-contain"
              />
              <span>{customStat4}</span>
            </p> */}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <p className="flex items-center gap-1">
              <span className="text-muted">V</span>
              <span className="text-white font-medium">
                {volumeLastPeriodString}
              </span>
            </p>
            <p className="flex items-center gap-1">
              <span className="text-muted">MC</span>
              <span className="text-white font-medium">{marketCapString}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
