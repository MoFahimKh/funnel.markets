import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { TokenIcon } from '../../tokenIcon.component';

export interface Token {
  symbol: string;
  iconSvg: string;
  iconPng: string;
  decimals: number;
  address?: string;
  name: string;
  balance?: string;
  loading?: boolean;
  error?: Error | undefined;
}

export interface TokensDropDownProps {
  selectedToken: Token;
  setSelectedToken: (token: Token) => void;
  tokenList: Token[];
  disabled?: boolean;
}

export const TokensDropDown = ({
  selectedToken,
  setSelectedToken,
  tokenList,
  disabled = false,
}: TokensDropDownProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const handleButtonClick = () => {
    if (!disabled) setOpen((v) => !v);
  };

  return (
    <div className="relative w-1/4" ref={ref}>
      <button
        type="button"
        className={`flex items-center justify-start gap-2 px-3 py-2 border border-default rounded-default w-full h-10 transition-colors duration-200 outline-none ${
          disabled
            ? 'cursor-not-allowed opacity-60 bg-[#232323]'
            : 'hover:bg-[#2B2B2B]'
        }`}
        onClick={handleButtonClick}
        disabled={disabled}
      >
        <TokenIcon
          symbol={selectedToken.symbol}
          src={null}
          size={6}
          className="hidden md:block"
        />
        <span className="text-sm font-semibold uppercase max-w-[5.5rem] overflow-hidden text-ellipsis whitespace-nowrap">
          {selectedToken.symbol}
        </span>
        <span className="ml-auto">
          <ChevronDown className="w-4 h-4" />
        </span>
      </button>
      {open && !disabled && (
        <div className="absolute left-0 top-12 z-10 w-max bg-[#181818] border border-default rounded-default shadow-lg max-h-[16rem] overflow-y-auto">
          {tokenList.map((token) => (
            <button
              key={token.address || token.symbol}
              className={`flex items-center gap-3 px-2 py-2 w-full transition-colors duration-150
                ${
                  selectedToken.symbol === token.symbol &&
                  selectedToken.address === token.address
                    ? 'bg-[#232323] border border-default'
                    : 'border border-transparent hover:bg-[#232323]'
                }
              `}
              onClick={() => {
                setSelectedToken(token);
                setOpen(false);
              }}
              type="button"
            >
              <TokenIcon symbol={token.symbol} src={null} size={8} />
              <span className="text-sm font-semibold uppercase max-w-[5.5rem] overflow-hidden text-ellipsis whitespace-nowrap">
                {token.symbol}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
