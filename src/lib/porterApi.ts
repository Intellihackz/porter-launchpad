import { createClient, defaultDeriveNeonUrls } from '@neon/neon-js';
import type { LaunchToken } from '../data/tokens';

export interface TokenMetadataInput {
  name: string;
  symbol: string;
  description: string;
  image?: File;
  website?: string;
  twitter?: string;
  telegram?: string;
  discord?: string;
}

export interface RegistryTokenInput extends Omit<TokenMetadataInput, 'image'> {
  mintAddress: string;
  txSignature: string;
  creatorAddress: string;
  metadataUri: string;
  imageUrl?: string;
}

interface RegistryRow {
  mint_address: string;
  tx_signature: string;
  creator_address: string;
  name: string;
  symbol: string;
  description: string;
  metadata_uri: string;
  image_url: string | null;
  website: string | null;
  twitter: string | null;
  telegram: string | null;
  discord: string | null;
  created_at: string;
}

let registryClient: ReturnType<typeof createClient> | undefined;

function getRegistryClient() {
  const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
  if (!authUrl) {
    throw new Error('VITE_NEON_AUTH_URL is missing. Check the Neon integration variables in Vercel.');
  }
  let baseUrl: URL;
  try {
    baseUrl = new URL(authUrl);
  } catch {
    throw new Error('VITE_NEON_AUTH_URL is not a valid HTTPS URL.');
  }
  if (
    baseUrl.protocol !== 'https:' ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.search ||
    baseUrl.hash ||
    !baseUrl.hostname.includes('.neonauth.') ||
    !baseUrl.pathname.endsWith('/auth')
  ) {
    throw new Error('VITE_NEON_AUTH_URL must be the public Neon Auth HTTPS URL from the Vercel integration.');
  }
  baseUrl.hostname = baseUrl.hostname.replace('.neonauth.', '.');
  baseUrl.pathname = baseUrl.pathname.slice(0, -'/auth'.length) || '/';
  const dataApiUrl = defaultDeriveNeonUrls(baseUrl.toString()).dataApi;
  registryClient ??= createClient({
    auth: { url: authUrl, allowAnonymous: true },
    dataApi: { url: dataApiUrl },
  });
  return registryClient;
}

async function responseError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => ({})) as { error?: string };
  return new Error(body.error || `${fallback} (${response.status}).`);
}

export async function uploadTokenMetadata(
  input: TokenMetadataInput,
): Promise<{ uri: string; imageUrl?: string }> {
  const form = new FormData();
  form.set('name', input.name);
  form.set('symbol', input.symbol);
  form.set('description', input.description);
  form.set('website', input.website ?? '');
  form.set('twitter', input.twitter ?? '');
  form.set('telegram', input.telegram ?? '');
  form.set('discord', input.discord ?? '');
  if (input.image) form.set('image', input.image);

  const response = await fetch('/api/metadata', { method: 'POST', body: form });
  if (!response.ok) throw await responseError(response, 'Could not upload token metadata');
  return response.json() as Promise<{ uri: string; imageUrl?: string }>;
}

export async function registerToken(input: RegistryTokenInput): Promise<void> {
  const { error } = await getRegistryClient().from('porter_tokens').upsert({
    mint_address: input.mintAddress,
    tx_signature: input.txSignature,
    creator_address: input.creatorAddress,
    name: input.name,
    symbol: input.symbol,
    description: input.description,
    metadata_uri: input.metadataUri,
    image_url: input.imageUrl ?? null,
    website: input.website || null,
    twitter: input.twitter || null,
    telegram: input.telegram || null,
    discord: input.discord || null,
  }, { onConflict: 'mint_address', ignoreDuplicates: true });
  if (error) throw new Error(`Could not save the token to the shared registry: ${error.message}`);
}

export async function fetchRegistryTokens(): Promise<LaunchToken[]> {
  const { data, error } = await getRegistryClient()
    .from('porter_tokens')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(`Could not load the shared token registry: ${error.message}`);
  if (!Array.isArray(data)) throw new Error('The token registry returned an invalid response.');

  return (data as RegistryRow[]).map((row) => {
    const createdAt = new Date(row.created_at).getTime();
    const ageInMinutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60_000));
    const age = ageInMinutes < 1
      ? 'just now'
      : ageInMinutes < 60
        ? `${ageInMinutes}m`
        : ageInMinutes < 1440
          ? `${Math.floor(ageInMinutes / 60)}h`
          : `${Math.floor(ageInMinutes / 1440)}d`;

    return {
      id: row.mint_address,
      mint: `${row.mint_address.slice(0, 6)}...${row.mint_address.slice(-4)}`,
      fullMint: row.mint_address,
      txSignature: row.tx_signature,
      creatorAddress: row.creator_address,
      cluster: 'mainnet-beta',
      name: row.name,
      ticker: `$${row.symbol}`,
      initials: row.symbol.slice(0, 4),
      accentBg: '#111214',
      accentFg: '#F5B700',
      imageUrl: row.image_url ?? undefined,
      description: row.description || 'Launched with Porter on Solana.',
      age,
      scheme: 'Porter',
      status: 'unknown',
      links: {
        web: row.website ?? undefined,
        x: row.twitter ?? undefined,
        tg: row.telegram ?? undefined,
        discord: row.discord ?? undefined,
      },
    } satisfies LaunchToken;
  });
}
