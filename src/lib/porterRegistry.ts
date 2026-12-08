import type { LaunchToken } from '../data/tokens';

interface RegistryLaunch {
  metadataId: string;
  mint: string;
  creator: string;
  signature: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  createdAt: string;
  links: {
    web: string | null;
    x: string | null;
    tg: string | null;
    discord: string | null;
  };
}

export interface MetadataDraft {
  creator: string;
  name: string;
  symbol: string;
  description: string;
  imageDataUrl: string;
  website?: string;
  x?: string;
  telegram?: string;
  discord?: string;
}

async function readJson<T>(response: Response): Promise<T> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The Porter API returned an unreadable response.');
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : 'The Porter API request failed.';
    throw new Error(message);
  }

  return payload as T;
}

export async function createMetadataDraft(
  draft: MetadataDraft,
): Promise<{ metadataId: string; metadataUri: string }> {
  const response = await fetch('/api/metadata', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });
  return readJson(response);
}

export async function deleteMetadataDraft(metadataId: string): Promise<void> {
  const response = await fetch(`/api/metadata/${encodeURIComponent(metadataId)}`, {
    method: 'DELETE',
  });
  if (!response.ok && response.status !== 404) {
    throw new Error('The unused metadata draft could not be removed.');
  }
}

export async function registerLaunch(input: {
  metadataId: string;
  mint: string;
  creator: string;
  signature: string;
}): Promise<void> {
  const response = await fetch('/api/launches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await readJson(response);
}

export async function fetchRegistryTokens(): Promise<LaunchToken[]> {
  const response = await fetch('/api/launches');
  const launches = await readJson<RegistryLaunch[]>(response);

  return launches.map((launch): LaunchToken => {
    const symbol = launch.symbol.replace(/^\$/, '').toUpperCase();
    const launchedAt = new Date(launch.createdAt).getTime();
    const ageMinutes = Number.isFinite(launchedAt)
      ? Math.max(0, Math.floor((Date.now() - launchedAt) / 60_000))
      : 0;
    const age =
      ageMinutes < 1
        ? 'just now'
        : ageMinutes < 60
          ? `${ageMinutes}m ago`
          : `${Math.floor(ageMinutes / 60)}h ago`;

    return {
      id: launch.mint,
      mint: `${launch.mint.slice(0, 6)}...${launch.mint.slice(-4)}`,
      fullMint: launch.mint,
      txSignature: launch.signature,
      creatorAddress: launch.creator,
      cluster: 'mainnet-beta',
      name: launch.name,
      ticker: `$${symbol}`,
      initials: symbol.slice(0, 4) || 'TOKEN',
      accentBg: '#111214',
      accentFg: '#F5B700',
      imageUrl: launch.imageUrl,
      description: launch.description,
      age,
      scheme: 'Porter',
      status: 'unknown',
      links: {
        web: launch.links.web || undefined,
        x: launch.links.x || undefined,
        tg: launch.links.tg || undefined,
        discord: launch.links.discord || undefined,
      },
    };
  });
}
