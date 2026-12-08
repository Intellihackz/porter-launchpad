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
  const response = await fetch('/api/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await responseError(response, 'Could not save the token to the shared registry');
}

export async function fetchRegistryTokens(): Promise<LaunchToken[]> {
  const response = await fetch('/api/tokens');
  if (!response.ok) throw await responseError(response, 'Could not load the shared token registry');
  const body = await response.json() as { tokens?: LaunchToken[] };
  if (!Array.isArray(body.tokens)) throw new Error('The token registry returned an invalid response.');
  return body.tokens;
}
