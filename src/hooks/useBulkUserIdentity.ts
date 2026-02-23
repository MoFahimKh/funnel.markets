'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getPrimaryHLNames } from '@/lib/hlNamesClient';
import { getHypeNamesForAddresses } from '@/lib/hypeNameClient';

type NamesByAddress = Record<
  string,
  { hl: string | null; hype: string | null }
>;

export function useBulkUserIdentity(addresses: string[]) {
  const [names, setNames] = useState<NamesByAddress>({});
  const [loading, setLoading] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  const uniqLower = useMemo(() => {
    const out = new Set<string>();
    for (const a of addresses || []) {
      if (!a) continue;
      const lower = String(a).toLowerCase();
      if (/^0x[a-f0-9]{40}$/.test(lower)) out.add(lower);
    }
    return Array.from(out);
  }, [addresses]);

  const missing = useMemo(() => {
    return uniqLower.filter((a) => !names[a]);
  }, [uniqLower, names]);

  useEffect(() => {
    if (!missing.length) return;

    inFlight.current?.abort();
    const ac = new AbortController();
    inFlight.current = ac;

    (async () => {
      setLoading(true);
      try {
        const [hlRes, hypeRes] = await Promise.allSettled([
          getPrimaryHLNames(missing),
          getHypeNamesForAddresses(missing),
        ]);
        if (ac.signal.aborted) return;

        setNames((prev) => {
          const next: NamesByAddress = { ...prev };

          if (hlRes.status === 'fulfilled' && Array.isArray(hlRes.value)) {
            for (const p of hlRes.value) {
              if (!p?.address) continue;
              const addr = String(p.address).toLowerCase();
              const hl = p.primaryName ?? null;
              next[addr] = {
                hl,
                hype: next[addr]?.hype ?? null,
              };
            }
          }

          if (hypeRes.status === 'fulfilled' && hypeRes.value) {
            for (const [addrRaw, hypeName] of Object.entries(hypeRes.value)) {
              const addr = addrRaw.toLowerCase();
              const hype = hypeName ?? null;
              next[addr] = {
                hl: next[addr]?.hl ?? null,
                hype,
              };
            }
          }

          return next;
        });
      } catch (e) {
      } finally {
        if (!ac.signal.aborted) setLoading(false);
        if (inFlight.current === ac) inFlight.current = null;
      }
    })();

    return () => ac.abort();
  }, [missing.join('|')]);

  const displayMap = useMemo(() => {
    const out: Record<string, string | null> = {};
    for (const a of uniqLower) {
      const rec = names[a];
      out[a] = rec?.hl || rec?.hype || null;
    }
    return out;
  }, [uniqLower, names]);

  const comboTooltipMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const a of uniqLower) {
      const rec = names[a];
      if (!rec) continue;
      if (rec.hl && rec.hype) out[a] = `${rec.hl} • ${rec.hype}`;
      else if (rec.hl) out[a] = rec.hl;
      else if (rec.hype) out[a] = rec.hype;
    }
    return out;
  }, [uniqLower, names]);

  const getLabel = (addr: string) => {
    const a = String(addr || '').toLowerCase();
    return displayMap[a] ?? null;
  };

  const getTooltip = (addr: string) => {
    const a = String(addr || '').toLowerCase();
    return comboTooltipMap[a] || a;
  };

  return {
    loading,
    names,
    displayMap,
    comboTooltipMap,
    getLabel,
    getTooltip,
    refresh: () => setNames({}),
  };
}
