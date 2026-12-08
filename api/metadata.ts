import {
  getString,
  jsonResponse,
  validHttpsUrl,
} from './_lib/http';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

interface PinataResponse {
  IpfsHash?: string;
  error?: string;
}

async function pinataJson(response: Response, description: string): Promise<PinataResponse> {
  const body = await response.json().catch(() => ({})) as PinataResponse;
  if (!response.ok) {
    throw new Error(`${description} failed (${response.status})${body.error ? `: ${body.error}` : '.'}`);
  }
  if (!body.IpfsHash) {
    throw new Error(`${description} returned no IPFS hash.`);
  }
  return body;
}

export async function POST(request: Request): Promise<Response> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    return jsonResponse({ error: 'Metadata uploads are not configured on the server.' }, 503);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ error: 'Send token metadata as multipart form data.' }, 400);
  }

  const name = getString(form.get('name'), 32, true);
  const symbol = getString(form.get('symbol'), 10, true);
  const description = getString(form.get('description'), 1000) ?? null;
  const website = getString(form.get('website'), 2048) ?? '';
  const twitter = getString(form.get('twitter'), 2048) ?? '';
  const telegram = getString(form.get('telegram'), 2048) ?? '';
  const discord = getString(form.get('discord'), 2048) ?? '';

  if (!name || !symbol || description === null) {
    return jsonResponse({ error: 'Name, ticker, or description is invalid.' }, 400);
  }
  if ([website, twitter, telegram, discord].some((url) => url && !validHttpsUrl(url))) {
    return jsonResponse({ error: 'Social and website links must be valid HTTPS URLs.' }, 400);
  }

  const image = form.get('image');
  if (image !== null && !(image instanceof File)) {
    return jsonResponse({ error: 'The image upload is invalid.' }, 400);
  }
  if (image instanceof File && image.size > MAX_IMAGE_BYTES) {
    return jsonResponse({ error: 'Choose an image under 2 MB.' }, 400);
  }
  if (image instanceof File && !IMAGE_TYPES.has(image.type)) {
    return jsonResponse({ error: 'Use a PNG, JPEG, WebP, or GIF image.' }, 400);
  }

  try {
    let imageUrl: string | undefined;
    const imageType = image instanceof File ? image.type : undefined;
    if (image instanceof File) {
      const fileForm = new FormData();
      fileForm.set('file', new Blob([await image.arrayBuffer()], { type: image.type }), 'token-image');
      fileForm.set('pinataMetadata', JSON.stringify({ name: `porter-${symbol}-image` }));
      const imageResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwt}` },
        body: fileForm,
      });
      const imagePin = await pinataJson(imageResponse, 'Image upload');
      imageUrl = `https://gateway.pinata.cloud/ipfs/${imagePin.IpfsHash}`;
    }

    const metadata: Record<string, unknown> = {
      name,
      symbol,
      description,
      ...(imageUrl ? { image: imageUrl } : {}),
      ...(website ? { external_url: website } : {}),
      ...(twitter ? { twitter } : {}),
      ...(telegram ? { telegram } : {}),
      ...(website ? { website } : {}),
      ...(discord ? { discord } : {}),
      ...(imageUrl
        ? {
            properties: {
              category: 'image',
              files: [{ uri: imageUrl, type: imageType }],
            },
          }
        : {}),
    };

    const metadataResponse = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pinataMetadata: { name: `porter-${symbol}-metadata` },
        pinataContent: metadata,
      }),
    });
    const metadataPin = await pinataJson(metadataResponse, 'Metadata upload');

    return jsonResponse({
      uri: `https://gateway.pinata.cloud/ipfs/${metadataPin.IpfsHash}`,
      imageUrl,
    });
  } catch (error) {
    console.error('Pinata metadata upload failed:', error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Pinata metadata upload failed.' },
      502,
    );
  }
}
