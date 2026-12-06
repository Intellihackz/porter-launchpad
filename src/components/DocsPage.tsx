const DOC_SECTIONS = [
  {
    num: '01',
    tag: 'OVERVIEW',
    title: 'Post-Quantum Fair Launches on Solana',
    body: 'Porter is a Solana token launchpad where every deployment, curve state transition, and authority action is authorized with NIST-standardized post-quantum signatures instead of classical elliptic-curve keys alone.',
    bullets: [
      '0% pre-mine: 100% of curve supply is minted and priced deterministically.',
      'No hidden admin mint keys or upgradeable curve parameters after launch.',
      'Automatic DEX pool creation and LP authority burn upon hitting the SOL graduation target.',
    ],
  },
  {
    num: '02',
    tag: 'CRYPTOGRAPHY',
    title: 'Supported PQ Signature Schemes',
    body: 'Choose the post-quantum scheme that fits your security and transaction-size budget when deploying a token on /launch:',
    bullets: [
      'ML-DSA-65 (NIST FIPS 204): Lattice-based signature scheme offering 192-bit post-quantum security and compact verification.',
      'SLH-DSA-128f (NIST FIPS 205): Stateless hash-based signatures relying solely on cryptographic hash assumptions.',
      'Hybrid Ed25519 + ML-DSA-65: Dual-signature envelope for wallets transitioning from classical Solana Ed25519 keys.',
    ],
  },
  {
    num: '03',
    tag: 'BONDING_CURVE',
    title: 'Deterministic Curve Presets & Graduation',
    body: 'Tokens trade directly against Porter’s reserve curve until the graduation target (default 85 SOL) is reached.',
    bullets: [
      'Standard (x²): Balanced price discovery from slot zero to graduation.',
      'Steep (x³): Faster early price appreciation with a higher 120 SOL graduation cap.',
      'Linear (x¹.²): Lower slippage curve with a 60 SOL graduation cap.',
    ],
  },
  {
    num: '04',
    tag: 'ANTI_SNIPE',
    title: 'Opening-Slot Protection',
    body: 'When Anti-Snipe is enabled, wallets are capped at 1.5% of total supply during the opening 12 Solana slots (~5 seconds), preventing automated snipers from sweeping the curve.',
    bullets: [
      'Enforced at the curve program level per signer.',
      'Automatically lifts after slot 12 for open price discovery.',
    ],
  },
];

interface DocsPageProps {
  onLaunch: () => void;
}

export function DocsPage({ onLaunch }: DocsPageProps) {
  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl space-y-8">
      <div className="text-center space-y-3">
        <h1
          data-intro
          className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.96]"
        >
          Pr<span className="halftone-letter">o</span>tocol D<span className="halftone-letter">o</span>cs
        </h1>
        <p data-intro className="mx-auto max-w-lg text-sm sm:text-base text-[var(--muted)]">
          Architecture, post-quantum signature schemes, and Solana bonding curve specs.
        </p>
      </div>

      <div data-intro className="space-y-4">
        {DOC_SECTIONS.map((sec) => (
          <section
            key={sec.num}
            className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-6 backdrop-blur-md space-y-3"
          >
            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="text-[var(--muted)]">{sec.num}</span>
              <span className="rounded-md bg-[#111214] px-2 py-0.5 text-[10px] font-semibold text-[#F5F4F0]">
                {sec.tag}
              </span>
            </div>

            <h2 className="text-xl font-bold text-[var(--ink)]">{sec.title}</h2>
            <p className="text-sm leading-relaxed text-[var(--muted)]">{sec.body}</p>

            <ul className="space-y-1.5 pt-1 text-xs sm:text-sm text-black/80">
              {sec.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0047FF]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onLaunch}
          className="rounded-full bg-[#111214] px-8 py-3.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          Deploy a Token
        </button>
      </div>
    </div>
  );
}
