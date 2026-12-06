export interface LaunchToken {
  id: string;
  mint: string;
  name: string;
  ticker: string;
  initials: string;
  accentBg: string;
  accentFg: string;
  description: string;
  age: string;
  scheme: 'ML-DSA-65' | 'SLH-DSA-128f';
  raisedSol: number;
  targetSol: number;
  mcapUsd: string;
  holders: number;
  status: 'bonding' | 'graduated';
  links: { web?: string; x?: string; tg?: string };
}

export const SAMPLE_LAUNCHES: LaunchToken[] = [
  {
    id: 'lattice',
    mint: 'PQ7a9k...4xKp',
    name: 'Lattice',
    ticker: '$LAT',
    initials: 'LAT',
    accentBg: '#111214',
    accentFg: '#F5B700',
    description: 'Post-quantum liquidity primitive secured by ML-DSA-65 lattice signatures on Solana.',
    age: '4m ago',
    scheme: 'ML-DSA-65',
    raisedSol: 68.4,
    targetSol: 85,
    mcapUsd: '$42.8K',
    holders: 184,
    status: 'bonding',
    links: { web: 'https://lattice.example', x: 'https://x.com', tg: 'https://t.me' },
  },
  {
    id: 'kybernet',
    mint: 'PQ3m2v...9qRt',
    name: 'KyberNet',
    ticker: '$KYB',
    initials: 'KYB',
    accentBg: '#0047FF',
    accentFg: '#F5F4F0',
    description: 'Quantum-resistant RPC relay and key-encapsulation layer for Solana validators.',
    age: '18m ago',
    scheme: 'ML-DSA-65',
    raisedSol: 85,
    targetSol: 85,
    mcapUsd: '$118.4K',
    holders: 412,
    status: 'graduated',
    links: { web: 'https://kybernet.example', x: 'https://x.com' },
  },
  {
    id: 'shorguard',
    mint: 'PQ9c4w...2nVb',
    name: 'ShorGuard',
    ticker: '$SHOR',
    initials: 'SHOR',
    accentBg: '#065F46',
    accentFg: '#F5F4F0',
    description: 'Stateless hash-based multisig vault protecting treasury keys against Shor attacks.',
    age: '37m ago',
    scheme: 'SLH-DSA-128f',
    raisedSol: 31.2,
    targetSol: 85,
    mcapUsd: '$19.6K',
    holders: 93,
    status: 'bonding',
    links: { x: 'https://x.com', tg: 'https://t.me' },
  },
  {
    id: 'dilithium',
    mint: 'PQ5x8p...7mWz',
    name: 'Dilithium',
    ticker: '$DIL',
    initials: 'DIL',
    accentBg: '#D97706',
    accentFg: '#111214',
    description: 'Zero-premine community token with 12-slot anti-snipe protection and auto-burned LP.',
    age: '1h ago',
    scheme: 'ML-DSA-65',
    raisedSol: 79.1,
    targetSol: 85,
    mcapUsd: '$54.2K',
    holders: 267,
    status: 'bonding',
    links: { web: 'https://dilithium.example', tg: 'https://t.me' },
  },
];
