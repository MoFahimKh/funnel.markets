import React, { useId } from 'react';

interface Props {
  id?: string;
  label?: string | null;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  size?: number;
  className?: string;
  colors?: {
    bg: string;
    border: string;
    borderActive: string;
    borderHover: string;
  };
  labelClassname?: string;
}

export const DashCheckbox = ({
  id,
  label = null,
  checked,
  defaultChecked,
  onChange,
  disabled = false,
  size = 1,
  className = '',
  colors = {
    bg: '#fff',
    border: '#d1d6ee',
    borderActive: '#1e2235',
    borderHover: '#bbc1e1',
  },
  labelClassname = '',
}: Props) => {
  const autoId = useId();
  const inputId = id || `cbx-${autoId}`;
  const symbolId = `checkbox-30-${autoId}`;

  return (
    <div
      className={`checkbox-wrapper-30 flex items-center justify-center ${className}`}
    >
      <span
        className="checkbox"
        style={
          {
            '--size': String(size),
            '--bg': colors.bg,
            '--brdr': colors.border,
            '--brdr-actv': colors.borderActive,
            '--brdr-hovr': colors.borderHover,
          } as React.CSSProperties
        }
      >
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onChange}
          disabled={disabled}
          aria-label={label || 'checkbox'}
        />
        <svg aria-hidden="true">
          <use xlinkHref={`#${symbolId}`} className="checkbox" />
        </svg>
      </span>

      {label && (
        <label
          htmlFor={inputId}
          style={{ marginLeft: 8, cursor: 'pointer' }}
          className={labelClassname}
        >
          {label}
        </label>
      )}

      <svg xmlns="http://www.w3.org/2000/svg" style={{ display: 'none' }}>
        <symbol id={symbolId} viewBox="0 0 22 22">
          <path
            fill="none"
            stroke="currentColor"
            d="M5.5,11.3L9,14.8L20.2,3.3l0,0c-0.5-1-1.5-1.8-2.7-1.8h-13c-1.7,0-3,1.3-3,3v13c0,1.7,1.3,3,3,3h13
               c1.7,0,3-1.3,3-3v-13c0-0.4-0.1-0.8-0.3-1.2"
          />
        </symbol>
      </svg>

      <style>{`
        .checkbox-wrapper-30 .checkbox {
          --dur: calc((var(--size, 2)/2) * 1.6s);
          display: inline-block;
          width: calc(var(--size, 1) * 22px);
          position: relative;
        }
        .checkbox-wrapper-30 .checkbox:after {
          content: "";
          width: 100%;
          padding-top: 100%;
          display: block;
        }
        .checkbox-wrapper-30 .checkbox > * {
          position: absolute;
        }
        .checkbox-wrapper-30 .checkbox input {
          -webkit-appearance: none;
          -moz-appearance: none;
          -webkit-tap-highlight-color: transparent;
          cursor: pointer;
          background-color: var(--bg);
          border-radius: calc(var(--size, 1) * 4px);
          border: calc(var(--newBrdr, var(--size, 1)) * 1px) solid;
          color: var(--newBrdrClr, var(--brdr));
          outline: none;
          margin: 0;
          padding: 0;
          transition: all calc(var(--dur) / 3) linear;
          display: block;
          height: 100%;
          width: 100%;
        }
        .checkbox-wrapper-30 .checkbox input:hover,
        .checkbox-wrapper-30 .checkbox input:checked {
          --newBrdr: calc(var(--size, 1) * 2);
        }
        .checkbox-wrapper-30 .checkbox input:hover {
          --newBrdrClr: var(--brdr-hovr);
        }
        .checkbox-wrapper-30 .checkbox input:checked {
          --newBrdrClr: var(--brdr-actv);
          transition-delay: calc(var(--dur) / 1.3);
        }
        .checkbox-wrapper-30 .checkbox input:checked + svg {
          --dashArray: 16 93;
          --dashOffset: 109;
        }
        .checkbox-wrapper-30 .checkbox svg {
          fill: none;
          left: 0;
          pointer-events: none;
          /* fixed: use --brdr-actv as fallback for stroke */
          stroke: var(--stroke, var(--brdr-actv));
          stroke-dasharray: var(--dashArray, 93);
          stroke-dashoffset: var(--dashOffset, 94);
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-width: 2px;
          top: 0;
          transition: stroke-dasharray var(--dur), stroke-dashoffset var(--dur);
          display: block;
          height: 100%;
          width: 100%;
        }
        .checkbox-wrapper-30 .checkbox input:focus-visible {
          box-shadow: 0 0 0 3px rgba(30,34,53,0.25);
        }
        .checkbox-wrapper-30 .checkbox input:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
};
