import { create } from 'zustand';
import { goldSkyNftClient } from '@/lib/apolloClient';
import {
  GET_ALL_USER_NFTS,
  GET_USER_CLAIMED_BADGES_QUERY,
} from '@/app/graphql/queries';
import { toast } from 'sonner';
import { print } from 'graphql';
import { GET_TOKEN_IDENTIFIER_QUERY } from '@/app/graphql/queries';

export interface Badge {
  name: string;
  address: string;
  multiplier: number;
  status: 'claimable' | 'claimed' | 'not_owned' | 'not_claimable';
  tokenId: string | null;
  imageUrl?: string;
  symbol?: string;
  users?: string[];
}

interface ClaimedBadgeGql {
  badge_address: string;
}

interface OwnedNft {
  token: {
    id: string;
    address: string;
    name: string;
    symbol: string;
  };
}

interface BadgeState {
  reconciledBadges: Badge[];
  totalMultiplier: number;
  isLoading: boolean;
  isClaiming: string | null;
  fetchAndReconcileBadges: (userAddress: string) => Promise<void>;
  claimBadge: (
    badgeToClaim: Badge,
    userAddress: string,
    getAccessToken: () => Promise<string | null>,
  ) => Promise<boolean>;
}

const isAddr = (v: string) => /^0x[a-fA-F0-9]{40}$/.test(v);

const usersToArray = (users: any): string[] => {
  if (!users) return [];
  if (Array.isArray(users)) return users.map((a) => String(a).toLowerCase());

  const entries = Object.entries(users);
  if (entries.length === 0) return [];

  const keys = entries.map(([k]) => k);
  const vals = entries.map(([, v]) => String(v));

  const isIndexObject = keys.every((k) => /^\d+$/.test(k));
  if (isIndexObject) return vals.map((v) => v.toLowerCase());

  const keysAreAddresses = keys.every((k) => isAddr(k));
  const valsAreAddresses = vals.every((v) => isAddr(v));

  if (keysAreAddresses) return keys.map((k) => k.toLowerCase());
  if (valsAreAddresses) return vals.map((v) => v.toLowerCase());

  return vals.map((v) => v.toLowerCase());
};

const getWhitelistTokenId = (users: any, userAddr: string): string | null => {
  if (!users) return null;

  if (Array.isArray(users)) return null;

  const entries = Object.entries(users);
  if (entries.length === 0) return null;

  const lower = userAddr.toLowerCase();
  for (const [tokenId, addr] of entries) {
    if (String(addr).toLowerCase() === lower) return String(tokenId);
  }

  return null;
};

export const useBadgeConfigStore = create<BadgeState>((set, get) => ({
  reconciledBadges: [],
  totalMultiplier: 1,
  isLoading: true,
  isClaiming: null,

  fetchAndReconcileBadges: async (userAddress) => {
    set({ isLoading: true });
    try {
      const lowerCaseUserAddress = userAddress.toLowerCase();

      const [supportedBadgesRes, ownedNftsRes, claimedBadgesGqlRes] =
        await Promise.all([
          fetch('/api/acc8/user/multiplier/config'),
          goldSkyNftClient.query({
            query: GET_ALL_USER_NFTS,
            variables: { address: lowerCaseUserAddress },
            fetchPolicy: 'network-only',
          }),
          fetch('/graphql/api', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-hasura-admin-secret':
                process.env.NEXT_PUBLIC_HASURA_ADMIN_SECRET || '',
            },
            body: JSON.stringify({
              query: print(GET_USER_CLAIMED_BADGES_QUERY),
              variables: { userAddress: lowerCaseUserAddress },
            }),
          }),
        ]);

      const supportedBadges: Omit<Badge, 'status' | 'tokenId'>[] =
        await supportedBadgesRes.json();
      const ownedNfts: OwnedNft[] = ownedNftsRes.data.erc721Accounts || [];
      const claimedBadgesJson = await claimedBadgesGqlRes.json();

      if (claimedBadgesJson.errors) {
        throw new Error("Could not fetch user's claimed badges.");
      }

      const claimedBadges: ClaimedBadgeGql[] =
        claimedBadgesJson?.data?.user_badges ?? [];

      const ownedNftMap = new Map<string, OwnedNft>(
        ownedNfts.map((nft) => [nft.token.address.toLowerCase(), nft]),
      );
      const claimedBadgeSet = new Set(
        claimedBadges.map((badge) => badge.badge_address.toLowerCase()),
      );

      const badgesWithStatus = supportedBadges.map((badgeConfig) => {
        const badgeAddressLower = badgeConfig.address.toLowerCase();
        const ownedNft = ownedNftMap.get(badgeAddressLower);
        const isClaimed = claimedBadgeSet.has(badgeAddressLower);

        const whiteListedAddresses = usersToArray(badgeConfig.users);
        const hasWhitelist = whiteListedAddresses.length > 0;
        const isWhitelisted = hasWhitelist
          ? whiteListedAddresses.includes(lowerCaseUserAddress)
          : true;

        if (
          badgeConfig.name === 'Savethewhal3s' &&
          isWhitelisted &&
          !isClaimed
        ) {
          const userTokenId = getWhitelistTokenId(
            badgeConfig.users,
            lowerCaseUserAddress,
          );

          const nft = {
            name: badgeConfig.name,
            address: badgeConfig.address,
            multiplier: badgeConfig.multiplier,
            symbol: badgeConfig.symbol ?? ownedNft?.token.symbol,
            status: 'claimable',
            tokenId: userTokenId,
          };
          return nft;
        }

        let status: Badge['status'] = 'not_owned';

        if (isClaimed) {
          status = 'claimed';
        } else if (ownedNft) {
          status = hasWhitelist
            ? isWhitelisted
              ? 'claimable'
              : 'not_claimable'
            : 'claimable';
        }

        let symbol = badgeConfig.symbol ?? ownedNft?.token.symbol;
        return { ...badgeConfig, status, tokenId: null, symbol };
      });

      const claimableBadges = badgesWithStatus.filter(
        (b) => b.status === 'claimable' && !b.tokenId,
      );
      const identifierPromises = claimableBadges.map((badge) =>
        goldSkyNftClient.query({
          query: GET_TOKEN_IDENTIFIER_QUERY,
          variables: {
            owner: lowerCaseUserAddress,
            registry: badge.address.toLowerCase(),
          },
        }),
      );
      const identifierResults = await Promise.all(identifierPromises);

      const identifierMap = new Map<string, string>();
      identifierResults.forEach((result, index) => {
        const identifier = result.data?.tokens?.[0]?.identifier;
        if (identifier) {
          const badgeAddress = claimableBadges[index].address.toLowerCase();
          identifierMap.set(badgeAddress, identifier);
        }
      });

      let calculatedMultiplier = 1.0;
      const finalBadges = badgesWithStatus.map((badge) => {
        if (badge.status === 'claimed') {
          calculatedMultiplier += badge.multiplier - 1;
        }

        if (badge.status === 'claimable' && !badge.tokenId) {
          (badge as Badge).tokenId =
            identifierMap.get(badge.address.toLowerCase()) || null;
        }
        return badge as Badge;
      });

      set({
        reconciledBadges: finalBadges,
        totalMultiplier: parseFloat(calculatedMultiplier.toFixed(2)),
        isLoading: false,
      });
    } catch (error) {
      console.error('Error fetching or reconciling badges:', error);
      toast.error('Could not load your badge information.');
      set({ reconciledBadges: [], totalMultiplier: 1, isLoading: false });
    }
  },

  claimBadge: async (badgeToClaim, userAddress, getAccessToken) => {
    if (badgeToClaim.status !== 'claimable') {
      toast.error('This badge is not claimable.');
      return false;
    }
    set({ isClaiming: badgeToClaim.address });
    try {
      const privyToken = await getAccessToken();
      if (!privyToken) {
        toast.error('Authentication session not found. Please log in.');
        throw new Error('Privy authentication failed.');
      }
      if (!badgeToClaim.tokenId) {
        toast.error('Cannot claim badge: Missing NFT token ID.');
        throw new Error('Token ID not found for this badge.');
      }

      const response = await fetch('/api/acc8/user/claim-badge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          privy_token: privyToken,
          wallet_address: userAddress.toLowerCase(),
          badge_id: badgeToClaim.tokenId,
          badge_address: badgeToClaim.address,
        }),
      });

      if (!response.ok) {
        const errorResult = await response.json();
        const errorCode = errorResult.error?.code;
        const errorMessage = errorResult.error?.message;
        switch (response.status) {
          case 401:
            toast.error('Authentication failed. Please try logging in again.');
            break;
          case 409:
            if (errorCode === 'badge_already_claimed') {
              toast.error('Badge has already been claimed.');
              await get().fetchAndReconcileBadges(userAddress);
            } else {
              toast.error(errorMessage || 'A conflict occurred.');
            }
            break;
          case 403:
            if (errorCode === 'badge_not_owned') {
              toast.error(
                'You do not own the required NFT to claim this badge.',
              );
              await get().fetchAndReconcileBadges(userAddress);
            } else if (
              errorCode === 'wallet_not_linked' ||
              errorCode === 'wallet_not_owned'
            ) {
              toast.error(
                'Action forbidden. Please link your wallet or Telegram first.',
              );
            } else {
              toast.error(
                errorMessage ||
                  'You do not have permission to perform this action.',
              );
            }
            break;
          case 500:
            toast.error(
              'An unexpected server error occurred. Please try again later.',
            );
            break;
          default:
            toast.error(
              errorMessage ||
                `Error ${response.status}: Failed to claim badge.`,
            );
            break;
        }
        throw new Error(
          errorMessage || `HTTP error! Status: ${response.status}`,
        );
      }
      const result = await response.json();
      console.log('Claim successful:', result);
      toast.success(`${badgeToClaim.name} badge claimed successfully!`);
      await get().fetchAndReconcileBadges(userAddress);
      return true;
    } catch (error) {
      console.error('Claiming badge failed:', error);
      return false;
    } finally {
      set({ isClaiming: null });
    }
  },
}));
