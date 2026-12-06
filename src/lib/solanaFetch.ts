import { Connection, PublicKey } from '@solana/web3.js';
import {
  TOKEN_2022_PROGRAM_ID,
  getMint,
  getTokenMetadata,
} from '@solana/spl-token';
import type { LaunchToken } from '../data/tokens';
import type { SolanaCluster } from '../main';

export interface OnChainTx {
  signature: string;
  slot: number;
  blockTime: number | null | undefined;
  err: boolean;
}

export interface OnChainTokenDetails {
  mintAddress: string;
  name: string;
  symbol: string;
  uri: string;
  supplyFormatted: string;
  decimals: number;
  mintAuthority: string | null;
  pqScheme: string;
  protocol: string | null;
  graduationSol: number;
  recentTxs: OnChainTx[];
}

export function isValidSolanaAddress(value: string): boolean {
  try {
    new PublicKey(value);
    return value.length >= 32 && value.length <= 44;
  } catch {
    return false;
  }
}

export async function fetchTokenDetails(
  connection: Connection,
  mintAddress: string,
): Promise<OnChainTokenDetails> {
  const mintPubkey = new PublicKey(mintAddress);

  const [mintInfo, metadata, sigs] = await Promise.all([
    getMint(connection, mintPubkey, 'confirmed', TOKEN_2022_PROGRAM_ID),
    getTokenMetadata(connection, mintPubkey, 'confirmed', TOKEN_2022_PROGRAM_ID).catch(() => null),
    connection.getSignaturesForAddress(mintPubkey, { limit: 8 }).catch(() => []),
  ]);

  const extra = new Map<string, string>(metadata?.additionalMetadata ?? []);
  const divisor = BigInt(10 ** mintInfo.decimals);
  const wholeSupply = mintInfo.supply / divisor;

  return {
    mintAddress,
    name: metadata?.name || 'Unknown Token',
    symbol: metadata?.symbol ? `$${metadata.symbol.replace(/^\$/, '')}` : '$TKN',
    uri: metadata?.uri || '',
    supplyFormatted: wholeSupply.toLocaleString(),
    decimals: mintInfo.decimals,
    mintAuthority: mintInfo.mintAuthority ? mintInfo.mintAuthority.toBase58() : null,
    pqScheme: extra.get('pq_scheme') || 'ML-DSA-65',
    protocol: extra.get('protocol') ?? null,
    graduationSol: Number(extra.get('graduation_sol')) || 85,
    recentTxs: sigs.map((s) => ({
      signature: s.signature,
      slot: s.slot,
      blockTime: s.blockTime,
      err: Boolean(s.err),
    })),
  };
}

export async function fetchWalletPorterLaunches(
  connection: Connection,
  owner: PublicKey,
  cluster: SolanaCluster,
): Promise<LaunchToken[]> {
  const parsedAccounts = await connection.getParsedTokenAccountsByOwner(owner, {
    programId: TOKEN_2022_PROGRAM_ID,
  });

  const mintAddresses = Array.from(
    new Set(
      parsedAccounts.value
        .map((acc) => {
          const parsed = acc.account.data.parsed as { info?: { mint?: string } } | undefined;
          return parsed?.info?.mint;
        })
        .filter((m): m is string => Boolean(m)),
    ),
  ).slice(0, 15);

  const results = await Promise.all(
    mintAddresses.map(async (mintAddr): Promise<LaunchToken | null> => {
      try {
        const mintPubkey = new PublicKey(mintAddr);
        const metadata = await getTokenMetadata(
          connection,
          mintPubkey,
          'confirmed',
          TOKEN_2022_PROGRAM_ID,
        );
        if (!metadata) return null;

        const extra = new Map<string, string>(metadata.additionalMetadata ?? []);
        const protocol = extra.get('protocol');
        // Prioritize Porter launches; still include any Token-2022 with metadata
        const isPorter = protocol === 'porter/pq-v1';
        if (!isPorter && !metadata.name) return null;

        const rawScheme = extra.get('pq_scheme');
        const scheme: LaunchToken['scheme'] =
          rawScheme === 'SLH-DSA-128f' || rawScheme === 'Hybrid-Ed25519-MLDSA'
            ? rawScheme
            : 'ML-DSA-65';

        const sym = metadata.symbol.replace(/^\$/, '').toUpperCase() || 'TKN';
        return {
          id: mintAddr,
          mint: `${mintAddr.slice(0, 6)}...${mintAddr.slice(-4)}`,
          fullMint: mintAddr,
          cluster,
          name: metadata.name || 'Untitled',
          ticker: `$${sym}`,
          initials: sym.slice(0, 4),
          accentBg: '#111214',
          accentFg: '#F5B700',
          description: isPorter
            ? `On-chain Porter launch (${cluster}) secured with ${scheme}.`
            : `On-chain SPL Token-2022 (${cluster}).`,
          age: 'on-chain',
          scheme,
          raisedSol: 0,
          targetSol: Number(extra.get('graduation_sol')) || 85,
          mcapUsd: 'On-Chain',
          holders: 1,
          status: 'bonding',
          links: metadata.uri && metadata.uri.startsWith('http') ? { web: metadata.uri } : {},
        };
      } catch {
        return null;
      }
    }),
  );

  return results.filter((t): t is LaunchToken => t !== null);
}
