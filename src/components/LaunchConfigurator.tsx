import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

type PqScheme = 'ML-DSA-65' | 'SLH-DSA-128f' | 'Hybrid-Ed25519-MLDSA';

const PQ_STANDARDS: Record<PqScheme, string> = {
  'ML-DSA-65': 'NIST FIPS 204',
  'SLH-DSA-128f': 'NIST FIPS 205',
  'Hybrid-Ed25519-MLDSA': 'FIPS 204 + Ed25519',
};

export function LaunchConfigurator() {
  const [name, setName] = useState('Lattice');
  const [ticker, setTicker] = useState('LAT');
  const [supply, setSupply] = useState('1000000000');
  const [targetEth, setTargetEth] = useState('24');
  const [pqScheme, setPqScheme] = useState<PqScheme>('ML-DSA-65');
  const [antiSnipe, setAntiSnipe] = useState(true);
  const [copied, setCopied] = useState(false);

  const spec = JSON.stringify(
    {
      protocol: 'porter/pq-v1',
      security: {
        signatureScheme: pqScheme,
        standard: PQ_STANDARDS[pqScheme],
        ecdsaFallback: false,
      },
      token: {
        name: name.trim() || 'Untitled',
        symbol: `$${(ticker.trim() || 'TKN').toUpperCase()}`,
        totalSupply: Number(supply) || 1_000_000_000,
      },
      curve: {
        model: 'polynomial-x2',
        graduationReserveEth: Number(targetEth) || 24,
        burnLpOnGraduation: true,
      },
      antiSnipe: {
        enabled: antiSnipe,
        openingSlots: antiSnipe ? 12 : 0,
        maxWalletPct: antiSnipe ? 1.5 : 100,
      },
    },
    null,
    2,
  );

  const handleCopy = () => {
    navigator.clipboard?.writeText(spec);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="deploy" className="border-t border-[var(--line)] bg-[var(--ground)]">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div data-reveal className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-[var(--ink)]">
            Preview your launch spec.
          </h2>
          <p className="max-w-sm text-sm text-[var(--muted)]">
            Configure token parameters and inspect the deterministic payload before signing.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Form */}
          <div
            data-reveal
            className="lg:col-span-6 rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tok-name" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Token Name
                </label>
                <input
                  id="tok-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="tok-ticker" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Ticker
                </label>
                <input
                  id="tok-ticker"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().slice(0, 8))}
                  className="w-full rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tok-supply" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Total Supply
                </label>
                <input
                  id="tok-supply"
                  value={supply}
                  onChange={(e) => setSupply(e.target.value.replace(/\D/g, ''))}
                  className="w-full rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="tok-cap" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Graduation Target (ETH)
                </label>
                <input
                  id="tok-cap"
                  value={targetEth}
                  onChange={(e) => setTargetEth(e.target.value.replace(/[^\d.]/g, ''))}
                  className="w-full rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pq-scheme" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                Post-Quantum Signature Scheme
              </label>
              <select
                id="pq-scheme"
                value={pqScheme}
                onChange={(e) => setPqScheme(e.target.value as PqScheme)}
                className="w-full rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2.5 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              >
                <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204)</option>
                <option value="SLH-DSA-128f">SLH-DSA-128f (NIST FIPS 205)</option>
                <option value="Hybrid-Ed25519-MLDSA">Hybrid Ed25519 + ML-DSA-65</option>
              </select>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">Anti-Snipe Window</div>
                <div className="text-xs text-[var(--muted)]">
                  Cap wallets at 1.5% for the first 12 blocks
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={antiSnipe}
                onClick={() => setAntiSnipe((v) => !v)}
                className={`rounded-[2px] border px-3.5 py-1.5 font-mono text-xs font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                  antiSnipe
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--line)] bg-[var(--ground)] text-[var(--muted)]'
                }`}
              >
                {antiSnipe ? 'ENABLED' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Live Spec Preview */}
          <div
            data-reveal
            className="lg:col-span-6 rounded-[2px] border border-[var(--line)] bg-[#111214] text-[#F3F0E8] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs text-white/70">launch-spec.json</span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy launch spec JSON"
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/15 px-2.5 py-1 font-mono text-xs text-white/80 transition-transform duration-200 hover:scale-105 hover:border-white cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre
              tabIndex={0}
              aria-label="Generated launch specification JSON"
              className="flex-1 overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E6E2D8]"
            >
              <code>{spec}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
