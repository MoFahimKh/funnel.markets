import React from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import {
  Plus,
  Link2Off,
  Settings,
  Wallet,
  Download,
  LogOut,
} from 'lucide-react';
import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';

type WalletRow = {
  walletName: string;
  address: string;
  isPrimary: boolean;
  isBot: boolean;
  balance: string;
};

const AllWalletTables = () => {
  const totalBalance = '0.091 HYPE';
  const usdChange = '-$14.66 USD';

  const data: WalletRow[] = [
    {
      walletName: 'W1 WALLET',
      address: '5GFPE…1NT',
      isPrimary: true,
      isBot: false,
      balance: '0.092 HYPE',
    },
    {
      walletName: 'W1 WALLET',
      address: '5GFPE…1NT',
      isPrimary: false,
      isBot: true,
      balance: '0.092 HYPE',
    },
    {
      walletName: 'W1 WALLET',
      address: '5GFPE…1NT',
      isPrimary: false,
      isBot: false,
      balance: '0.092 HYPE',
    },
    {
      walletName: 'W1 WALLET',
      address: '5GFPE…1NT',
      isPrimary: false,
      isBot: false,
      balance: '0.092 HYPE',
    },
  ];

  const columns: TableColumn[] = [
    {
      key: 'walletName',
      header: 'Wallet Name',
      align: 'partiallyLeft',
      width: '1.5fr',
      render: (_: any, row: WalletRow) => (
        <div className="flex items-center gap-2 text-xs font-medium">
          <Wallet size={16} />
          {row.walletName}
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      width: '1.5fr',
      render: (_: any, row: WalletRow) => (
        <div className="flex items-center gap-1 text-xs text-[#727272]">
          {row.address}
          <CopyWithFeedback textToCopy={row.address} showMessage={false} />
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      align: 'center',
      width: '1fr',
      render: (_: any, row: WalletRow) => {
        if (row.isPrimary) {
          return (
            <span className="px-2 py-1 bg-[#AC6500] rounded-full text-xxs font-semibold uppercase">
              Primary
            </span>
          );
        }
        if (row.isBot) {
          return (
            <div className="items-center gap-1 px-1.5 py-0.5 bg-[#00669F] border border-[#40B3E0] rounded-full inline-flex text-center">
              <img src="/assets/icons/telegram.svg" alt="telegram" />
              <span className=" text-xxs font-semibold uppercase ">
                Bot Wallet
              </span>
            </div>
          );
        }
        return (
          <div className="flex items-center justify-center">
            <button className="flex items-center justify-center gap-1 px-2 py-1 bg-[#2B2B2B] rounded-default text-xxs font-semibold uppercase">
              <Settings size={12} />
              Make Primary
            </button>
          </div>
        );
      },
    },
    {
      key: 'balance',
      header: 'Balance',
      sortable: true,
      width: '1fr',
      align: 'right',
      render: (val: string) => (
        <div className="flex items-center justify-end gap-2 text-xs font-medium">
          <img src="/assets/icons/tokens/hype.svg" alt="" />
          <span className="text-xs font-medium">{val}</span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '2fr',
      align: 'partiallyRight',
      render: (_: any, row: WalletRow) => {
        if (row.isPrimary || (!row.isPrimary && !row.isBot)) {
          return (
            <div className="flex justify-end gap-2">
              <button className="flex items-center gap-1 px-3 py-1 bg-[#005843] rounded-default text-xs font-medium">
                <Download size={14} /> Deposit
              </button>
              <button className="flex items-center gap-1 px-3 py-1 bg-[#652400] rounded-default text-xs font-medium">
                <LogOut size={14} /> Withdraw
              </button>
            </div>
          );
        } else {
          return (
            <div className="flex justify-end gap-2">
              <button className="flex items-center gap-1 px-3 py-1 bg-[#00435C] rounded-default text-xs font-medium">
                <img src="/assets/icons/telegram.svg" alt="" /> Go to Bot
              </button>
              <button className="flex items-center gap-1 px-3 py-1 bg-[#ff000465] rounded-default text-xs font-medium">
                <Link2Off size={14} /> Unlink Wallet
              </button>
            </div>
          );
        }
      },
    },
  ];

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-6 py-2">
        <div className="flex items-baseline gap-3">
          <span className="uppercase font-medium text-xs">Total Bal</span>
          <span className="font-semibold text-base">{totalBalance}</span>
          <span className="text-[#FF0000] text-xs">{usdChange}</span>
        </div>
        <button className="flex items-center gap-1 px-2 py-1.5 bg-white text-black rounded-default text-xs font-medium">
          <Plus size={16} /> Create Wallet
        </button>
      </div>

      <Table
        columns={columns}
        data={data}
        headerClassName="bg-black bg-opacity-20"
      />
    </div>
  );
};

export default AllWalletTables;
