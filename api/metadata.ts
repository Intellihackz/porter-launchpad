import { randomUUID } from 'node:crypto';
import { getDbPool, apiError, logApiError } from './_lib/db';
import { isSolanaAddress, parseImageDataUrl, isSafeOptionalUrl } from './_lib/validation';

interface MetadataDraftBody {
  creator?: unknown;
  name?: unknown;
  symbol?: unknown;
  description?: unknown;
  imageDataUrl?: unknown;
  website?: unknown;
  x?: unknown;
  telegram?: unknown;
  discord?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  let body: MetadataDraftBody;
  try {
    body = await request.json() as MetadataDraftBody;
  } catch {
    return apiError('Invalid JSON body.', 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const symbol = typeof body.symbol === 'string' ? body.symbol.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const image = parseImageDataUrl(body.imageDataUrl);
  const links = [body.website, body.x, body.telegram, body.discord];

  if (!isSolanaAddress(body.creator)) {
    return apiError('A valid creator wallet address is required.', 400);
  }
  if (!name || name.length > 32 || !symbol || symbol.length > 10) {
    return apiError('Name (1–32 characters) and ticker (1–10 characters) are required.', 400);
  }
  if (description.length > 1_000) {
    return apiError('Description must be 1,000 characters or fewer.', 400);
  }
  if (!image) {
    return apiError('Upload a PNG, JPEG, WebP, or GIF image under 2 MB.', 400);
  }
  if (!links.every(isSafeOptionalUrl)) {
    return apiError('Links must be valid HTTP or HTTPS URLs.', 400);
  }

  const metadataId = randomUUID();
  const website = typeof body.website === 'string' && body.website ? body.website : null;
  const x = typeof body.x === 'string' && body.x ? body.x : null;
  const telegram = typeof body.telegram === 'string' && body.telegram ? body.telegram : null;
  const discord = typeof body.discord === 'string' && body.discord ? body.discord : null;

  try {
    const pool = getDbPool();
    await pool.query(
      `DELETE FROM porter_launches
       WHERE mint_address IS NULL AND created_at < NOW() - INTERVAL '1 day'`,
    );
    await pool.query(
      `INSERT INTO porter_launches (
        metadata_id, creator_address, name, symbol, description,
        image_data_url, website_url, x_url, telegram_url, discord_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        metadataId,
        body.creator,
        name,
        symbol.replace(/^\$/, '').toUpperCase(),
        description,
        body.imageDataUrl,
        website,
        x,
        telegram,
        discord,
      ],
    );
  } catch (error) {
    return logApiError('create metadata draft', error);
  }

  const origin = process.env.PUBLIC_APP_URL || new URL(request.url).origin;
  return Response.json(
    {
      metadataId,
      metadataUri: `${origin.replace(/\/$/, '')}/api/metadata/${metadataId}`,
    },
    { status: 201 },
  );
}
