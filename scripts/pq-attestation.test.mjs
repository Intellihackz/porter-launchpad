import assert from 'node:assert/strict';
import test from 'node:test';
import { ed25519 } from '@noble/curves/ed25519.js';
import { Keypair } from '@solana/web3.js';
import {
  createLaunchAttestation,
  finalizeLaunchAttestation,
  verifyLaunchAttestation,
} from '../src/lib/pqAttestation.ts';

async function createReceipt() {
  const wallet = Keypair.generate();
  const walletSeed = wallet.secretKey.slice(0, 32);
  const pending = await createLaunchAttestation({
    cluster: 'mainnet-beta',
    walletAddress: wallet.publicKey.toBase58(),
    name: 'Test token',
    symbol: 'TEST',
    metadataUri: 'https://example.com/metadata.json',
    initialBuySol: 0.1,
    signMessage: async (message) => ed25519.sign(message, walletSeed),
  });
  const receipt = finalizeLaunchAttestation(pending, {
    mintAddress: Keypair.generate().publicKey.toBase58(),
    transactionSignature: 'confirmed-transaction-signature',
  });
  pending.secretKey.fill(0);
  return receipt;
}

test('verifies a wallet-bound ML-DSA-65 launch receipt after JSON round-trip', async () => {
  const receipt = JSON.parse(JSON.stringify(await createReceipt()));
  assert.equal(
    await verifyLaunchAttestation(receipt, {
      mintAddress: receipt.receipt.mintAddress,
      transactionSignature: receipt.receipt.transactionSignature,
    }),
    true,
  );
});

test('rejects a receipt when its signed launch intent is changed', async () => {
  const receipt = await createReceipt();
  receipt.intent.name = 'Changed token';
  assert.equal(await verifyLaunchAttestation(receipt), false);
});

test('rejects a receipt when the wallet key-binding signature is changed', async () => {
  const receipt = await createReceipt();
  receipt.walletBindingSignature = receipt.intentSignature;
  assert.equal(await verifyLaunchAttestation(receipt), false);
});

test('rejects a valid receipt when it is presented for a different mint', async () => {
  const receipt = await createReceipt();
  assert.equal(
    await verifyLaunchAttestation(receipt, { mintAddress: Keypair.generate().publicKey.toBase58() }),
    false,
  );
});
