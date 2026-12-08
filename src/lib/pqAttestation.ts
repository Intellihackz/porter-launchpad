import { ed25519 } from '@noble/curves/ed25519.js';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { PublicKey } from '@solana/web3.js';

const textEncoder = new TextEncoder();
const INTENT_CONTEXT = textEncoder.encode('PORTER_LAUNCH_INTENT_V1');
const RECEIPT_CONTEXT = textEncoder.encode('PORTER_LAUNCH_RECEIPT_V1');

export interface LaunchIntent {
  protocol: 'porter.launch-intent/v1';
  cluster: 'mainnet-beta';
  walletAddress: string;
  createdAt: string;
  nonce: string;
  name: string;
  symbol: string;
  metadataUri: string;
  initialBuySol: number;
}

export interface LaunchReceipt {
  protocol: 'porter.launch-receipt/v1';
  cluster: 'mainnet-beta';
  walletAddress: string;
  mintAddress: string;
  transactionSignature: string;
  intentHash: string;
  confirmedAt: string;
}

export interface LaunchAttestation {
  version: 1;
  scheme: 'ML-DSA-65';
  standard: 'NIST FIPS 204';
  publicKey: string;
  walletBindingMessage: string;
  walletBindingSignature: string;
  intent: LaunchIntent;
  intentSignature: string;
  receipt: LaunchReceipt;
  receiptSignature: string;
}

export interface PendingLaunchAttestation {
  publicKey: string;
  walletBindingMessage: string;
  walletBindingSignature: string;
  intent: LaunchIntent;
  intentSignature: string;
  intentHash: string;
  secretKey: Uint8Array;
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) throw new Error('Unsupported value in launch receipt.');
    return serialized;
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(',')}}`;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(encoded: string): Uint8Array {
  const binary = atob(encoded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function createWalletBindingMessage(
  walletAddress: string,
  publicKeyHash: string,
  intentHash: string,
): string {
  return [
    'Porter ML-DSA-65 launch authorization v1',
    `Wallet: ${walletAddress}`,
    `ML-DSA-65 public key SHA-256: ${publicKeyHash}`,
    `Launch intent SHA-256: ${intentHash}`,
  ].join('\n');
}

export async function createLaunchAttestation(
  input: Omit<LaunchIntent, 'protocol' | 'createdAt' | 'nonce' | 'walletAddress'> & {
    cluster: LaunchIntent['cluster'];
    walletAddress: string;
    signMessage: (message: Uint8Array) => Promise<Uint8Array>;
  },
): Promise<PendingLaunchAttestation> {
  if (!crypto.subtle || !crypto.getRandomValues) {
    throw new Error('This browser does not provide the secure cryptography required for launch attestations.');
  }

  const keys = ml_dsa65.keygen();
  try {
    const intent: LaunchIntent = {
      protocol: 'porter.launch-intent/v1',
      cluster: input.cluster,
      walletAddress: input.walletAddress,
      createdAt: new Date().toISOString(),
      nonce: crypto.randomUUID(),
      name: input.name,
      symbol: input.symbol,
      metadataUri: input.metadataUri,
      initialBuySol: input.initialBuySol,
    };
    const intentJson = canonicalJson(intent);
    const intentHash = await sha256Hex(intentJson);
    const intentSignature = ml_dsa65.sign(textEncoder.encode(intentJson), keys.secretKey, {
      context: INTENT_CONTEXT,
    });
    const publicKey = toBase64(keys.publicKey);
    const publicKeyHash = await sha256Hex(publicKey);
    const walletBindingMessage = createWalletBindingMessage(
      input.walletAddress,
      publicKeyHash,
      intentHash,
    );
    const walletBindingBytes = textEncoder.encode(walletBindingMessage);
    const walletBindingSignature = await input.signMessage(walletBindingBytes);
    const walletPublicKey = new PublicKey(input.walletAddress).toBytes();

    if (!ed25519.verify(walletBindingSignature, walletBindingBytes, walletPublicKey)) {
      throw new Error('The wallet signature could not be verified. No launch was submitted.');
    }

    return {
      publicKey,
      walletBindingMessage,
      walletBindingSignature: toBase64(walletBindingSignature),
      intent,
      intentSignature: toBase64(intentSignature),
      intentHash,
      secretKey: keys.secretKey,
    };
  } catch (error) {
    keys.secretKey.fill(0);
    throw error;
  }
}

export function finalizeLaunchAttestation(
  pending: PendingLaunchAttestation,
  launch: { mintAddress: string; transactionSignature: string },
): LaunchAttestation {
  const receipt: LaunchReceipt = {
    protocol: 'porter.launch-receipt/v1',
    cluster: pending.intent.cluster,
    walletAddress: pending.intent.walletAddress,
    mintAddress: launch.mintAddress,
    transactionSignature: launch.transactionSignature,
    intentHash: pending.intentHash,
    confirmedAt: new Date().toISOString(),
  };
  const receiptSignature = ml_dsa65.sign(
    textEncoder.encode(canonicalJson(receipt)),
    pending.secretKey,
    { context: RECEIPT_CONTEXT },
  );

  return {
    version: 1,
    scheme: 'ML-DSA-65',
    standard: 'NIST FIPS 204',
    publicKey: pending.publicKey,
    walletBindingMessage: pending.walletBindingMessage,
    walletBindingSignature: pending.walletBindingSignature,
    intent: pending.intent,
    intentSignature: pending.intentSignature,
    receipt,
    receiptSignature: toBase64(receiptSignature),
  };
}

function isStringRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function verifyLaunchAttestation(
  value: unknown,
  expected?: { mintAddress?: string; transactionSignature?: string },
): Promise<boolean> {
  if (!crypto.subtle || !isStringRecord(value)) {
    throw new Error('This browser cannot verify launch attestations.');
  }

  const { intent, receipt } = value;
  if (
    value.version !== 1 ||
    value.scheme !== 'ML-DSA-65' ||
    value.standard !== 'NIST FIPS 204' ||
    typeof value.publicKey !== 'string' ||
    typeof value.walletBindingMessage !== 'string' ||
    typeof value.walletBindingSignature !== 'string' ||
    typeof value.intentSignature !== 'string' ||
    typeof value.receiptSignature !== 'string' ||
    !isStringRecord(intent) ||
    !isStringRecord(receipt)
  ) {
    return false;
  }

  if (
    intent.protocol !== 'porter.launch-intent/v1' ||
    intent.cluster !== 'mainnet-beta' ||
    typeof intent.walletAddress !== 'string' ||
    typeof intent.createdAt !== 'string' ||
    typeof intent.nonce !== 'string' ||
    typeof intent.name !== 'string' ||
    typeof intent.symbol !== 'string' ||
    typeof intent.metadataUri !== 'string' ||
    typeof intent.initialBuySol !== 'number' ||
    !Number.isFinite(intent.initialBuySol) ||
    receipt.protocol !== 'porter.launch-receipt/v1' ||
    receipt.cluster !== intent.cluster ||
    receipt.walletAddress !== intent.walletAddress ||
    typeof receipt.mintAddress !== 'string' ||
    typeof receipt.transactionSignature !== 'string' ||
    typeof receipt.intentHash !== 'string' ||
    typeof receipt.confirmedAt !== 'string'
  ) {
    return false;
  }

  if (
    (expected?.mintAddress && receipt.mintAddress !== expected.mintAddress) ||
    (expected?.transactionSignature &&
      receipt.transactionSignature !== expected.transactionSignature)
  ) {
    return false;
  }

  try {
    const publicKey = fromBase64(value.publicKey);
    const intentSignature = fromBase64(value.intentSignature);
    const walletBindingSignature = fromBase64(value.walletBindingSignature);
    const receiptSignature = fromBase64(value.receiptSignature);
    const intentJson = canonicalJson(intent);
    const intentHash = await sha256Hex(intentJson);
    const walletBindingMessage = createWalletBindingMessage(
      intent.walletAddress,
      await sha256Hex(value.publicKey),
      intentHash,
    );
    if (
      receipt.intentHash !== intentHash ||
      value.walletBindingMessage !== walletBindingMessage
    ) {
      return false;
    }

    const walletPublicKey = new PublicKey(intent.walletAddress).toBytes();
    const walletBindingBytes = textEncoder.encode(walletBindingMessage);
    if (!ed25519.verify(walletBindingSignature, walletBindingBytes, walletPublicKey)) {
      return false;
    }

    return (
      ml_dsa65.verify(
        intentSignature,
        textEncoder.encode(intentJson),
        publicKey,
        { context: INTENT_CONTEXT },
      ) &&
      ml_dsa65.verify(
        receiptSignature,
        textEncoder.encode(canonicalJson(receipt)),
        publicKey,
        { context: RECEIPT_CONTEXT },
      )
    );
  } catch {
    return false;
  }
}
