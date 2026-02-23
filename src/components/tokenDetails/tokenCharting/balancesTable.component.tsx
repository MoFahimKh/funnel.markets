'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { SendModal } from '@/components/coreTerminal/rightSidebar/sendModal.component';
import { TransferModal } from '@/components/coreTerminal/rightSidebar/transferModal.component';
import { useAccountStateHl } from '@/hooks/useAccountStateHl';
import { formatPriceWithSubscript } from '@/utils/formatNumbers';
import { useWallets } from '@privy-io/react-auth';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

function BalancesTable({ searchTerm = '' }: { searchTerm?: string }) {
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';

  const { balances, isLoading } = useAccountStateHl(evmAddress);

  const [openTransferModal, setOpenTransferModal] = useState(false);
  const [openSendModal, setOpenSendModal] = useState(false);
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const router = useRouter();

  const handleOpenTransfer = (token: string) => {
    const tokenId = balances[token]?.tokenId || null;
    setSelectedToken(token);
    setSelectedTokenId(tokenId);
    setOpenTransferModal(true);
  };

  const handleOpenSend = (token: string) => {
    const tokenId = balances[token]?.tokenId || null;
    setSelectedToken(token);
    setSelectedTokenId(tokenId);
    setOpenSendModal(true);
  };

  const tableData = useMemo(() => {
    return Object.entries(balances).map(([coin, data]) => {
      const total = data?.total ?? 0;
      const tokenId = data?.tokenId || '';

      return {
        coin,
        tokenId,
        totalBalance: formatPriceWithSubscript(total, '0.00'),
        availableBalance: formatPriceWithSubscript(total, '0.00'),
        pnlValue: '-',
      };
    });
  }, [balances]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredData = useMemo(() => {
    if (!normalizedSearch) return tableData;
    return tableData.filter((row) => String(row.coin).toLowerCase().includes(normalizedSearch));
  }, [tableData, normalizedSearch]);

  const handleOpenMarket = (token: string) => {
    if (token !== 'USDC') {
      router.push(`/hype/core/${token}?quote=USDC`);
    } else {
      router.push(`/hype/core/USDH?quote=USDC`);
    }
  };

  const columns: TableColumn[] = [
    {
      key: 'coin',
      header: 'COIN',
      align: 'center',
      sortable: false,
      render: (_: any, row: any) => {
        return (
          <button
            onClick={() => {
              row.coin !== 'HBNB' && handleOpenMarket(row.coin);
            }}
            className="text-xs font-bold text-white transition-all duration-200 hover:underline">
            {row.coin}
          </button>
        );
      },
    },
    { key: 'totalBalance', header: 'TOTAL BALANCE', align: 'center', sortable: false },
    { key: 'availableBalance', header: 'AVAILABLE BALANCE', align: 'center', sortable: false },
    { key: 'pnlValue', header: 'PNL VALUE', align: 'center', sortable: false },
    {
      key: 'send',
      header: 'SEND',
      align: 'center',
      sortable: false,
      render: (_: any, row: any) => {
        // rowData might be missing tokenId if Table component strips extra props
        const rowData = row || _ || {};
        return (
          <button
            // Pass ONLY coin, handler will resolve ID
            onClick={() => handleOpenSend(rowData.coin)}
            disabled={!rowData.coin}
            className="h-[27px] cursor-pointer rounded-md border border-[#0031A3] bg-[linear-gradient(276.62deg,_#0020B0_-22.71%,_#000B3D_106.53%)] px-2 text-xs leading-none font-bold text-white uppercase hover:brightness-110 disabled:opacity-50">
            send
          </button>
        );
      },
    },
    {
      key: 'transfer',
      header: 'TRANSFER',
      align: 'center',
      sortable: false,
      render: (_: any, row: any) => {
        const rowData = row || _ || {};
        return (
          <button
            // Pass ONLY coin, handler will resolve ID
            onClick={() => handleOpenTransfer(rowData.coin)}
            disabled={!rowData.coin}
            className="h-[22px] cursor-pointer rounded-md bg-[linear-gradient(276.62deg,_#0020B0_-22.71%,_#000B3D_106.53%)] px-2 text-xs leading-none font-bold text-white uppercase hover:brightness-110 disabled:opacity-50">
            <Image
              src={'/assets/icons/transfer.svg'}
              alt="transfer"
              width={12}
              height={10}
            />
          </button>
        );
      },
    },
  ];

  return (
    <div className="min-h-0 w-full flex-1 shrink-0">
      <Table
        columns={columns}
        data={filteredData}
        headerClassName="bg-black bg-opacity-20"
        loading={isLoading}
        skeletonVariant="default"
        className="h-full w-full"
        maxHeight="h-full"
        emptyState={<TableEmptyState message="No balances found for this account." />}
      />

      <TransferModal
        isOpen={openTransferModal}
        onClose={() => {
          setOpenTransferModal(false);
          setSelectedToken(null);
          setSelectedTokenId(null);
        }}
        tokenSymbol={selectedToken}
        tokenId={selectedTokenId}
      />

      <SendModal
        isOpen={openSendModal}
        onClose={() => {
          setOpenSendModal(false);
          setSelectedToken(null);
          setSelectedTokenId(null);
        }}
        tokenSymbol={selectedToken}
        // tokenId={selectedTokenId}
      />
    </div>
  );
}

export default BalancesTable;
