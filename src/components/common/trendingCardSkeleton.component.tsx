'use client';

import { motion } from 'framer-motion';
import React from 'react';

const TrendingCardSkeleton: React.FC = () => {
  const shimmer = {
    initial: { opacity: 0.6 },
    animate: { opacity: 1 },
    transition: {
      duration: 1.5,
      repeat: Infinity,
      repeatType: 'reverse' as const,
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}>
      <div className="border-default rounded-md border p-3 transition-all duration-300 hover:rounded-xl hover:border-white/30">
        <div className="mb-2 flex w-full items-center gap-3">
          <motion.div
            className="border-default card-bg h-16 w-16 shrink-0 overflow-hidden rounded-full border"
            {...shimmer}
          />

          <div className="flex w-full flex-col gap-2">
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-2">
                <motion.div
                  className="card-bg h-6 w-32 rounded"
                  {...shimmer}
                />
                <motion.div
                  className="card-bg h-5 w-12 rounded"
                  {...shimmer}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <motion.div
                  className="card-bg h-3 w-3 rounded"
                  {...shimmer}
                />
                <motion.div
                  className="card-bg h-4 w-4 rounded-full"
                  {...shimmer}
                />
              </div>
            </div>

            <div className="flex w-full items-center justify-between">
              <motion.div
                className="card-bg h-4 w-40 rounded"
                {...shimmer}
              />
              <motion.div
                className="card-bg h-4 w-48 rounded"
                {...shimmer}
              />
            </div>

            <div className="flex w-full items-center justify-between">
              <motion.div
                className="card-bg h-4 w-32 rounded"
                {...shimmer}
              />
              <motion.div
                className="card-bg h-4 w-40 rounded"
                {...shimmer}
              />
            </div>
          </div>
        </div>

        <div className="mb-3">
          <motion.div
            className="card-bg mb-2 h-4 w-40 rounded"
            {...shimmer}
          />
          <motion.div
            className="card-bg h-4 w-full overflow-hidden rounded"
            {...shimmer}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <motion.div
            className="card-bg h-7 rounded-md"
            {...shimmer}
          />
          <motion.div
            className="card-bg h-7 rounded-md"
            {...shimmer}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default TrendingCardSkeleton;
