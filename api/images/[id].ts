import { getDbPool, apiError, logApiError } from '../_lib/db';
import { parseImageDataUrl } from '../_lib/validation';

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).pathname.split('/').pop() ?? '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return apiError('Image not found.', 404);
  }

  try {
    const result = await getDbPool().query<{ image_data_url: string }>(
      'SELECT image_data_url FROM porter_launches WHERE metadata_id = $1',
      [id],
    );
    const image = parseImageDataUrl(result.rows[0]?.image_data_url);
    if (!image) return apiError('Image not found.', 404);

    return new Response(new Uint8Array(image.bytes), {
      headers: {
        'Content-Type': image.mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    return logApiError('read token image', error);
  }
}
