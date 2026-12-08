import { PublicKey } from '@solana/web3.js';
import { getDatabase } from './_lib/neon';
import { getString, jsonResponse, readJson, validHttpsUrl } from './_lib/http';

const TOKEN_PROGRAMS = new Set([
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
]);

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
  created_at: Date | string;
}

interface ParsedInstruction {
  programId?: string;
  parsed?: {
    type?: string;
    info?: { mint?: string };
  };
}

function isPublicKey(value: string): boolean {
  try {
    return new PublicKey(value).toBase58() === value;
  } catch {
    return false;
  }
}

async function verifyLaunch(
  signature: string,
  mintAddress: string,
  creatorAddress: string,
): Promise<boolean> {
  const rpcUrl = process.env.SOLANA_RPC_URL;
  if (!rpcUrl) throw new Error('SOLANA_RPC_URL is not configured for the API.');

  const rpcResponse = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTransaction',
      params: [signature, { commitment: 'confirmed', encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
    }),
  });
  if (!rpcResponse.ok) throw new Error('Could not verify the launch transaction with Solana RPC.');

  const rpcBody = await rpcResponse.json() as {
    error?: { message?: string };
    result?: {
      meta?: { err?: unknown; innerInstructions?: Array<{ instructions?: ParsedInstruction[] }> };
      transaction?: {
        signatures?: string[];
        message?: {
          accountKeys?: Array<{ pubkey: string; signer: boolean }>;
          instructions?: ParsedInstruction[];
        };
      };
    } | null;
  };

  if (rpcBody.error) throw new Error(rpcBody.error.message || 'Solana RPC rejected the verification request.');
  const transaction = rpcBody.result;
  if (!transaction || transaction.meta?.err) return false;

  const accountKeys = transaction.transaction?.message?.accountKeys ?? [];
  const feePayer = accountKeys[0];
  if (!feePayer?.signer || feePayer.pubkey !== creatorAddress) return false;
  if (!transaction.transaction?.signatures?.includes(signature)) return false;

  const instructions = [
    ...(transaction.transaction.message?.instructions ?? []),
    ...(transaction.meta?.innerInstructions ?? []).flatMap((group) => group.instructions ?? []),
  ];
  return instructions.some((instruction) =>
    TOKEN_PROGRAMS.has(instruction.programId ?? '') &&
    ['initializeMint', 'initializeMint2'].includes(instruction.parsed?.type ?? '') &&
    instruction.parsed?.info?.mint === mintAddress,
  );
}

function toLaunchToken(row: RegistryRow) {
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
    cluster: 'mainnet-beta' as const,
    name: row.name,
    ticker: `$${row.symbol}`,
    initials: row.symbol.slice(0, 4),
    accentBg: '#111214',
    accentFg: '#F5B700',
    imageUrl: row.image_url ?? undefined,
    description: row.description || 'Launched with Porter on Solana.',
    age,
    scheme: 'Porter' as const,
    status: 'unknown' as const,
    links: {
      web: row.website ?? undefined,
      x: row.twitter ?? undefined,
      tg: row.telegram ?? undefined,
      discord: row.discord ?? undefined,
    },
  };
}

export async function GET(): Promise<Response> {
  try {
    const sql = getDatabase();
    const rows = await sql`
      SELECT mint_address, tx_signature, creator_address, name, symbol, description,
             metadata_uri, image_url, website, twitter, telegram, discord, created_at
      FROM porter_tokens
      ORDER BY created_at DESC
      LIMIT 100
    ` as RegistryRow[];
    return jsonResponse({ tokens: rows.map(toLaunchToken) });
  } catch (error) {
    console.error('Could not load token registry:', error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Could not load the token registry.' },
      503,
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Send a valid JSON registry record.' }, 400);

  const mintAddress = getString(body.mintAddress, 44, true);
  const txSignature = getString(body.txSignature, 88, true);
  const creatorAddress = getString(body.creatorAddress, 44, true);
  const name = getString(body.name, 32, true);
  const symbol = getString(body.symbol, 10, true);
  const description = getString(body.description, 1000) ?? null;
  const metadataUri = getString(body.metadataUri, 2048, true);
  const imageUrl = getString(body.imageUrl, 2048) ?? '';
  const website = getString(body.website, 2048) ?? '';
  const twitter = getString(body.twitter, 2048) ?? '';
  const telegram = getString(body.telegram, 2048) ?? '';
  const discord = getString(body.discord, 2048) ?? '';

  if (
    !mintAddress || !txSignature || !creatorAddress || !name || !symbol ||
    description === null || !metadataUri
  ) {
    return jsonResponse({ error: 'One or more registry fields are invalid.' }, 400);
  }
  if (![mintAddress, creatorAddress].every(isPublicKey)) {
    return jsonResponse({ error: 'Mint and creator must be valid Solana addresses.' }, 400);
  }
  if (!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(txSignature)) {
    return jsonResponse({ error: 'Transaction signature is invalid.' }, 400);
  }
  if (!metadataUri.startsWith('https://gateway.pinata.cloud/ipfs/')) {
    return jsonResponse({ error: 'Metadata must be hosted on the configured Pinata gateway.' }, 400);
  }
  if (
    [imageUrl, website, twitter, telegram, discord].some((url) => url && !validHttpsUrl(url))
  ) {
    return jsonResponse({ error: 'Image and social links must be valid HTTPS URLs.' }, 400);
  }

  try {
    const verified = await verifyLaunch(txSignature, mintAddress, creatorAddress);
    if (!verified) {
      return jsonResponse(
        { error: 'The confirmed transaction does not create this mint for the connected wallet.' },
        422,
      );
    }

    const sql = getDatabase();
    await sql`
      INSERT INTO porter_tokens (
        mint_address, tx_signature, creator_address, name, symbol, description,
        metadata_uri, image_url, website, twitter, telegram, discord
      ) VALUES (
        ${mintAddress}, ${txSignature}, ${creatorAddress}, ${name}, ${symbol}, ${description},
        ${metadataUri}, ${imageUrl || null}, ${website || null}, ${twitter || null},
        ${telegram || null}, ${discord || null}
      )
      ON CONFLICT (mint_address) DO NOTHING
    `;

    return jsonResponse({ ok: true, mintAddress });
  } catch (error) {
    console.error('Could not register token:', error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Could not save this token to the registry.' },
      503,
    );
  }
}
