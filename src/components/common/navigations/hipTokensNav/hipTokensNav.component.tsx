'use client';

import React, { useState } from 'react';

import { useTrendNavStore } from '@/app/stores/hipNavStore';
import { Info, PlusCircle } from 'lucide-react';
import Button from '../../button.component';
import { Tooltip } from '../../tooltip';
import { HowMigrationWorksModal } from './howMigrationWorksModal.component';
import { MigrationStepsModal } from './migrationStepsModal.component';

const HipTokensNav: React.FC = () => {
  const title = useTrendNavStore((s) => s.title);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [migrationStepsOpen, setMigrationStepsOpen] = useState(false);

  return (
    <>
      <div className="border-default relative hidden h-14 w-full border-b md:flex">
        <div className="absolute inset-0 -z-[1] object-cover">
          <img
            src="/assets/images/newTrendNav.png"
            alt=""
            className="h-full w-full object-cover object-center opacity-80"
          />
        </div>

        <div className="z-10 flex h-full w-full items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <p className="z-10 text-xl font-bold tracking-wider text-white">{title}</p>
            <Button
              onClick={() => setHowItWorksOpen(true)}
              className="!px-2.5 !py-1 outline-none">
              <div className="flex items-center gap-1">
                <p className="text-sm font-semibold">How It Works?</p>
                <Info
                  fill="black"
                  color="white"
                  size={18}
                />
              </div>
            </Button>
          </div>

          <Tooltip text="Coming Soon">
            <button
              disabled
              className="rounded-default flex transform cursor-not-allowed items-center justify-center gap-1 bg-gray-400 px-2.5 py-1.5 text-xs font-medium text-black">
              <PlusCircle
                fill="black"
                color="#BDBDBD"
                size={18}
              />
              <p className="text-sm font-semibold">List on Hyperliquid</p>
            </button>
          </Tooltip>
        </div>
      </div>
      <HowMigrationWorksModal
        isOpen={howItWorksOpen}
        onClose={() => setHowItWorksOpen(false)}
      />
      <MigrationStepsModal
        isOpen={migrationStepsOpen}
        onClose={() => setMigrationStepsOpen(false)}
      />
    </>
  );
};

export default HipTokensNav;
