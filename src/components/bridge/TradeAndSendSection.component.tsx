'use client';

import bs58 from 'bs58';
import { ethers } from 'ethers';
import { useEffect, useMemo, useState } from 'react';
import { DashCheckbox } from '../common/customCheckbox.component';

type Direction = 'SOLANA_TO_EVM' | 'EVM_TO_SOLANA';
type ChainKey = 'solana' | 'hyperevm';

export type TradeAndSendPayload = {
  enabled: boolean;
  kind: 'evm' | 'solana' | null;
  raw: string;
  toBytes32: `0x${string}` | null;
  error: string | null;
};

export interface TradeAndSendProps {
  direction: Direction;
  fromToken?: { chain: ChainKey; symbol: string } | null;
  value?: string;
  enabled?: boolean;
  onChange?: (payload: TradeAndSendPayload) => void;
  className?: string;
  evmPlaceholder?: string;
  solPlaceholder?: string;
}

const addressToBytes32 = (addr: string): `0x${string}` => {
  const hex = addr.replace(/^0x/, '');
  const left = hex.toLowerCase();
  const buf = Buffer.concat([Buffer.alloc(12, 0), Buffer.from(left, 'hex')]);
  return ethers.hexlify(buf) as `0x${string}`;
};

const solanaPkToBytes32 = (base58Pk: string): `0x${string}` => {
  const u8 = bs58.decode(base58Pk);
  return ethers.hexlify(ethers.zeroPadValue(u8, 32)) as `0x${string}`;
};

const isValidEvm = (v: string) => /^0x[a-fA-F0-9]{40}$/.test(v);
const isValidSol = (v: string) => {
  try {
    const d = bs58.decode(v);
    return d.length === 32;
  } catch {
    return false;
  }
};

export default function TradeAndSendSection({
  direction,
  fromToken,
  value,
  enabled,
  onChange,
  className = '',
  evmPlaceholder = 'Enter EVM address*',
  solPlaceholder = 'Enter Solana address*',
}: TradeAndSendProps) {
  const [checked, setChecked] = useState<boolean>(!!enabled);
  const [input, setInput] = useState<string>(value ?? '');

  useEffect(() => {
    if (enabled !== undefined) setChecked(enabled);
  }, [enabled]);

  useEffect(() => {
    if (value !== undefined) setInput(value);
  }, [value]);

  const solanaAllowed = useMemo(
    () =>
      direction === 'EVM_TO_SOLANA' && fromToken?.chain === 'hyperevm' && fromToken?.symbol?.toUpperCase() === 'TOKABU',
    [direction, fromToken?.chain, fromToken?.symbol],
  );

  const validation = useMemo((): TradeAndSendPayload => {
    if (!checked || !input.trim()) {
      return { enabled: checked, kind: null, raw: input, toBytes32: null, error: null };
    }

    const raw = input.trim();

    if (isValidEvm(raw)) {
      return { enabled: checked, kind: 'evm', raw, toBytes32: addressToBytes32(raw), error: null };
    }

    if (solanaAllowed && isValidSol(raw)) {
      return { enabled: checked, kind: 'solana', raw, toBytes32: solanaPkToBytes32(raw), error: null };
    }

    return {
      enabled: checked,
      kind: null,
      raw,
      toBytes32: null,
      error: solanaAllowed ? 'Enter a valid EVM (0x…) or Solana address' : 'Enter a valid EVM (0x…) address',
    };
  }, [checked, input, solanaAllowed]);

  useEffect(() => {
    onChange?.(validation);
  }, [validation, onChange]);

  const placeholder = solanaAllowed ? "Enter recipient's EVM or Solana address" : "Enter recipient's EVM address";

  return (
    <div className={`border-default rounded-lg border bg-[#1F1F1F] p-3 ${className}`}>
      <label className="flex cursor-pointer items-center gap-3 select-none">
        <DashCheckbox
          defaultChecked={checked}
          size={0.55}
          onChange={(e) => setChecked(e.target.checked)}
          colors={{
            bg: '#1b1b1b',
            border: '#d1d6ee99',
            borderActive: '#fffff',
            borderHover: '#bbc1e1',
          }}
        />
        <span className="-ml-1 text-sm font-medium text-white">Bridge and Send to Another Address</span>
      </label>

      {/* ✅ HIDDEN unless checked */}
      {checked && (
        <div className="mt-3">
          <input
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-md border border-[#454545]/50 bg-[#2B2B2B] px-3 py-3 text-sm text-white outline-none placeholder:text-[#8b8b8b] focus:border-white/40"
          />

          {validation.error && <p className="mt-2 text-xs text-red-400">{validation.error}</p>}

          {!validation.error && validation.kind && (
            <p className="mt-2 text-[11px] text-white/60">Destination: {validation.kind.toUpperCase()}</p>
          )}
        </div>
      )}
    </div>
  );
}
