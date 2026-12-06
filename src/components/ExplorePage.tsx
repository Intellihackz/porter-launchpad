import { useState } from 'react';
import { ArrowUpRight, Globe, Search, Send, ShieldCheck } from 'lucide-react';
import { SAMPLE_LAUNCHES, type LaunchToken } from '../data/tokens';

interface ExplorePageProps {
  onLaunchNew: () => void;
  onSelectToken: (token: LaunchToken) => void;
}

export function ExplorePage({ onLaunchNew, onSelectToken }: ExplorePageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'bonding' | 'graduated'>('all');

  const filtered = SAMPLE_LAUNCHES.filter((item) => {
    const matchesFilter = filter === 'all' || item.status === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.ticker.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">
      <div className="text-center space-y-3">
        <h1
          data-intro
          className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.96]"
        >
          Expl<span className="halftone-letter">o</span>re l<span className="halftone-letter">a</span>unches
        </h1>
        <p data-intro className="mx-auto max-w-lg text-sm sm:text-base text-[var(--muted)]">
          Live post-quantum Solana bonding curves and graduated pools.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div
        data-intro
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-black/10 bg-[#ECEAE3]/80 p-3 backdrop-blur-md"
      >
        <div className="flex items-center gap-1.5">
          {(['all', 'bonding', 'graduated'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-3.5 py-2 font-mono text-xs uppercase transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                filter === tab
                  ? 'bg-[#111214] text-[#F5F4F0]'
                  : 'text-black/65 hover:text-black'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-black/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or $TICKER..."
            aria-label="Search launches"
            className="w-full rounded-xl border border-black/10 bg-[#F5F4F0] pl-8 pr-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Launches Grid */}
      <div data-intro className="grid grid-cols-1 gap-4 md:grid-cols-2 min-h-[420px] content-start">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-dashed border-black/15 bg-[#ECEAE3]/50 p-12 text-center font-mono text-xs text-[var(--muted)]">
            No launches match your filter.
          </div>
        ) : (
          filtered.map((item) => {
            const pct = Math.min(100, Math.round((item.raisedSol / item.targetSol) * 100));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectToken(item)}
                className="group text-left flex flex-col justify-between rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:border-black/25 cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className="h-12 w-12 shrink-0 rounded-xl flex items-center justify-center font-mono text-xs font-bold shadow-sm"
                        style={{ backgroundColor: item.accentBg, color: item.accentFg }}
                      >
                        {item.initials}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-[var(--ink)] truncate">
                            {item.name}
                          </h2>
                          <span className="font-mono text-xs font-semibold text-[#0047FF]">
                            {item.ticker}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[var(--muted)]">
                          <span>{item.mint}</span>
                          <span>•</span>
                          <span>{item.age}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase ${
                        item.status === 'graduated'
                          ? 'bg-emerald-600/15 text-emerald-800'
                          : 'bg-[#111214] text-[#F5F4F0]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[var(--muted)] line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 w-full space-y-3.5">
                  <div className="space-y-1.5 rounded-xl border border-black/8 bg-[#F5F4F0] p-3">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="text-[var(--muted)]">
                        <strong className="text-[var(--ink)]">{item.raisedSol.toFixed(1)}</strong> / {item.targetSol} SOL ({pct}%)
                      </span>
                      <span className="font-semibold text-[var(--ink)]">
                        MCap {item.mcapUsd}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className={`h-full transition-all ${
                          item.status === 'graduated' ? 'bg-emerald-600' : 'bg-[#0047FF]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5 font-mono text-[11px] text-[var(--muted)]">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 text-black/75 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                        {item.scheme}
                      </span>
                      <span>•</span>
                      <span>{item.holders} holders</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.links.web && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-black/10 bg-[#F5F4F0] text-black/65">
                          <Globe className="h-3 w-3" />
                        </span>
                      )}
                      {item.links.x && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-black/10 bg-[#F5F4F0] text-black/65 text-[10px] font-bold">
                          𝕏
                        </span>
                      )}
                      {item.links.tg && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-black/10 bg-[#F5F4F0] text-black/65">
                          <Send className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onLaunchNew}
          className="inline-flex items-center gap-2 rounded-full bg-[#111214] px-7 py-3.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          Launch Your Token <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
