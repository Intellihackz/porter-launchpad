import { useEffect, useState } from 'react';
import { Check, Download, ShieldCheck } from 'lucide-react';
import type { LaunchAttestation } from '../lib/pqAttestation';

interface LaunchAttestationCardProps {
  attestation: LaunchAttestation;
  mintAddress: string;
  transactionSignature?: string;
}

type VerificationState = 'checking' | 'verified' | 'invalid' | 'error';

export function LaunchAttestationCard({
  attestation,
  mintAddress,
  transactionSignature,
}: LaunchAttestationCardProps) {
  const [verification, setVerification] = useState<VerificationState>('checking');

  useEffect(() => {
    let cancelled = false;
    setVerification('checking');
    import('../lib/pqAttestation')
      .then(({ verifyLaunchAttestation }) =>
        verifyLaunchAttestation(attestation, {
          mintAddress,
          transactionSignature,
        }),
      )
      .then((valid) => {
        if (!cancelled) setVerification(valid ? 'verified' : 'invalid');
      })
      .catch(() => {
        if (!cancelled) setVerification('error');
      });

    return () => {
      cancelled = true;
    };
  }, [attestation, mintAddress, transactionSignature]);

  const downloadReceipt = () => {
    const blob = new Blob([JSON.stringify(attestation, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `porter-launch-receipt-${mintAddress}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const statusText = {
    checking: 'Verifying receipt…',
    verified: 'ML-DSA-65 receipt verified',
    invalid: 'Receipt verification failed',
    error: 'Could not verify receipt in this browser',
  }[verification];

  return (
    <section className="rounded-xl border border-black/10 bg-[#F5F4F0] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-[var(--ink)]">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Post-quantum launch receipt
          </div>
          <p
            role={verification === 'invalid' || verification === 'error' ? 'alert' : 'status'}
            className={`mt-2 flex items-center gap-1.5 font-mono text-[11px] ${
              verification === 'verified'
                ? 'text-emerald-800'
                : verification === 'invalid' || verification === 'error'
                  ? 'text-rose-800'
                  : 'text-[var(--muted)]'
            }`}
          >
            {verification === 'verified' && <Check className="h-3.5 w-3.5" />}
            {statusText}
          </p>
        </div>
        <button
          type="button"
          onClick={downloadReceipt}
          className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 px-3 py-2 font-mono text-[11px] text-[var(--ink)] hover:border-black/40"
        >
          <Download className="h-3.5 w-3.5" />
          Download proof
        </button>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
        ML-DSA-65 signs the launch intent and receipt. Your Solana wallet separately signs the
        on-chain transaction; this receipt is not an on-chain post-quantum signature.
      </p>
    </section>
  );
}
