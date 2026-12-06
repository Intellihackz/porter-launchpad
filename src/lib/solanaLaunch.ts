import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import {
  AuthorityType,
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  createUpdateFieldInstruction,
  getAssociatedTokenAddressSync,
  getMintLen,
} from '@solana/spl-token';
import { pack, type TokenMetadata } from '@solana/spl-token-metadata';
import type { WalletContextState } from '@solana/wallet-adapter-react';

export interface LaunchTokenParams {
  name: string;
  symbol: string;
  uri: string;
  supply: number;
  decimals?: number;
  pqScheme: string;
  graduationSol: number;
  revokeMintAuthority?: boolean;
}

export interface LaunchTokenResult {
  mintAddress: string;
  signature: string;
}

export async function launchSplToken2022(
  connection: Connection,
  wallet: WalletContextState,
  params: LaunchTokenParams,
): Promise<LaunchTokenResult> {
  if (!wallet.publicKey || !wallet.sendTransaction) {
    throw new Error('Connect a Solana wallet first.');
  }

  const payer = wallet.publicKey;
  const decimals = params.decimals ?? 6;
  const mintKeypair = Keypair.generate();
  const mint = mintKeypair.publicKey;

  const cleanSymbol = params.symbol.replace(/^\$/, '').trim().toUpperCase().slice(0, 10);
  const cleanName = params.name.trim().slice(0, 32);

  const additionalMetadata: [string, string][] = [
    ['pq_scheme', params.pqScheme],
    ['protocol', 'porter/pq-v1'],
    ['graduation_sol', String(params.graduationSol)],
  ];

  const metadata: TokenMetadata = {
    mint,
    name: cleanName,
    symbol: cleanSymbol,
    uri: params.uri,
    additionalMetadata,
  };

  const mintLen = getMintLen([ExtensionType.MetadataPointer]);
  const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);

  const ata = getAssociatedTokenAddressSync(
    mint,
    payer,
    false,
    TOKEN_2022_PROGRAM_ID,
  );

  const supplyBaseUnits = BigInt(Math.max(1, Math.floor(params.supply))) * BigInt(10 ** decimals);

  const tx = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mint,
      space: mintLen,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
    createInitializeMetadataPointerInstruction(
      mint,
      payer,
      mint,
      TOKEN_2022_PROGRAM_ID,
    ),
    createInitializeMintInstruction(
      mint,
      decimals,
      payer,
      null,
      TOKEN_2022_PROGRAM_ID,
    ),
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      mint,
      metadata: mint,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadata.uri,
      mintAuthority: payer,
      updateAuthority: payer,
    }),
    ...additionalMetadata.map(([field, value]) =>
      createUpdateFieldInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        metadata: mint,
        updateAuthority: payer,
        field,
        value,
      }),
    ),
    createAssociatedTokenAccountIdempotentInstruction(
      payer,
      ata,
      payer,
      mint,
      TOKEN_2022_PROGRAM_ID,
    ),
    createMintToInstruction(
      mint,
      ata,
      payer,
      supplyBaseUnits,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
  );

  if (params.revokeMintAuthority !== false) {
    tx.add(
      createSetAuthorityInstruction(
        mint,
        payer,
        AuthorityType.MintTokens,
        null,
        [],
        TOKEN_2022_PROGRAM_ID,
      ),
    );
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  tx.feePayer = payer;
  tx.recentBlockhash = blockhash;
  tx.partialSign(mintKeypair);

  const signature = await wallet.sendTransaction(tx, connection);
  await connection.confirmTransaction(
    { signature, blockhash, lastValidBlockHeight },
    'confirmed',
  );

  return {
    mintAddress: mint.toBase58(),
    signature,
  };
}
