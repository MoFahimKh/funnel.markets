'use client';

import { useQuery as useAuditQuery } from '@apollo/client';
import { InlineShimmer } from '../common/loadingSkeletons/inlineShimmer';
import {
  ContractAnalysisResponse,
  getContractFromHyperscan,
} from '@/utils/getContractFromHyperscan';
import { useEffect, useState } from 'react';
import { useDexPaidStatus } from '@/hooks/useDexPaidStatus';
import { erc20Client } from '@/lib/apolloClient';
import {
  GET_BUBBLEMAPS_TOKEN_AUDIT_INFO,
  GET_DEPLOYER_BALANCE,
} from '@/app/graphql/trendings';
import { Tooltip } from './tooltip';
import { COLORS } from '@/constants/constants';
import { formatTokenValue } from '@/utils/formatNumbers';

interface AuditCellProps {
  tokenId: string;
}

interface Balance {
  account: { id: string } | null;
  valueExact: string;
}

interface DeployerBalance {
  valueExact: string;
  contract: { id: string };
}

function formatHoldingPct(rawPct: number): string {
  return `${formatTokenValue(rawPct, '0', 2)}%`;
}

const AuditCell: React.FC<AuditCellProps> = ({ tokenId }) => {
  const [contractAnalysis, setContractAnalysis] =
    useState<ContractAnalysisResponse | null>(null);

  useEffect(() => {
    let isCancelled = false;
    setContractAnalysis(null);
    if (tokenId) {
      getContractFromHyperscan(tokenId)
        .then((result) => !isCancelled && setContractAnalysis(result))
        .catch(() => !isCancelled && setContractAnalysis(null));
    }
    return () => {
      isCancelled = true;
    };
  }, [tokenId]);

  const dexPaid = useDexPaidStatus(tokenId, 'hyperevm');

  const { data: auditData, loading: auditLoading } = useAuditQuery(
    GET_BUBBLEMAPS_TOKEN_AUDIT_INFO,
    {
      client: erc20Client,
      variables: { tokenId },
      skip: !tokenId,
      fetchPolicy: 'cache-first',
    },
  );

  const deployerAddress = auditData?.erc20Contract?.deployer?.id;

  const { data: deployerBalanceData, loading: deployerBalanceLoading } =
    useAuditQuery(GET_DEPLOYER_BALANCE, {
      client: erc20Client,
      variables: { deployerAddress },
      skip: !deployerAddress,
    });

  const renderTop10Pct = () => {
    if (auditLoading)
      return { value: <InlineShimmer />, color: COLORS.SHIMMER };

    const totalSupply = BigInt(
      auditData?.erc20Contract?.totalSupply?.valueExact || '0',
    );
    const balances = auditData?.erc20Contract?.balances;

    if (totalSupply === BigInt(0) || !balances || balances.length === 0) {
      return { value: 'N/A', color: COLORS.GRAY };
    }

    const top10Balances = balances
      .filter((b: Balance) => b.account !== null)
      .slice(0, 10)
      .reduce(
        (sum: bigint, b: Balance) => sum + BigInt(b.valueExact),
        BigInt(0),
      );

    const top10PctNum =
      Number(Number(top10Balances * BigInt(10000)) / Number(totalSupply)) / 100;
    const color =
      top10PctNum > 70
        ? COLORS.RED
        : top10PctNum > 50
          ? COLORS.ORANGE
          : top10PctNum > 25
            ? COLORS.YELLOW
            : COLORS.GREEN;

    return { value: formatHoldingPct(top10PctNum), color };
  };

  const renderDevHoldsPct = () => {
    if (auditLoading || deployerBalanceLoading)
      return { value: <InlineShimmer />, color: COLORS.SHIMMER };

    const totalSupply = BigInt(
      auditData?.erc20Contract?.totalSupply?.valueExact || '0',
    );
    if (totalSupply === BigInt(0)) return { value: 'N/A', color: COLORS.GRAY };

    const tokenBalance = deployerBalanceData?.erc20Balances.find(
      (balance: DeployerBalance) => balance.contract.id === tokenId,
    );

    const deployerBalance = BigInt(tokenBalance?.valueExact || '0');
    const devHoldsPctNum =
      Number((deployerBalance * BigInt(10000)) / totalSupply) / 100;
    const color =
      devHoldsPctNum > 70
        ? COLORS.RED
        : devHoldsPctNum > 50
          ? COLORS.ORANGE
          : devHoldsPctNum > 25
            ? COLORS.YELLOW
            : COLORS.GREEN;

    return { value: `${devHoldsPctNum.toFixed(2)}%`, color };
  };

  const renderBurntPct = () => {
    if (auditLoading)
      return { value: <InlineShimmer />, color: COLORS.SHIMMER };

    const totalMinted = BigInt(
      auditData?.erc20Contract?.totalMintedExact || '0',
    );
    const totalBurned = BigInt(
      auditData?.erc20Contract?.totalBurnedExact || '0',
    );

    if (totalMinted > BigInt(0)) {
      const burntPctNum =
        Number((totalBurned * BigInt(10000)) / totalMinted) / 100;
      return { value: `${burntPctNum.toFixed(2)}%`, color: COLORS.WHITE };
    }
    return { value: 'N/A', color: COLORS.GRAY };
  };

  const renderContractStatus = () => {
    if (contractAnalysis === null)
      return { value: <InlineShimmer />, color: COLORS.SHIMMER };
    const isVerified = contractAnalysis?.isVerified;
    return {
      value: isVerified ? 'TRUE' : 'FALSE',
      color: isVerified ? COLORS.GREEN : COLORS.RED,
    };
  };

  const renderDexPaidStatus = () => {
    if (dexPaid === 'loading')
      return { value: <InlineShimmer />, color: COLORS.SHIMMER };
    if (dexPaid === true) return { value: 'TRUE', color: COLORS.GREEN };
    if (dexPaid === false) return { value: 'FALSE', color: COLORS.RED };
    return { value: 'N/A', color: COLORS.GRAY };
  };

  // Call each function once to get its data object
  const top10Pct = renderTop10Pct();
  const burntPct = renderBurntPct();
  const dexPaidStatus = renderDexPaidStatus();
  const contractStatus = renderContractStatus();
  const devHoldsPct = renderDevHoldsPct();

  return (
    <div className="flex items-center justify-center">
      <div className="flex flex-col items-start justify-center gap-y-2 gap-x-3 text-[10px] font-bold uppercase h-14 flex-wrap">
        <Tooltip
          text="Top 10% Holders"
          placement="left"
          toolTipClassName="!text-[10px]"
        >
          <div className="flex items-center gap-0.5">
            <svg
              width="17"
              height="17"
              viewBox="0 0 43 44"
              fill={top10Pct.color}
              xmlns="http://www.w3.org/2000/svg"
            >
              <mask
                id="mask0_3369_48223"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="43"
                height="44"
              >
                <rect
                  y="0.558594"
                  width="42.8824"
                  height="42.8824"
                  fill="#D9D9D9"
                />
              </mask>
              <g mask="url(#mask0_3369_48223)">
                <path d="M17.2874 25.038L18.8508 19.9457L14.7412 16.6402H19.8335L21.4416 11.6372L23.0497 16.6402H28.1419L23.9877 19.9457L25.5511 25.038L21.4416 21.8665L17.2874 25.038ZM10.721 41.6549V27.8521C9.58937 26.6014 8.71088 25.172 8.08551 23.5639C7.46014 21.9558 7.14746 20.2435 7.14746 18.4269C7.14746 14.4365 8.5322 11.0565 11.3017 8.28704C14.0712 5.51756 17.4511 4.13281 21.4416 4.13281C25.432 4.13281 28.812 5.51756 31.5815 8.28704C34.351 11.0565 35.7357 14.4365 35.7357 18.4269C35.7357 20.2435 35.423 21.9558 34.7976 23.5639C34.1723 25.172 33.2938 26.6014 32.1622 27.8521V41.6549L21.4416 38.0813L10.721 41.6549ZM21.4416 29.1475C24.4195 29.1475 26.9508 28.1052 29.0353 26.0207C31.1199 23.9361 32.1622 21.4049 32.1622 18.4269C32.1622 15.449 31.1199 12.9177 29.0353 10.8332C26.9508 8.74862 24.4195 7.70634 21.4416 7.70634C18.4636 7.70634 15.9324 8.74862 13.8478 10.8332C11.7633 12.9177 10.721 15.449 10.721 18.4269C10.721 21.4049 11.7633 23.9361 13.8478 26.0207C15.9324 28.1052 18.4636 29.1475 21.4416 29.1475Z" />
              </g>
            </svg>
            <p style={{ color: top10Pct.color }}>{top10Pct.value}</p>
          </div>
        </Tooltip>
        {/* <Tooltip
          text="Burnt %"
          placement="left"
          toolTipClassName="!text-[10px]"
        >
          <div className="flex items-center gap-1">
            <svg
              width="17"
              height="17"
              viewBox="0 0 43 43"
              fill={burntPct.color}
              xmlns="http://www.w3.org/2000/svg"
            >
              <mask
                id="mask0_3369_48218"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="43"
                height="43"
              >
                <rect width="42.8824" height="42.8824" fill="#D9D9D9" />
              </mask>
              <g mask="url(#mask0_3369_48218)">
                <path d="M7.14746 25.0138C7.14746 21.8869 7.89195 19.1026 9.38092 16.6607C10.8699 14.2188 12.5078 12.164 14.2945 10.4963C16.0813 8.82868 17.7192 7.55561 19.2081 6.67711L21.4416 5.35938V11.2557C21.4416 12.3575 21.8138 13.2286 22.5583 13.8688C23.3028 14.5091 24.1366 14.8292 25.0598 14.8292C25.566 14.8292 26.0499 14.725 26.5115 14.5165C26.9731 14.3081 27.3975 13.9656 27.7846 13.4892L28.5886 12.5064C30.7328 13.7572 32.46 15.4918 33.7703 17.7104C35.0806 19.929 35.7357 22.3634 35.7357 25.0138C35.7357 27.6344 35.0954 30.0242 33.8149 32.1832C32.5344 34.3422 30.8519 36.0471 28.7673 37.2978C29.2736 36.5831 29.6681 35.8014 29.951 34.9527C30.234 34.104 30.3754 33.2031 30.3754 32.2502C30.3754 31.059 30.1521 29.9348 29.7054 28.8777C29.2587 27.8205 28.6184 26.875 27.7846 26.0412L21.4416 19.8322L15.1432 26.0412C14.2796 26.9048 13.6245 27.8577 13.1778 28.9C12.7311 29.9423 12.5078 31.059 12.5078 32.2502C12.5078 33.2031 12.6492 34.104 12.9321 34.9527C13.215 35.8014 13.6096 36.5831 14.1158 37.2978C12.0313 36.0471 10.3487 34.3422 9.06823 32.1832C7.78772 30.0242 7.14746 27.6344 7.14746 25.0138ZM21.4416 24.8351L25.2385 28.5426C25.7447 29.0489 26.1318 29.6147 26.3999 30.2401C26.6679 30.8654 26.8019 31.5355 26.8019 32.2502C26.8019 33.7094 26.2807 34.9527 25.2385 35.9801C24.1962 37.0074 22.9305 37.5211 21.4416 37.5211C19.9526 37.5211 18.687 37.0074 17.6447 35.9801C16.6024 34.9527 16.0813 33.7094 16.0813 32.2502C16.0813 31.5653 16.2153 30.9027 16.4833 30.2624C16.7513 29.6222 17.1385 29.0489 17.6447 28.5426L21.4416 24.8351Z" />
              </g>
            </svg>
            <p style={{ color: burntPct.color }}>{burntPct.value}</p>
          </div>
        </Tooltip> */}
        <Tooltip
          text="DEX Paid Status"
          placement="left"
          toolTipClassName="!text-[10px]"
        >
          <div className="flex items-center gap-0.5">
            <svg
              width="17"
              height="17"
              viewBox="0 0 43 43"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g clipPath="url(#clip0_3369_48238)">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M24.3696 16.7638C25.4107 16.2551 26.7354 15.5062 28.0617 14.4801C28.3413 15.0492 28.3719 15.5459 28.2279 15.9469C28.1258 16.2295 27.9334 16.4753 27.6804 16.6709C27.4064 16.8822 27.0643 17.0361 26.686 17.1192C25.9684 17.2777 25.1305 17.1852 24.3696 16.7638ZM24.5501 21.9764L25.9282 22.7565C23.1143 24.3021 22.3494 27.172 21.4407 29.9673C20.5321 27.172 19.767 24.3021 16.9532 22.7565L18.3313 21.9764C18.4647 21.927 18.5786 21.8376 18.6569 21.7208C18.7351 21.6041 18.7737 21.4661 18.767 21.3266C18.6407 18.7087 19.362 17.551 20.3349 16.8242C20.6839 16.5638 21.0648 16.433 21.4407 16.433C21.8165 16.433 22.1974 16.5638 22.5465 16.8242C23.5194 17.551 24.2407 18.7087 24.1144 21.3266C24.1078 21.4661 24.1463 21.6041 24.2246 21.7208C24.3028 21.8376 24.4168 21.927 24.5501 21.9764ZM21.4407 4.88281C23.0337 4.92473 24.6306 5.22779 26.0166 5.81736C26.9763 6.22616 27.8719 6.76614 28.6828 7.41185C29.049 7.70336 29.3505 7.98497 29.6827 8.30916C30.5786 8.33951 31.8878 7.36416 32.4957 6.45151C31.4496 9.81238 26.676 13.7813 23.3713 15.2999C23.3699 15.2994 23.369 15.2986 23.368 15.2979C22.7749 14.8541 22.1078 14.6322 21.4407 14.6322C20.7735 14.6322 20.1065 14.8541 19.5134 15.2979C19.5124 15.2985 19.5115 15.2995 19.5102 15.2999C16.2053 13.7813 11.4318 9.81238 10.3857 6.45151C10.9935 7.36416 12.3027 8.33951 13.1986 8.30916C13.5309 7.98508 13.8324 7.70336 14.1985 7.41185C15.0094 6.76614 15.905 6.22616 16.8647 5.81736C18.2508 5.22779 19.8478 4.92473 21.4407 4.88281ZM18.5117 16.7638C17.4707 16.2551 16.1459 15.5062 14.8198 14.4801C14.5401 15.0492 14.5095 15.5459 14.6534 15.9469C14.7557 16.2295 14.9481 16.4753 15.2009 16.6709C15.475 16.8822 15.8172 17.0361 16.1954 17.1192C16.913 17.2777 17.7508 17.1852 18.5117 16.7638Z"
                  fill={dexPaidStatus.color}
                />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M29.5151 13.2209C30.2453 12.4988 30.8886 11.6995 31.4059 10.9863L31.6687 11.4709C32.5145 13.1294 32.954 14.7811 32.954 16.64L32.9522 19.5897L32.9681 21.1188C33.0293 24.8728 33.8582 28.6709 35.7357 32.1468L31.8074 29.0425L29.0279 33.4628L26.1078 30.7688L21.4416 38.1898L16.7753 30.769L13.8554 33.4629L11.0758 29.0426L7.14746 32.1469C9.02498 28.6711 9.85381 24.8729 9.91519 21.119L9.93107 19.5898L9.92926 16.6401C9.92926 14.7811 10.3686 13.1294 11.2147 11.4711L11.4773 10.9864C11.9946 11.6996 12.6379 12.4988 13.3681 13.221L13.1401 13.6851C12.6971 14.5867 12.5504 15.5947 12.8955 16.5534C13.118 17.1709 13.524 17.7004 14.0474 18.1046C14.5557 18.4972 15.1572 18.7618 15.7869 18.9008C16.1971 18.9913 16.615 19.0285 17.0303 19.0158C16.9334 19.554 16.8911 20.1122 16.8883 20.681L13.1828 22.7785L16.0423 24.3493C16.2708 24.4749 16.4884 24.6187 16.6928 24.7794C19.0503 26.8538 20.4676 32.9904 21.4417 35.9878C22.4158 32.9904 23.8331 26.8538 26.1907 24.7794C26.3951 24.6187 26.6127 24.4748 26.8412 24.3493L29.7007 22.7785L25.995 20.681C25.9923 20.1122 25.95 19.554 25.8531 19.0158C26.2683 19.0285 26.6863 18.9913 27.0965 18.9008C27.7262 18.7618 28.3278 18.4972 28.8359 18.1046C29.3593 17.7004 29.7654 17.1709 29.9878 16.5534C30.333 15.5947 30.1862 14.5868 29.7433 13.6851L29.5153 13.221L29.5151 13.2209Z"
                  fill={dexPaidStatus.color}
                />
              </g>
              <defs>
                <clipPath id="clip0_3369_48238">
                  <rect
                    width="28.5882"
                    height="33.3529"
                    fill="white"
                    transform="translate(7.14746 4.88281)"
                  />
                </clipPath>
              </defs>
            </svg>
            <p style={{ color: dexPaidStatus.color }}>{dexPaidStatus.value}</p>
          </div>
        </Tooltip>
        <Tooltip
          text="Dev Holds %"
          placement="right"
          toolTipClassName="!text-[10px]"
        >
          <div className="flex items-center gap-0.5">
            <svg
              width="16"
              height="16"
              viewBox="0 0 43 43"
              fill={devHoldsPct.color}
              xmlns="http://www.w3.org/2000/svg"
            >
              <mask
                id="mask0_3369_48233"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="43"
                height="43"
              >
                <rect
                  y="0.117188"
                  width="42.8824"
                  height="42.8824"
                  fill="#D9D9D9"
                />
              </mask>
              <g mask="url(#mask0_3369_48233)">
                <path d="M16.0808 25.1326H19.6543V16.1988H16.0808V25.1326ZM8.93371 28.7061V22.4524C7.56386 21.7675 6.47691 20.7773 5.67286 19.4819C4.86882 18.1865 4.4668 16.7795 4.4668 15.2607C4.4668 13.0273 5.23362 11.1363 6.76726 9.58773C8.3009 8.0392 10.1844 7.26494 12.4179 7.26494C12.7753 7.26494 13.1401 7.29471 13.5123 7.35427C13.8845 7.41383 14.2493 7.48828 14.6067 7.57762C15.3512 6.35666 16.319 5.40372 17.5102 4.7188C18.7014 4.03387 20.0116 3.69141 21.4411 3.69141C22.8705 3.69141 24.1808 4.03387 25.3719 4.7188C26.5631 5.40372 27.5309 6.35666 28.2754 7.57762C28.6328 7.48828 28.9901 7.41383 29.3475 7.35427C29.7048 7.29471 30.0771 7.26494 30.4642 7.26494C32.6977 7.26494 34.5812 8.0392 36.1149 9.58773C37.6485 11.1363 38.4153 13.0273 38.4153 15.2607C38.4153 16.7795 38.0133 18.1865 37.2093 19.4819C36.4052 20.7773 35.3183 21.7675 33.9484 22.4524V28.7061H8.93371ZM23.2278 25.1326H26.8014V16.1988H23.2278V25.1326ZM8.93371 39.4267V32.2796H33.9484V39.4267H8.93371Z" />
              </g>
            </svg>
            <p style={{ color: devHoldsPct.color }}>{devHoldsPct.value}</p>
          </div>
        </Tooltip>
        <Tooltip
          text="Contract Status"
          placement="right"
          toolTipClassName="!text-[10px]"
        >
          <div className="flex items-center gap-0.5">
            <svg
              width="15"
              height="15"
              viewBox="0 0 43 44"
              fill={contractStatus.color}
              xmlns="http://www.w3.org/2000/svg"
            >
              <mask
                id="mask0_3369_48228"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="43"
                height="44"
              >
                <rect
                  y="0.558594"
                  width="42.8824"
                  height="42.8824"
                  fill="#D9D9D9"
                />
              </mask>
              <g mask="url(#mask0_3369_48228)">
                <path d="M15.3665 40.7603L11.9717 35.0427L5.53932 33.6133L6.16468 27.0023L1.78711 21.9993L6.16468 16.9964L5.53932 10.3853L11.9717 8.95593L15.3665 3.23828L21.4415 5.82909L27.5165 3.23828L30.9114 8.95593L37.3437 10.3853L36.7184 16.9964L41.0959 21.9993L36.7184 27.0023L37.3437 33.6133L30.9114 35.0427L27.5165 40.7603L21.4415 38.1695L15.3665 40.7603ZM19.5654 28.3423L29.6606 18.2471L27.1592 15.6563L19.5654 23.25L15.7239 19.4978L13.2224 21.9993L19.5654 28.3423Z" />
              </g>
            </svg>
            <p style={{ color: contractStatus.color }}>
              {contractStatus.value}
            </p>
          </div>
        </Tooltip>
      </div>
    </div>
  );
};

export default AuditCell;
