import { getDbPool, apiError, logApiError } from './_lib/db';
import { isSolanaAddress } from './_lib/validation';

interface LaunchRow {
  metadata_id: string;
  mint_address: string;
  creator_address: string;
  signature: string;
  name: string;
  symbol: string;
  description: string;
  website_url: string | null;
  x_url: string | null;
  telegram_url: string | null;
  discord_url: string | null;
  launched_at: string;
}

interface RegisterLaunchBody {
  metadataId?: unknown;
  mint?: unknown;
  creator?: unknown;
  signature?: unknown;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const result = await getDbPool().query<LaunchRow>(
      `SELECT metadata_id, mint_address, creator_address, signature, name,
              symbol, description, website_url, x_url, telegram_url,
              discord_url, launched_at
       FROM porter_launches
       WHERE mint_address IS NOT NULL
       ORDER BY launched_at DESC
       LIMIT 200`,
    );
    const origin = process.env.PUBLIC_APP_URL || new URL(request.url).origin;

    return Response.json(
      result.rows.map((row) => ({
        metadataId: row.metadata_id,
        mint: row.mint_address,
        creator: row.creator_address,
        signature: row.signature,
        name: row.name,
        symbol: row.symbol,
        description: row.description,
        imageUrl: `${origin.replace(/\/$/, '')}/api/images/${row.metadata_id}`,
        createdAt: row.launched_at,
        links: {
          web: row.website_url,
          x: row.x_url,
          tg: row.telegram_url,
          discord: row.discord_url,
        },
      })),
      { headers: { 'Cache-Control': 'public, max-age=15, s-maxage=30' } },
    );
  } catch (error) {
    return logApiError('list Porter launches', error);
  }
}

async function verifyLaunchOnChain(
  mint: string,
  creator: string,
  signature: string,
): Promise<'valid' | 'not-found' | 'invalid'> {
  const rpcUrl =
    process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTransaction',
      params: [
        signature,
        {
          encoding: 'jsonParsed',
          commitment: 'confirmed',
          maxSupportedTransactionVersion: 0,
        },
      ],
    }),
    signal: AbortSignal.timeout(6_000),
  });

  if (!response.ok) throw new Error(`Solana RPC returned ${response.status}.`);
  const payload = await response.json() as {
    error?: { message?: string };
    result?: {
      meta?: { err?: unknown };
      transaction?: {
        message?: {
          accountKeys?: Array<string | { pubkey?: string; signer?: boolean }>;
        };
      };
    } | null;
  };

  if (payload.error) throw new Error(payload.error.message || 'Solana RPC error.');
  if (!payload.result) return 'not-found';
  if (payload.result.meta?.err) return 'invalid';

  const keys = payload.result.transaction?.message?.accountKeys ?? [];
  const includesMint = keys.some((key) =>
    typeof key === 'string' ? key === mint : key.pubkey === mint,
  );
  const creatorSigned = keys.some(
    (key) => typeof key !== 'string' && key.pubkey === creator && key.signer,
  );
  return includesMint && creatorSigned ? 'valid' : 'invalid';
}

export async function POST(request: Request): Promise<Response> {
  let body: RegisterLaunchBody;
  try {
    body = await request.json() as RegisterLaunchBody;
  } catch {
    return apiError('Invalid JSON body.', 400);
  }

  if (
    typeof body.metadataId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.metadataId) ||
    !isSolanaAddress(body.mint) ||
    !isSolanaAddress(body.creator) ||
    typeof body.signature !== 'string' ||
    !/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(body.signature)
  ) {
    return apiError('Invalid launch registration.', 400);
  }

  try {
    const pool = getDbPool();
    const draft = await pool.query<{ creator_address: string; mint_address: string | null; signature: string | null }>(
      `SELECT creator_address, mint_address, signature
       FROM porter_launches
       WHERE metadata_id = $1`,
      [body.metadataId],
    );
    const row = draft.rows[0];
    if (!row || row.creator_address !== body.creator) {
      return apiError('Launch metadata was not found for this creator.', 404);
    }

    if (row.mint_address === body.mint && row.signature === body.signature) {
      return Response.json({ registered: true });
    }
    if (row.mint_address) return apiError('This metadata is already attached to a token.', 409);

    const chainStatus = await verifyLaunchOnChain(
      body.mint,
      body.creator,
      body.signature,
    );
    if (chainStatus === 'not-found') {
      return apiError('The launch transaction is not visible on Solana yet. Retry registration shortly.', 409);
    }
    if (chainStatus === 'invalid') {
      return apiError('The confirmed transaction does not match this token and creator.', 400);
    }

    const updated = await pool.query(
      `UPDATE porter_launches
       SET mint_address = $2, signature = $3, launched_at = NOW()
       WHERE metadata_id = $1 AND mint_address IS NULL`,
      [body.metadataId, body.mint, body.signature],
    );
    if (updated.rowCount !== 1) {
      return apiError('This launch was registered by another request. Refresh the launch list.', 409);
    }

    return Response.json({ registered: true }, { status: 201 });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error(`[porter-api] register launch failed (${errorName}).`);
    return apiError('Could not verify or save the launch. Retry registration shortly.', 503);
  }
}
