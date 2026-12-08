import { getDbPool, apiError, logApiError } from '../_lib/db';

interface MetadataRow {
  metadata_id: string;
  name: string;
  symbol: string;
  description: string;
  website_url: string | null;
  x_url: string | null;
  telegram_url: string | null;
  discord_url: string | null;
  image_data_url: string;
}

function getId(request: Request): string | null {
  const id = new URL(request.url).pathname.split('/').pop() ?? '';
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export async function GET(request: Request): Promise<Response> {
  const id = getId(request);
  if (!id) return apiError('Metadata not found.', 404);

  let row: MetadataRow | undefined;
  try {
    const result = await getDbPool().query<MetadataRow>(
      `SELECT metadata_id, name, symbol, description, website_url,
              x_url, telegram_url, discord_url, image_data_url
       FROM porter_launches
       WHERE metadata_id = $1`,
      [id],
    );
    row = result.rows[0];
  } catch (error) {
    return logApiError('read token metadata', error);
  }

  if (!row) return apiError('Metadata not found.', 404);

  const origin = process.env.PUBLIC_APP_URL || new URL(request.url).origin;
  const imageUrl = `${origin.replace(/\/$/, '')}/api/images/${row.metadata_id}`;
  const metadata = {
    name: row.name,
    symbol: row.symbol,
    description: row.description,
    image: imageUrl,
    external_url: row.website_url || origin,
    website: row.website_url,
    twitter: row.x_url,
    telegram: row.telegram_url,
    discord: row.discord_url,
    properties: {
      category: 'image',
      files: [{ uri: imageUrl, type: row.image_data_url.slice(5, row.image_data_url.indexOf(';')) }],
    },
  };

  return Response.json(metadata, {
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
  });
}

export async function DELETE(request: Request): Promise<Response> {
  const id = getId(request);
  if (!id) return apiError('Metadata not found.', 404);

  try {
    await getDbPool().query(
      'DELETE FROM porter_launches WHERE metadata_id = $1 AND mint_address IS NULL',
      [id],
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    return logApiError('delete unused metadata draft', error);
  }
}
