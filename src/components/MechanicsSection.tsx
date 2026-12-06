import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

interface MechanicItem {
  num: string;
  tag: string;
  title: string;
  summary: string;
  spec: string;
  steps: string[];
}

const MECHANICS: MechanicItem[] = [
  {
    num: '01',
    tag: 'ML_DSA_65',
    title: 'Post-Quantum Lattice Signatures',
    summary:
      'Every token deploy, curve state transition, and authority action is signed with NIST FIPS 204 (ML-DSA-65), eliminating Shor’s algorithm key-recovery risk.',
    spec: 'NIST FIPS 204  |  192-bit PQ security',
    steps: ['GEN_LATTICE_KEY', 'SIGN_DEPLOY', 'VERIFY_ONCHAIN', 'ZERO_ECDSA'],
  },
  {
    num: '02',
    tag: 'CURVE_ENGINE',
    title: 'Deterministic Bonding Curves',
    summary:
      'Price discovery follows a public mathematical curve from block zero. No private seed rounds, no hidden team allocations.',
    spec: 'P(s) = k · sⁿ  |  0% pre-mine',
    steps: ['SET_CURVE', 'MINT_ON_BUY', 'BURN_ON_SELL', 'LOCK_RESERVE'],
  },
  {
    num: '03',
    tag: 'AUTO_LP',
    title: 'Quantum-Safe DEX Graduation',
    summary:
      'Once the reserve target fills to 100%, Porter seeds the AMM liquidity pool and permanently burns LP authority in one atomic transaction.',
    spec: '100% FILL → SEED_POOL → BURN_LP',
    steps: ['HIT_CAP', 'CREATE_PAIR', 'DEPOSIT_LP', 'REVOKE_MINT'],
  },
  {
    num: '04',
    tag: 'FAIR_WINDOW',
    title: 'Anti-Snipe Opening Slots',
    summary:
      'Optional per-wallet cap during the first N blocks prevents MEV bots and automated snipers from sweeping supply at launch.',
    spec: 'SLOTS 0..12  |  MAX 1.5% / WALLET',
    steps: ['OPEN_PAD', 'ENFORCE_CAP', 'WINDOW_CLOSE', 'FREE_MARKET'],
  },
];

export function MechanicsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = MECHANICS[activeIdx];

  return (
    <section id="mechanics" className="border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Sticky Left Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-8">
            <div data-reveal className="space-y-4">
              <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-[var(--ink)]">
                Post-quantum mechanics without the rug vectors.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--muted)] max-w-md">
                Every token deployed on Porter is secured by lattice-based signatures and
                immutable bonding-curve graduation rules.
              </p>
            </div>

            <div
              data-reveal
              className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 font-mono text-[11px]">
                <span className="font-semibold text-[var(--accent)]">
                  [{current.num}] {current.tag}
                </span>
                <span className="text-[var(--muted)]">IMMUTABLE</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {current.steps.map((step, i) => (
                  <div
                    key={step}
                    className={`rounded-[2px] border px-3 py-2.5 font-mono text-[11px] ${
                      i === current.steps.length - 1
                        ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
                    }`}
                  >
                    <div className="text-[9px] text-[var(--muted)] mb-0.5">0{i + 1}</div>
                    <div className="truncate font-semibold">{step}</div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[var(--line)] pt-3 font-mono text-xs text-[var(--ink)]">
                {current.spec}
              </div>
            </div>
          </div>

          {/* Right Interactive Rows */}
          <div className="lg:col-span-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {MECHANICS.map((item, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.num}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  aria-pressed={isSelected}
                  className={`group relative w-full text-left py-7 pl-5 pr-4 transition-[padding,background-color] duration-200 hover:pl-6 cursor-pointer ${
                    isSelected ? 'bg-[var(--ground)]' : 'hover:bg-[#191C21]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-0 bottom-0 w-1 bg-[var(--accent)] transition-transform duration-300 origin-top ${
                      isSelected ? 'scale-y-100' : 'scale-y-0 group-hover:scale-y-100'
                    }`}
                  />

                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 font-mono text-xs">
                        <span className="text-[var(--muted)]">{item.num}</span>
                        <span
                          className={`rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'border-[var(--line)] text-[var(--accent)]'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[var(--ink)]">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-[var(--muted)] max-w-xl">
                        {item.summary}
                      </p>
                    </div>

                    <ArrowUpRight
                      className={`h-5 w-5 shrink-0 mt-1 transition-transform duration-300 ${
                        isSelected
                          ? 'text-[var(--accent)] translate-x-0.5 -translate-y-0.5'
                          : 'text-[var(--muted)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
