'use client';

import React from 'react';
import {
  Wallet,
  BadgeAlert,
  ChevronDown,
  Plus,
  Download,
  CircleArrowOutUpRight,
  Link2Off,
} from 'lucide-react';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';

type StatItem = {
  label: string;
  count: number;
  percent: number;
};

type WalletAction = {
  label: string;
  bg: string;
  hover: string;
  buttonIcon?: React.ReactNode;
};

type WalletRow = {
  id: number;
  name: string;
  address: string;
  badgeText?: string;
  badgeColor?: string;
  badgeIcon?: React.ReactNode;
  hype: string;
  actions: WalletAction[];
};

export const WalletInfos: React.FC = () => {
  const stats: StatItem[] = [
    { label: 'Blacklist', count: 0, percent: 0 },
    { label: "Didn't Buy", count: 0, percent: 0 },
    { label: 'Sold > Bought', count: 0, percent: 0 },
    { label: 'Buy/Sell Within 5 Secs', count: 0, percent: 0 },
  ];

  const wallets: WalletRow[] = [
    {
      id: 1,
      name: 'W1 Wallet',
      address: '5GFPE...1NT',
      badgeText: 'PRIMARY',
      badgeColor: 'bg-[#AC6500]',

      hype: '0.092 HYPE',
      actions: [
        {
          label: 'Deposit',
          bg: 'bg-[#005843]',
          hover: 'hover:bg-green-500',
          buttonIcon: <Download size={13} />,
        },
        {
          label: 'Withdraw',
          bg: 'bg-[#652400]',
          hover: 'hover:bg-orange-500',
          buttonIcon: <CircleArrowOutUpRight size={13} />,
        },
      ],
    },
    {
      id: 2,
      name: 'W1 Wallet',
      address: '5GFPE...1NT',
      badgeText: 'BOT WALLET',
      badgeColor: 'bg-[#00669F]',
      badgeIcon: (
        <img src="/assets/icons/telegram.svg" alt="" className="w-3.5 h-3.5" />
      ),
      hype: '0.092 HYPE',
      actions: [
        {
          label: 'Go to Bot',
          bg: 'bg-[#00435C]',
          hover: 'hover:bg-blue-500',
          buttonIcon: (
            <img
              src="/assets/icons/telegram.svg"
              alt=""
              className="w-3.5 h-3.5"
            />
          ),
        },
        {
          label: 'Unlink Wallet',
          bg: 'bg-[#ff000475]',
          hover: 'hover:bg-red-500',
          buttonIcon: <Link2Off size={13} />,
        },
      ],
    },
    {
      id: 3,
      name: 'W1 Wallet',
      address: '5GFPE...1NT',
      badgeText: 'MAKE PRIMARY',
      badgeColor: 'bg-[#AC6500]',

      hype: '0.092 HYPE',
      actions: [
        {
          label: 'Deposit',
          bg: 'bg-[#005843]',
          hover: 'hover:bg-green-500',
          buttonIcon: <Download size={13} />,
        },
        {
          label: 'Withdraw',
          bg: 'bg-[#652400]',
          hover: 'hover:bg-orange-500',
          buttonIcon: <CircleArrowOutUpRight size={13} />,
        },
      ],
    },
  ];

  return (
    <div className="text-white overflow-hidden flex flex-col lg:flex-row">
      <div className="lg:w-1/4 border-b lg:border-b-0 lg:border-r border-default py-4 px-6 relative">
        <div className="flex items-center mb-4 relative right-1">
          <BadgeAlert className="w-4 h-4 text-red-500 mr-2" />
          <span className="text-base font-semibold">Phishing Check</span>
        </div>

        <ul className="space-y-3">
          {stats.map((s, idx) => (
            <li key={idx} className="flex items-center text-sm font-medium">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
              <span>
                {s.label}: {s.count} ({s.percent}%)
              </span>
            </li>
          ))}
        </ul>

        <div className="absolute top-0 left-0 inset-0 flex items-center justify-center bg-black/50 bg-opacity-50 backdrop-blur-sm text-gray-400 text-sm font-semibold">
          Coming Soon...
        </div>
      </div>

      <div className="lg:w-3/4 flex flex-col relative">
        <div className="card-bg px-4 py-3 flex flex-col lg:flex-row items-start lg:items-center justify-between">
          <div className="flex items-center space-x-2 mb-2 lg:mb-0">
            <Wallet className="w-5 h-5 text-gray-300" />
            <span className="text-sm font-semibold">All Wallet</span>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-lg">0.091 HYPE</span>
            <p className="flex items-center space-x-1 text-xs text-red-500 font-medium">
              <ChevronDown size={13} strokeWidth={3} />
              <span>$14.66 USD</span>
            </p>
            <button className="flex items-center space-x-2 px-3 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs gap-1 hover:bg-gray-100 transition-all duration-200 hover:shadow-lg transform hover:scale-[1.01] active:scale-95 cursor-pointer">
              <Plus size={14} strokeWidth={3} />
              Create Wallet
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[8.5rem]">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between border-b border-default px-4 py-3 transition"
            >
              <div className="flex items-center space-x-3">
                <Wallet className="w-4 h-4 text-gray-300" />

                <div className="flex flex-col">
                  <div className="flex items-center space-x-1 font-medium text-xs">
                    <span>{w.name}</span>
                    <span className="text-xxs text-gray-400">{w.address}</span>
                    <CopyWithFeedback
                      textToCopy={w.address}
                      successMessage="Address copied!"
                      className="icon w-3 h-3 hover:text-green-400 transition-colors duration-200"
                    />
                    {w.badgeText && (
                      <span
                        className={`flex items-center space-x-1 ml-2 px-1 py-0.5 text-xxs font-semibold rounded-full ${w.badgeColor}`}
                      >
                        {w.badgeIcon}
                        <span>{w.badgeText}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1 text-sm">
                  <img
                    src="assets/icons/tokens/hype.svg"
                    alt=""
                    className="w-4 h-4"
                  />
                  <span>{w.hype}</span>
                </div>

                <div className="flex space-x-2">
                  {w.actions.map((a) => (
                    <button
                      key={a.label}
                      className={`${a.bg} ${a.hover} text-xs px-2 py-1 rounded transition flex items-center gap-2`}
                    >
                      {a.buttonIcon}
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="absolute top-0 left-0 inset-0 flex items-center justify-center bg-black/50 bg-opacity-50 backdrop-blur-sm text-gray-400 text-sm font-semibold">
          Coming Soon...
        </div>
      </div>
    </div>
  );
};
