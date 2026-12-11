import { Connection, PublicKey } from '@solana/web3.js';
import {
  TOKEN_2022_PROGRAM_ID,
  getMint,
  getTokenMetadata,
} from '@solana/spl-token';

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
    recentTxs: sigs.map((s) => ({
      signature: s.signature,
      slot: s.slot,
      blockTime: s.blockTime,
      err: Boolean(s.err),
    })),
  };
}
