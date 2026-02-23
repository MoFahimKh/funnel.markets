'use client';

import { useEffect } from 'react';
import { useFeatureUpdateStore } from '@/app/stores/featureUpdateStore';

export default function FeatureUpdateAutoOpen({
  tourId = 'feature-updates',
  delay = 2 * 1000,
}: {
  tourId?: string;
  delay?: number;
}) {
  const { hasSeen, openTour, open } = useFeatureUpdateStore();

  useEffect(() => {
    if (open) return;
    if (!hasSeen(tourId)) {
      const t = setTimeout(() => openTour(tourId, 0), delay);
      return () => clearTimeout(t);
    }
  }, [hasSeen, openTour, tourId, delay, open]);

  return null;
}
