import { ENVIO_POOL_SEARCH_BY_ADDRESS, ENVIO_POOL_SEARCH_BY_TEXT } from '@/app/graphql/header.queries';
import { FACTORY_TO_SOURCE } from '@/constants/constants';
import { ensureChainPrefixed } from '@/helper/tokenHelper';
import { envioClientNew } from '@/lib/apolloClient';
import { useEffect, useMemo, useRef, useState } from 'react';

type EnvioSrc = 'v3' | 'v2';

type EnvioToken = {
  id: string;
  name: string;
  symbol: string;
};

type EnvioPool = {
  id: string;
  factoryAddress: string;
  token0: EnvioToken;
  token1: EnvioToken;
  dexName?: string;
};

type SearchRow = {
  token: EnvioToken;
  pool: EnvioPool;
  _src: EnvioSrc;
};

const EXCLUDE = new Set(['WHYPE', 'WETH']);
const isAddressLike = (s: string) => /^0x[0-9a-fA-F]{3,}$/.test(s.trim());

export function useEnvioPoolSearch(search: string) {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<SearchRow[]>([]);

  const cancelRef = useRef(false);

  const s = search.trim();
  const lower = s.toLowerCase();

  const searchParam = useMemo(() => (s ? `%${lower}%` : ''), [lower, s]);
  const isAddress = useMemo(() => isAddressLike(s), [s]);

  useEffect(() => {
    if (!s) {
      setRows([]);
      setLoading(false);
      return;
    }

    cancelRef.current = false;
    setLoading(true);

    const fetchPools = async () => {
      try {
        const { data } = await envioClientNew.query({
          query: isAddress ? ENVIO_POOL_SEARCH_BY_ADDRESS : ENVIO_POOL_SEARCH_BY_TEXT,
          variables: {
            query: isAddress ? ensureChainPrefixed(lower) : searchParam,
          },
          fetchPolicy: 'network-only',
        });

        if (cancelRef.current) return;

        const rawPools: EnvioPool[] = data?.Pool || [];
        const seen = new Set<string>();
        const out: SearchRow[] = [];

        rawPools.forEach((pool) => {
          const pid = pool.id.toLowerCase();
          if (seen.has(pid)) return;
          seen.add(pid);

          const mutablePool = { ...pool };

          const factory = (mutablePool.factoryAddress || '').toLowerCase();
          const dexName = FACTORY_TO_SOURCE[factory] || 'uniV3';

          mutablePool.dexName = dexName;

          const _src: EnvioSrc = 'v3';

          let primaryToken = mutablePool.token0;

          if (isAddress) {
            const searchId = ensureChainPrefixed(lower).toLowerCase();
            if (mutablePool.token1.id.toLowerCase() === searchId) {
              primaryToken = mutablePool.token1;
            }
          } else {
            const s1 = (mutablePool.token1.symbol || '').toLowerCase();
            const n1 = (mutablePool.token1.name || '').toLowerCase();

            if (
              (s1.includes(lower) || n1.includes(lower)) &&
              !EXCLUDE.has((mutablePool.token1.symbol || '').toUpperCase())
            ) {
              primaryToken = mutablePool.token1;
            }
          }

          out.push({
            token: primaryToken,
            pool: mutablePool,
            _src,
          });
        });

        setRows(out);
      } catch (e) {
        console.error('Envio search error:', e);
        setRows([]);
      } finally {
        if (!cancelRef.current) setLoading(false);
      }
    };

    fetchPools();

    return () => {
      cancelRef.current = true;
    };
  }, [s, isAddress, searchParam, lower]);

  return { rows, loading };
}
