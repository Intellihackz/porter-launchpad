import {
  Keypair,
  PublicKey,
  VersionedTransaction,
  type Connection,
} from '@solana/web3.js';
import type { WalletContextState } from '@solana/wallet-adapter-react';

const TRADE_LOCAL_URL = 'https://pumpportal.fun/api/trade-local';

interface PumpPortalTransactionParams {
  publicKey: string;
  action: 'create' | 'buy' | 'sell';
  denominatedInSol: 'true' | 'false';
  amount: number;
  slippage: number;
  priorityFee: number;
  pool: 'pump' | 'auto';
  mint?: string;
  tokenMetadata?: {
    name: string;
    symbol: string;
    uri: string;
  };
}

export interface PumpPortalLaunchParams {
  name: string;
  symbol: string;
  uri: string;
  initialBuySol: number;
}

export interface PumpPortalResult {
  mintAddress: string;
  signature: string;
}

async function buildTransaction(
  params: PumpPortalTransactionParams,
): Promise<VersionedTransaction> {
  const response = await fetch(TRADE_LOCAL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const details = (await response.text()).trim();
    throw new Error(
      `Could not prepare the transaction (${response.status})${
        details ? `: ${details.slice(0, 300)}` : '.'
      }`,
    );
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length === 0) {
    throw new Error('The transaction service returned an empty transaction.');
  }

  try {
    return VersionedTransaction.deserialize(bytes);
  } catch {
    const details = new TextDecoder().decode(bytes).trim();
    throw new Error(
      details
        ? `Could not prepare the transaction: ${details.slice(0, 300)}`
        : 'The transaction service returned an invalid transaction.',
    );
  }
}

async function signSendAndConfirm(
  connection: Connection,
  wallet: WalletContextState,
  transaction: VersionedTransaction,
  additionalSigners: Keypair[] = [],
): Promise<string> {
  if (!wallet.publicKey || !wallet.sendTransaction) {
    throw new Error('Connect a Solana wallet first.');
  }

  if (additionalSigners.length > 0) {
    transaction.sign(additionalSigners);
  }

  const signature = await wallet.sendTransaction(transaction, connection);
  const confirmation = await connection.confirmTransaction(signature, 'confirmed');
  if (confirmation.value.err) {
    throw new Error(`Transaction ${signature} failed on-chain.`);
  }

  return signature;
}

export async function launchPumpToken(
  connection: Connection,
  wallet: WalletContextState,
  params: PumpPortalLaunchParams,
): Promise<PumpPortalResult> {
  if (!wallet.publicKey) {
    throw new Error('Connect a Solana wallet first.');
  }
  if (!Number.isFinite(params.initialBuySol) || params.initialBuySol < 0) {
    throw new Error('Initial buy must be zero or a positive SOL amount.');
  }

  const mint = Keypair.generate();
  const transaction = await buildTransaction({
    publicKey: wallet.publicKey.toBase58(),
    action: 'create',
    tokenMetadata: {
      name: params.name,
      symbol: params.symbol,
      uri: params.uri,
    },
    mint: mint.publicKey.toBase58(),
    denominatedInSol: 'true',
    amount: params.initialBuySol,
    slippage: 10,
    priorityFee: 0.00005,
    pool: 'pump',
  });

  const signature = await signSendAndConfirm(connection, wallet, transaction, [mint]);
  return { mintAddress: mint.publicKey.toBase58(), signature };
}

export async function tradePumpToken(
  connection: Connection,
  wallet: WalletContextState,
  params: {
    mintAddress: string;
    side: 'buy' | 'sell';
    amount: number;
  },
): Promise<string> {
  if (!wallet.publicKey) {
    throw new Error('Connect a Solana wallet first.');
  }
  if (!Number.isFinite(params.amount) || params.amount <= 0) {
    throw new Error('Trade amount must be greater than zero.');
  }

  const mintAddress = new PublicKey(params.mintAddress).toBase58();
  const transaction = await buildTransaction({
    publicKey: wallet.publicKey.toBase58(),
    action: params.side,
    mint: mintAddress,
    denominatedInSol: params.side === 'buy' ? 'true' : 'false',
    amount: params.amount,
    slippage: 10,
    priorityFee: 0.00005,
    pool: 'auto',
  });

  return signSendAndConfirm(connection, wallet, transaction);
}
