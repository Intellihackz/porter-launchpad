import { useState } from 'react';
import { ArrowUpRight, Check, ShieldCheck, Upload } from 'lucide-react';

type VerificationState = 'idle' | 'checking' | 'verified' | 'invalid' | 'error';

interface ReceiptDetails {
  mintAddress: string;
  transactionSignature: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getReceiptDetails(value: unknown): ReceiptDetails | null {
  if (!isRecord(value) || !isRecord(value.receipt)) return null;
  const { mintAddress, transactionSignature } = value.receipt;
  if (typeof mintAddress !== 'string' || typeof transactionSignature !== 'string') return null;
  return { mintAddress, transactionSignature };
}

export function VerifyReceiptPage() {
  const [verification, setVerification] = useState<VerificationState>('idle');
  const [receiptDetails, setReceiptDetails] = useState<ReceiptDetails | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setVerification('idle');
    setReceiptDetails(null);
    setErrorMessage(null);
    setFileName(null);
    if (!file) return;

    if (file.size > 100_000) {
      setVerification('error');
      setErrorMessage('Receipt file must be smaller than 100 KB.');
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setVerification('error');
      setErrorMessage('The selected file is not valid JSON.');
      return;
    }

    setFileName(file.name);
    setVerification('checking');
    try {
      const { verifyLaunchAttestation } = await import('../lib/pqAttestation');
      const valid = await verifyLaunchAttestation(parsed);
      setVerification(valid ? 'verified' : 'invalid');
      if (valid) setReceiptDetails(getReceiptDetails(parsed));
    } catch (error) {
      setVerification('error');
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not verify this receipt in the browser.',
      );
    }
  };

  return (
    <section className="relative z-10 mx-auto w-full max-w-3xl space-y-6">
      <div className="page-intro">
        <h1 data-intro className="font-display">
          Verify a launch receipt
        </h1>
        <p data-intro>
          Check the wallet key binding and ML-DSA-65 signatures in a Porter receipt. Verification
          happens in this browser; the file is not uploaded.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md sm:p-7">
        <label
          htmlFor="receipt-file"
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-black/20 bg-[#F5F4F0] px-5 py-8 text-center hover:border-black/40"
        >
          <Upload className="h-5 w-5 text-black/60" />
          <span className="font-mono text-xs font-semibold uppercase text-[var(--ink)]">
            Choose a Porter receipt JSON
          </span>
          <span className="text-xs text-[var(--muted)]">
            {fileName || 'The receipt stays on your device'}
          </span>
          <input
            id="receipt-file"
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        {verification === 'checking' && (
          <p role="status" className="font-mono text-xs text-[var(--muted)]">
            Verifying wallet binding and ML-DSA-65 signatures...
          </p>
        )}
        {verification === 'verified' && (
          <div
            role="status"
            className="space-y-3 rounded-xl border border-emerald-700/25 bg-emerald-600/10 p-4"
          >
            <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-emerald-900">
              <Check className="h-4 w-4" />
              Receipt signatures verified
            </p>
            <p className="text-xs leading-relaxed text-emerald-950">
              The wallet authorized the ML-DSA-65 public key and launch intent, and that key signed
              the intent and receipt.
            </p>
            {receiptDetails && (
              <div className="space-y-2">
                <p className="break-all font-mono text-[11px] text-emerald-950">
                  Mint: {receiptDetails.mintAddress}
                </p>
                <a
                  href={`https://explorer.solana.com/address/${encodeURIComponent(receiptDetails.mintAddress)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-emerald-950 underline"
                >
                  Inspect mint on Solana Explorer <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href={`https://explorer.solana.com/tx/${encodeURIComponent(receiptDetails.transactionSignature)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-emerald-950 underline"
                >
                  Check transaction on Solana Explorer <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}
        {verification === 'invalid' && (
          <p role="alert" className="rounded-xl border border-rose-700/25 bg-rose-600/10 p-4 font-mono text-xs text-rose-900">
            This receipt is invalid or its contents have been changed.
          </p>
        )}
        {verification === 'error' && (
          <p role="alert" className="rounded-xl border border-rose-700/25 bg-rose-600/10 p-4 font-mono text-xs text-rose-900">
            {errorMessage}
          </p>
        )}

        <div className="border-t border-black/10 pt-4">
          <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase text-[var(--ink)]">
            <ShieldCheck className="h-4 w-4 text-black/70" />
            What verification means
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
            This verifies the receipt signatures and wallet binding only. It does not prove that
            Solana executed the transaction as described, make the transaction post-quantum, or
            replace checking the transaction on the explorer. The browser cryptography library has
            not received an independent security audit.
          </p>
        </div>
      </div>
    </section>
  );
}
