import { useCallback, useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { ArrowUpRight, Globe, RefreshCw, Search, Send, ShieldCheck } from 'lucide-react';
import type { LaunchToken } from '../data/tokens';
import { fetchWalletPorterLaunches, isValidSolanaAddress } from '../lib/solanaFetch';
import type { SolanaCluster } from '../main';

interface ExplorePageProps {
  tokens: LaunchToken[];
  cluster: SolanaCluster;
  onChangeCluster: (cluster: SolanaCluster) => void;
  onLaunchNew: () => void;
  onSelectToken: (token: LaunchToken) => void;
  onInspectMint: (mintAddress: string) => void;
}

export function ExplorePage({
  tokens,
  cluster,
  onChangeCluster,
  onLaunchNew,
  onSelectToken,
  onInspectMint,
}: ExplorePageProps) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'bonding' | 'graduated' | 'mine'>('all');
  const [onChainTokens, setOnChainTokens] = useState<LaunchToken[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const syncFromChain = useCallback(async () => {
    if (!publicKey) {
      setOnChainTokens([]);
      return;
    }
    setIsSyncing(true);
    try {
      const fetched = await fetchWalletPorterLaunches(connection, publicKey, cluster);
      setOnChainTokens(fetched);
    } catch {
      // Keep existing state on transient RPC failure
    } finally {
      setIsSyncing(false);
    }
  }, [connection, publicKey, cluster]);

  useEffect(() => {
    syncFromChain();
  }, [syncFromChain]);

  // Merge on-chain wallet launches + local tokens + samples (deduped by fullMint/id)
  const mergedTokens = (() => {
    const map = new Map<string, LaunchToken>();
    for (const t of onChainTokens) map.set(t.fullMint || t.id, t);
    for (const t of tokens) {
      const key = t.fullMint || t.id;
      if (!map.has(key)) map.set(key, t);
    }
    return Array.from(map.values());
  })();

  const trimmedQuery = query.trim();
  const queryIsMint = isValidSolanaAddress(trimmedQuery);

  const filtered = mergedTokens.filter((item) => {
    if (filter === 'mine') {
      const isMine = onChainTokens.some((c) => (c.fullMint || c.id) === (item.fullMint || item.id)) || Boolean(item.fullMint);
      if (!isMine) return false;
    } else if (filter !== 'all' && item.status !== filter) {
      return false;
    }

    const q = trimmedQuery.toLowerCase();
    return (
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.ticker.toLowerCase().includes(q) ||
      (item.fullMint?.toLowerCase().includes(q) ?? false) ||
      item.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-6">
      <div className="text-center space-y-2">
        <h1
          data-intro
          className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.96]"
        >
          Expl<span className="halftone-letter">o</span>re l<span className="halftone-letter">a</span>unches
        </h1>
        <p data-intro className="mx-auto max-w-lg text-sm sm:text-base text-[var(--muted)]">
          Live post-quantum Solana launches synced from on-chain Token-2022 metadata.
        </p>
      </div>

      {/* Filter, Cluster & Search Bar */}
      <div
        data-intro
        className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-3 backdrop-blur-md"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'mine', 'bonding', 'graduated'] as const).map((tab) => (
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
                {tab === 'mine' ? `my launches (${onChainTokens.length})` : tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {/* Cluster switch */}
            <div className="flex items-center rounded-xl border border-black/10 bg-[#F5F4F0] p-0.5">
              {(['devnet', 'mainnet-beta'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => onChangeCluster(net)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase cursor-pointer ${
                    cluster === net
                      ? 'bg-[#111214] text-[#F5F4F0]'
                      : 'text-black/55 hover:text-black'
                  }`}
                >
                  {net === 'mainnet-beta' ? 'mainnet' : 'devnet'}
                </button>
              ))}
            </div>

            {/* Sync button */}
            <button
              type="button"
              onClick={syncFromChain}
              disabled={!publicKey || isSyncing}
              title={publicKey ? 'Sync your Token-2022 launches from Solana RPC' : 'Connect wallet to sync your launches'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-[#F5F4F0] px-3 py-2 font-mono text-[11px] font-medium text-black/75 hover:text-black disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSyncing ? 'Syncing' : 'Sync'}</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-black/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, $TICKER, or paste any Solana mint address..."
            aria-label="Search launches or paste mint address"
            className="w-full rounded-xl border border-black/10 bg-[#F5F4F0] pl-8 pr-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Direct Mint Lookup Banner if user pasted a Solana address */}
      {queryIsMint && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#0047FF]/30 bg-[#0047FF]/8 px-4 py-3 font-mono text-xs">
          <span className="truncate text-[var(--ink)]">
            Solana Mint detected: <strong>{trimmedQuery}</strong>
          </span>
          <button
            type="button"
            onClick={() => onInspectMint(trimmedQuery)}
            className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[#0047FF] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Inspect On-Chain <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Launches Grid */}
      <div data-intro className="grid grid-cols-1 gap-4 md:grid-cols-2 min-h-[340px] content-start">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-dashed border-black/15 bg-[#ECEAE3]/60 p-12 text-center font-mono text-xs text-[var(--muted)] space-y-4">
            <div className="text-sm font-semibold text-[var(--ink)]">
              {publicKey
                ? `No Token-2022 launches found on ${cluster} yet.`
                : 'No launches loaded yet.'}
            </div>
            <p className="max-w-md mx-auto leading-relaxed">
              {publicKey
                ? 'Deploy your first post-quantum SPL Token-2022 on /launch or paste any Solana mint address above to inspect it on-chain.'
                : 'Connect your Solana wallet to sync your on-chain launches, paste a mint address above, or deploy a new token.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const pct = Math.min(100, Math.round((item.raisedSol / item.targetSol) * 100));
            return (
              <button
                key={item.fullMint || item.id}
                type="button"
                onClick={() => onSelectToken(item)}
                className="group text-left flex flex-col justify-between rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:border-black/25 cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className="h-12 w-12 shrink-0 rounded-xl flex items-center justify-center font-mono text-xs font-bold shadow-sm overflow-hidden"
                        style={{ backgroundColor: item.accentBg, color: item.accentFg }}
                      >
                        {item.imageDataUrl ? (
                          <img src={item.imageDataUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          item.initials
                        )}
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
                        {item.mcapUsd}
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
