import { TokenIcon } from '@/components/common/tokenIcon.component';
import { Tooltip } from '@/components/common/tooltip';
import { useRouter } from 'next/navigation';

export default function TokenCards({ tokens, isWatchList }: { tokens: any[]; isWatchList?: boolean }) {
  const router = useRouter();

  if (isWatchList) {
    return (
      <div className="flex w-full items-center justify-start gap-5 px-4">
        {tokens.map((token, index) => (
          <div
            key={index}
            className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-0.5 transition hover:bg-white/5"
            onClick={() => {
              if (token.name === 'Tokabu') {
                router.push(`/hype/token/${token.baseToken}?poolId=${token.id}&src=funnelv3`);
              } else {
                router.push(`/hype/token/${token.baseToken}?poolId=${token.id}&src=hyperswapv3`);
              }
            }}>
            <div className="flex w-full items-center justify-between gap-2">
              <TokenIcon
                src={token.imageUrl ?? null}
                symbol={token.symbol}
                size={7.5}
              />
              <div className="-gap-1 flex flex-col">
                <Tooltip
                  text={token.name}
                  placement={index === 0 ? 'bottom' : 'top'}>
                  <p className="max-w-[8rem] truncate text-[13px] font-semibold tracking-wider text-white uppercase">
                    {token.name}
                  </p>
                </Tooltip>
                <p className="text-muted text-[11px] font-semibold">{token.price}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-x-hidden overflow-y-auto">
      {tokens.map((token, index) => (
        <div
          key={index}
          className="border-default flex cursor-pointer items-center justify-between border-b px-2 py-2 transition hover:bg-white/5"
          onClick={() => {
            if (token.name === 'Tokabu') {
              router.push(`/hype/token/${token.baseToken}?poolId=${token.id}&src=funnelv3`);
            } else {
              router.push(`/hype/token/${token.baseToken}?poolId=${token.id}&src=hyperswapv3`);
            }
          }}>
          <div className="flex items-center gap-2">
            <TokenIcon
              src={token.imageUrl ?? null}
              symbol={token.symbol}
            />
            <div className="space-y-1">
              <Tooltip
                text={token.name}
                placement={index === 0 ? 'bottom' : 'top'}>
                <h1 className="max-w-[8rem] truncate text-sm font-medium uppercase">{token.name}</h1>
              </Tooltip>
              <p className="text-muted text-xs font-medium">{token.volume}</p>
            </div>
          </div>
          <div className="space-y-1 text-end">
            <h1 className="text-xs font-semibold">{token.price}</h1>
            <p className={`${token.changeColor} text-xs font-medium`}>{token.change}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
