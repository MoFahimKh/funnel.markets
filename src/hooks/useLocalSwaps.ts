'use client';

import { useState, useEffect } from 'react';

const STORAGE_KEY = 'swap_transactions';
const STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export function useLocalSwaps(fulfilledHashes: string[]) {
  const [localSwaps, setLocalSwaps] = useState<any[]>([]);

  // Load from storage
  const load = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    let txs: any[] = [];

    try {
      txs = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(txs)) txs = [];
    } catch {
      txs = [];
    }

    const now = Date.now();
    const filtered = txs.filter((t: any) => {
      if (fulfilledHashes.includes(t.hash)) return false;
      if (t?.status === 'PENDING') {
        const ts = Number(t?.timestamp);
        if (!Number.isFinite(ts)) return false;
        if (now - ts > STALE_THRESHOLD_MS) return false;
      }
      return true;
    });

    if (filtered.length !== txs.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    }

    setLocalSwaps(filtered);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    load();

    // listen to storage events (cross-tab + same tab updates)
    const handler = () => load();
    window.addEventListener('storage', handler);

    return () => window.removeEventListener('storage', handler);
  }, [fulfilledHashes]);

  return localSwaps;
}
