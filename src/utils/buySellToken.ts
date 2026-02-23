import { ethers } from 'ethers';
import { toast } from 'sonner';

export const handleMaxClick = (
  selectedFilter: 'BUY' | 'SELL',
  fetchedHypeBalance: string | null,
  setAmount: (amount: string) => void,
  fetchedTokenBalance: string | null,
) => {
  if (selectedFilter === 'BUY') {
    if (!fetchedHypeBalance || parseFloat(fetchedHypeBalance) <= 0) return;

    const GAS_RESERVE = ethers.parseEther('0.01');
    const balanceWei = ethers.parseEther(fetchedHypeBalance);

    if (balanceWei <= GAS_RESERVE) {
      toast.error('Insufficient balance to cover gas fees.');
      setAmount('0');
      return;
    }

    const maxAmountWei = balanceWei - GAS_RESERVE;
    setAmount(ethers.formatEther(maxAmountWei));
  } else {
    if (!fetchedTokenBalance || parseFloat(fetchedTokenBalance) <= 0) return;
    // For ERC20 tokens, we can use the full balance as gas is paid in HYPE.
    setAmount(fetchedTokenBalance);
  }
};
