export interface LaunchToken {
  id: string;
  mint: string;
  fullMint?: string;
  poolId?: string;
  txSignature?: string;
  cluster?: 'devnet' | 'mainnet-beta' | 'elysium';
  name: string;
  ticker: string;
  initials: string;
  accentBg: string;
  accentFg: string;
  imageDataUrl?: string;
  description: string;
  age: string;
  scheme: 'ML-DSA-65' | 'SLH-DSA-128f' | 'Hybrid-Ed25519-MLDSA';
  raisedSol: number;
  targetSol: number;
  mcapUsd: string;
  holders: number;
  status: 'bonding' | 'graduated';
  links: { web?: string; x?: string; tg?: string };
}

const STORAGE_KEY = 'porter_launched_tokens_v1';

export function getAllTokens(): LaunchToken[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LaunchToken[];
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
