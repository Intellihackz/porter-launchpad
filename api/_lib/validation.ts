export function isSolanaAddress(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)
  );
}

export interface ParsedImage {
  mimeType: string;
  bytes: Buffer;
}

export function parseImageDataUrl(value: unknown): ParsedImage | null {
  if (typeof value !== 'string' || value.length > 2_800_000) return null;

  const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;

  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0 || bytes.length > 2 * 1024 * 1024) return null;

  return { mimeType: match[1], bytes };
}

export function isSafeOptionalUrl(value: unknown): value is string | null {
  if (value == null || value === '') return true;
  if (typeof value !== 'string' || value.length > 2_048) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
