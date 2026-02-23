export const truncateAddress = (addr: string | undefined) => {
  if (!addr) return '';
  if (addr.length <= 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-6)}`;
};
