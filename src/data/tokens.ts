import type { LaunchAttestation } from '../lib/pqAttestation';

export interface LaunchToken {
  id: string;
  mint: string;
  fullMint?: string;
  txSignature?: string;
  pqAttestation?: LaunchAttestation;
  creatorAddress?: string;
  cluster?: 'mainnet-beta';
  name: string;
  ticker: string;
  initials: string;
  accentBg: string;
  accentFg: string;
  imageDataUrl?: string;
  imageUrl?: string;
  description: string;
  age: string;
  scheme: 'Porter' | 'Solana token';
  mcapUsd?: string;
  holders?: number;
  status: 'bonding' | 'graduated' | 'unknown';
  links: { web?: string; x?: string; tg?: string; discord?: string };
}

const STORAGE_KEY = 'porter_launched_tokens_v1';

export function getAllTokens(): LaunchToken[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const stored = JSON.parse(raw) as (
      Omit<LaunchToken, 'cluster' | 'scheme' | 'status'> & {
        cluster?: string;
        scheme?: string;
        status?: string;
      }
    )[];
    return stored
      .filter((token) => token.cluster === 'mainnet-beta')
      .map((token): LaunchToken => {
        const isPorterToken = token.scheme === 'Porter' || token.scheme === 'Pump.fun';
        return {
          ...token,
          cluster:
            token.cluster === 'mainnet-beta' ? token.cluster : undefined,
          scheme: isPorterToken ? 'Porter' : 'Solana token',
          status:
            isPorterToken && (token.status === 'bonding' || token.status === 'graduated')
              ? token.status
              : 'unknown',
          mcapUsd: undefined,
          holders: undefined,
        };
      });
  } catch {
    return [];
  }
}

export function saveLaunchedToken(token: LaunchToken) {
  try {
    const existing = getAllTokens();
    const next = [token, ...existing.filter((t) => t.id !== token.id)].slice(0, 30);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}
