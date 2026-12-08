import { ArrowUpRight } from 'lucide-react';

const SECTIONS = [
  {
    title: 'Create and trade',
    body: 'Launch on Solana, then buy with SOL or sell tokens. Your wallet signs every transaction.',
  },
  {
    title: 'A quantum-ready future',
    body: 'ML-DSA signing is in development. Transactions today use standard Solana wallet signatures.',
  },
  {
    title: 'Fees and market data',
    body: 'A 0.5% service fee applies to trades, plus Solana fees. Live charts and curve stats are coming soon.',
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
          The Porter approach
        </h1>
        <p data-intro className="mx-auto max-w-lg text-sm sm:text-base text-[var(--muted)]">
          Solana today. Post-quantum next.
        </p>
      </div>

      <div data-intro className="space-y-4">
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-6 backdrop-blur-md"
          >
            <h2 className="text-lg font-bold text-[var(--ink)]">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onLaunch}
          className="inline-flex items-center gap-2 rounded-full bg-[#111214] px-8 py-3.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          Launch a token <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
