import { useEffect, useState } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { ArrowLeft, Check, Copy, ExternalLink, Globe, Loader2, Send, ShieldCheck } from 'lucide-react';
import type { LaunchToken } from '../data/tokens';
import {
  fetchTokenDetails,
  isValidSolanaAddress,
  type OnChainTokenDetails,
} from '../lib/solanaFetch';
import type { SolanaCluster } from '../main';

interface TokenPageProps {
  token: LaunchToken;
  cluster: SolanaCluster;
  walletConnected: boolean;
  onConnect: () => void;
  onBackToExplore: () => void;
}

interface Candle {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

const CANDLE_SERIES: Record<'1m' | '5m' | '15m' | '1H', Candle[]> = {
  '1m': [
    { t: '10:15', o: 0.000018, h: 0.000021, l: 0.000017, c: 0.00002, v: 2.1 },
    { t: '10:16', o: 0.00002, h: 0.000024, l: 0.000019, c: 0.000023, v: 3.4 },
    { t: '10:17', o: 0.000023, h: 0.000024, l: 0.000021, c: 0.000022, v: 1.8 },
    { t: '10:18', o: 0.000022, h: 0.000027, l: 0.000021, c: 0.000026, v: 4.5 },
    { t: '10:19', o: 0.000026, h: 0.000029, l: 0.000025, c: 0.000028, v: 3.9 },
    { t: '10:20', o: 0.000028, h: 0.00003, l: 0.000024, c: 0.000025, v: 2.7 },
    { t: '10:21', o: 0.000025, h: 0.000031, l: 0.000025, c: 0.00003, v: 5.2 },
    { t: '10:22', o: 0.00003, h: 0.000035, l: 0.000029, c: 0.000034, v: 6.1 },
    { t: '10:23', o: 0.000034, h: 0.000036, l: 0.000031, c: 0.000032, v: 2.9 },
    { t: '10:24', o: 0.000032, h: 0.000038, l: 0.000032, c: 0.000037, v: 5.8 },
    { t: '10:25', o: 0.000037, h: 0.000041, l: 0.000036, c: 0.00004, v: 6.7 },
    { t: '10:26', o: 0.00004, h: 0.000044, l: 0.000038, c: 0.000043, v: 7.4 },
    { t: '10:27', o: 0.000043, h: 0.000045, l: 0.000039, c: 0.000041, v: 3.3 },
    { t: '10:28', o: 0.000041, h: 0.000047, l: 0.000041, c: 0.000046, v: 6.9 },
    { t: '10:29', o: 0.000046, h: 0.000049, l: 0.000044, c: 0.000048, v: 5.4 },
    { t: '10:30', o: 0.000048, h: 0.000052, l: 0.000047, c: 0.000051, v: 8.1 },
  ],
  '5m': [
    { t: '09:30', o: 0.000012, h: 0.000016, l: 0.000011, c: 0.000015, v: 8.2 },
    { t: '09:35', o: 0.000015, h: 0.00002, l: 0.000014, c: 0.000019, v: 11.4 },
    { t: '09:40', o: 0.000019, h: 0.000022, l: 0.000017, c: 0.000018, v: 6.9 },
    { t: '09:45', o: 0.000018, h: 0.000025, l: 0.000018, c: 0.000024, v: 13.5 },
    { t: '09:50', o: 0.000024, h: 0.000028, l: 0.000022, c: 0.000027, v: 9.8 },
    { t: '09:55', o: 0.000027, h: 0.000031, l: 0.000025, c: 0.000029, v: 12.1 },
    { t: '10:00', o: 0.000029, h: 0.000036, l: 0.000028, c: 0.000035, v: 16.4 },
    { t: '10:05', o: 0.000035, h: 0.000039, l: 0.000033, c: 0.000034, v: 8.7 },
    { t: '10:10', o: 0.000034, h: 0.000043, l: 0.000034, c: 0.000042, v: 18.2 },
    { t: '10:15', o: 0.000042, h: 0.000046, l: 0.000039, c: 0.000044, v: 14.0 },
    { t: '10:20', o: 0.000044, h: 0.000049, l: 0.000042, c: 0.000047, v: 15.6 },
    { t: '10:25', o: 0.000047, h: 0.000053, l: 0.000046, c: 0.000051, v: 19.3 },
  ],
  '15m': [
    { t: '08:30', o: 0.000009, h: 0.000014, l: 0.000009, c: 0.000013, v: 18.0 },
    { t: '08:45', o: 0.000013, h: 0.000019, l: 0.000012, c: 0.000018, v: 24.5 },
    { t: '09:00', o: 0.000018, h: 0.000024, l: 0.000017, c: 0.000021, v: 19.2 },
    { t: '09:15', o: 0.000021, h: 0.000029, l: 0.00002, c: 0.000028, v: 31.4 },
    { t: '09:30', o: 0.000028, h: 0.000035, l: 0.000026, c: 0.000033, v: 27.8 },
    { t: '09:45', o: 0.000033, h: 0.000042, l: 0.000032, c: 0.00004, v: 35.1 },
    { t: '10:00', o: 0.00004, h: 0.000048, l: 0.000038, c: 0.000046, v: 41.2 },
    { t: '10:15', o: 0.000046, h: 0.000053, l: 0.000044, c: 0.000051, v: 38.6 },
  ],
  '1H': [
    { t: '06:00', o: 0.000008, h: 0.000016, l: 0.000008, c: 0.000015, v: 44.0 },
    { t: '07:00', o: 0.000015, h: 0.000026, l: 0.000014, c: 0.000024, v: 62.5 },
    { t: '08:00', o: 0.000024, h: 0.000034, l: 0.000021, c: 0.000031, v: 58.1 },
    { t: '09:00', o: 0.000031, h: 0.000045, l: 0.00003, c: 0.000043, v: 84.3 },
    { t: '10:00', o: 0.000043, h: 0.000053, l: 0.000041, c: 0.000051, v: 92.7 },
  ],
};

export function TokenPage({
  token,
  cluster,
  walletConnected,
  onConnect,
  onBackToExplore,
}: TokenPageProps) {
  const { connection } = useConnection();
  const [timeframe, setTimeframe] = useState<'1m' | '5m' | '15m' | '1H'>('1m');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('0.5');
  const [raisedSol, setRaisedSol] = useState(token.raisedSol);
  const [copiedMint, setCopiedMint] = useState(false);
  const [lastOrder, setLastOrder] = useState<string | null>(null);

  const [onChain, setOnChain] = useState<OnChainTokenDetails | null>(null);
  const [loadingChain, setLoadingChain] = useState(false);
  const [chainError, setChainError] = useState<string | null>(null);

  const mintTarget = token.fullMint || token.id;
  const hasRealMint = isValidSolanaAddress(mintTarget);

  useEffect(() => {
    let cancelled = false;
    if (!hasRealMint) {
      setOnChain(null);
      setChainError(null);
      return;
    }

    setLoadingChain(true);
    setChainError(null);
    fetchTokenDetails(connection, mintTarget)
      .then((details) => {
        if (!cancelled) setOnChain(details);
      })
      .catch((err) => {
        if (!cancelled) {
          setChainError(err instanceof Error ? err.message : 'Failed to fetch mint from RPC');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingChain(false);
      });

    return () => {
      cancelled = true;
    };
  }, [connection, mintTarget, hasRealMint]);

  const displayName = onChain?.name || token.name;
  const displayTicker = onChain?.symbol || token.ticker;
  const displayScheme = onChain?.pqScheme || token.scheme;
  const displayTargetSol = onChain?.graduationSol || token.targetSol;

  const candles = CANDLE_SERIES[timeframe];
  const activeCandle = hoveredIdx !== null ? candles[hoveredIdx] : candles[candles.length - 1];
  const pct = Math.min(100, Math.round((raisedSol / displayTargetSol) * 100));
  const numericAmt = Math.max(0, Number(amount) || 0);
  const estTokens = Math.round(numericAmt * 208_400);

  // Chart dimensions
  const chartW = 640;
  const chartH = 260;
  const priceH = 195;
  const padL = 12;
  const padR = 70;
  const padT = 14;
  const usableW = chartW - padL - padR;

  const minLow = Math.min(...candles.map((c) => c.l));
  const maxHigh = Math.max(...candles.map((c) => c.h));
  const range = Math.max(0.000001, maxHigh - minLow);
  const maxVol = Math.max(...candles.map((c) => c.v));

  const yForPrice = (p: number) => padT + (1 - (p - minLow) / range) * (priceH - padT - 10);
  const stepX = usableW / candles.length;
  const candleW = Math.max(8, Math.min(24, stepX * 0.58));
  const lastPrice = candles[candles.length - 1].c;
  const lastPriceY = yForPrice(lastPrice);

  const handleCopyMint = () => {
    navigator.clipboard?.writeText(mintTarget);
    setCopiedMint(true);
    setTimeout(() => setCopiedMint(false), 1600);
  };

  const handleTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletConnected) {
      onConnect();
      return;
    }
    if (numericAmt <= 0) return;
    if (side === 'buy') {
      setRaisedSol((prev) => Math.min(displayTargetSol, Number((prev + numericAmt).toFixed(2))));
      setLastOrder(`Bought ~${estTokens.toLocaleString()} ${displayTicker} for ${numericAmt} SOL`);
    } else {
      setRaisedSol((prev) => Math.max(0, Number((prev - numericAmt).toFixed(2))));
      setLastOrder(`Sold ~${estTokens.toLocaleString()} ${displayTicker} for ${numericAmt} SOL`);
    }
  };

  const activeCluster = token.cluster || cluster;
  const explorerMintUrl = hasRealMint
    ? `https://explorer.solana.com/address/${mintTarget}${activeCluster === 'devnet' ? '?cluster=devnet' : ''}`
    : null;

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl space-y-4">
      {/* Compact Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToExplore}
            aria-label="Back to Explore"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-[#ECEAE3]/85 text-black/70 transition-transform duration-150 hover:-translate-x-0.5 hover:text-black cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div
            className="h-12 w-12 shrink-0 rounded-xl flex items-center justify-center font-mono text-xs font-bold shadow-sm overflow-hidden"
            style={{ backgroundColor: token.accentBg, color: token.accentFg }}
          >
            {token.imageDataUrl ? (
              <img src={token.imageDataUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              displayTicker.replace(/^\$/, '').slice(0, 4)
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">
                {displayName}
              </h1>
              <span className="font-mono text-sm font-semibold text-[#0047FF]">
                {displayTicker}
              </span>
              <span
                className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  pct >= 100
                    ? 'bg-emerald-600/15 text-emerald-800'
                    : 'bg-[#111214] text-[#F5F4F0]'
                }`}
              >
                {pct >= 100 ? 'graduated' : 'bonding'}
              </span>
              {loadingChain && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                  <Loader2 className="h-3 w-3 animate-spin" /> syncing RPC
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-[var(--muted)]">
              <button
                type="button"
                onClick={handleCopyMint}
                className="inline-flex items-center gap-1 py-1 transition-transform duration-150 hover:scale-105 hover:text-black cursor-pointer"
              >
                {hasRealMint ? `${mintTarget.slice(0, 6)}...${mintTarget.slice(-4)}` : token.mint}
                {copiedMint ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
              </button>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-black/75">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                {displayScheme}
              </span>
              {explorerMintUrl && (
                <>
                  <span>•</span>
                  <a
                    href={explorerMintUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0047FF] hover:underline"
                  >
                    Explorer <ExternalLink className="h-3 w-3" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {token.links.web && (
            <a
              href={token.links.web}
              target="_blank"
              rel="noreferrer"
              aria-label="Token website"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-[#ECEAE3]/85 text-black/70 hover:text-black"
            >
              <Globe className="h-4 w-4" />
            </a>
          )}
          {token.links.x && (
            <a
              href={token.links.x}
              target="_blank"
              rel="noreferrer"
              aria-label="X profile"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-[#ECEAE3]/85 text-black/70 hover:text-black text-xs font-bold"
            >
              <span aria-hidden="true">𝕏</span>
            </a>
          )}
          {token.links.tg && (
            <a
              href={token.links.tg}
              target="_blank"
              rel="noreferrer"
              aria-label="Token Telegram"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-[#ECEAE3]/85 text-black/70 hover:text-black"
            >
              <Send className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>

      {chainError && (
        <div className="rounded-xl border border-amber-600/30 bg-amber-500/10 px-4 py-2.5 font-mono text-xs text-amber-900">
          RPC lookup note ({activeCluster}): {chainError}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Candlestick Chart + On-Chain Transactions */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-4 backdrop-blur-md space-y-3">
            {/* OHLC + Timeframe Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-2.5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <span className="font-bold text-[var(--ink)]">{displayTicker}/SOL</span>
                <span className="text-[var(--muted)]">
                  O <strong className="text-[var(--ink)]">{activeCandle.o.toFixed(6)}</strong>
                </span>
                <span className="text-[var(--muted)]">
                  H <strong className="text-emerald-700">{activeCandle.h.toFixed(6)}</strong>
                </span>
                <span className="text-[var(--muted)]">
                  L <strong className="text-rose-700">{activeCandle.l.toFixed(6)}</strong>
                </span>
                <span className="text-[var(--muted)]">
                  C <strong className="text-[var(--ink)]">{activeCandle.c.toFixed(6)}</strong>
                </span>
                <span className="text-[var(--muted)]">
                  Vol <strong className="text-[#0047FF]">{activeCandle.v.toFixed(1)} SOL</strong>
                </span>
              </div>

              <div className="flex items-center gap-1">
                {(['1m', '5m', '15m', '1H'] as const).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => {
                      setTimeframe(tf);
                      setHoveredIdx(null);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                      timeframe === tf
                        ? 'bg-[#111214] text-[#F5F4F0]'
                        : 'text-black/60 hover:text-black'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Candlestick + Volume SVG */}
            <div className="rounded-xl border border-black/10 bg-[#F5F4F0] p-2">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-64 sm:h-72 select-none"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const p = minLow + frac * range;
                  const y = yForPrice(p);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke="rgba(17,18,20,0.07)"
                        strokeWidth="1"
                      />
                      <text
                        x={chartW - padR + 6}
                        y={y + 3}
                        fill="#575B62"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {p.toFixed(6)}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={padL}
                  y1={lastPriceY}
                  x2={chartW - padR}
                  y2={lastPriceY}
                  stroke="#0047FF"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <rect
                  x={chartW - padR + 2}
                  y={lastPriceY - 9}
                  width="64"
                  height="18"
                  rx="3"
                  fill="#0047FF"
                />
                <text
                  x={chartW - padR + 34}
                  y={lastPriceY + 3.5}
                  textAnchor="middle"
                  fill="#F5F4F0"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {lastPrice.toFixed(6)}
                </text>

                {candles.map((c, i) => {
                  const cx = padL + i * stepX + stepX / 2;
                  const isUp = c.c >= c.o;
                  const color = isUp ? '#059669' : '#DC2626';
                  const yHigh = yForPrice(c.h);
                  const yLow = yForPrice(c.l);
                  const yOpen = yForPrice(c.o);
                  const yClose = yForPrice(c.c);
                  const bodyTop = Math.min(yOpen, yClose);
                  const bodyH = Math.max(2, Math.abs(yOpen - yClose));

                  const volH = (c.v / maxVol) * 42;
                  const volY = chartH - 18 - volH;

                  return (
                    <g
                      key={c.t}
                      onMouseEnter={() => setHoveredIdx(i)}
                      className="cursor-crosshair"
                    >
                      {hoveredIdx === i && (
                        <line
                          x1={cx}
                          y1={padT}
                          x2={cx}
                          y2={chartH - 18}
                          stroke="rgba(17,18,20,0.22)"
                          strokeDasharray="3 3"
                        />
                      )}
                      <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.5" />
                      <rect
                        x={cx - candleW / 2}
                        y={bodyTop}
                        width={candleW}
                        height={bodyH}
                        rx="1.5"
                        fill={color}
                      />
                      <rect
                        x={cx - candleW / 2}
                        y={volY}
                        width={candleW}
                        height={volH}
                        rx="1"
                        fill={color}
                        fillOpacity="0.28"
                      />
                      {i % 3 === 0 && (
                        <text
                          x={cx}
                          y={chartH - 4}
                          textAnchor="middle"
                          fill="#575B62"
                          fontSize="9.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {c.t}
                        </text>
                      )}
                      <rect
                        x={cx - stepX / 2}
                        y={0}
                        width={stepX}
                        height={chartH}
                        fill="transparent"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
              {token.description}
            </p>
          </div>

          {/* Real On-Chain Transactions */}
          <div className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-4 backdrop-blur-md space-y-2.5">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-semibold text-[var(--ink)]">
                ON-CHAIN ACTIVITY ({activeCluster})
              </span>
              <span className="text-[var(--muted)]">
                {onChain ? `${onChain.recentTxs.length} recent txs` : 'waiting for RPC'}
              </span>
            </div>

            <div className="divide-y divide-black/10 border-t border-black/10 font-mono text-xs">
              {loadingChain ? (
                <div className="py-3 text-[var(--muted)]">Fetching transactions from Solana...</div>
              ) : !onChain || onChain.recentTxs.length === 0 ? (
                <div className="py-3 text-[var(--muted)]">No on-chain transactions found for this mint.</div>
              ) : (
                onChain.recentTxs.map((tx) => (
                  <div key={tx.signature} className="py-2 flex items-center justify-between gap-2">
                    <a
                      href={`https://explorer.solana.com/tx/${tx.signature}${activeCluster === 'devnet' ? '?cluster=devnet' : ''}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0047FF] hover:underline truncate max-w-[200px] sm:max-w-xs"
                    >
                      {tx.signature.slice(0, 10)}...{tx.signature.slice(-8)}
                    </a>
                    <span className="text-[var(--muted)]">slot {tx.slot}</span>
                    <span className={tx.err ? 'text-rose-700' : 'text-emerald-700 font-semibold'}>
                      {tx.err ? 'FAILED' : 'CONFIRMED'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Swap + On-Chain Mint Specs */}
        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={handleTrade}
            className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md space-y-4 shadow-lg shadow-black/5"
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/10 bg-[#F5F4F0] p-1">
              <button
                type="button"
                onClick={() => setSide('buy')}
                className={`rounded-lg py-2 font-mono text-xs font-semibold uppercase transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                  side === 'buy'
                    ? 'bg-[#111214] text-[#F5F4F0]'
                    : 'text-black/60 hover:text-black'
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => setSide('sell')}
                className={`rounded-lg py-2 font-mono text-xs font-semibold uppercase transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                  side === 'sell'
                    ? 'bg-[#111214] text-[#F5F4F0]'
                    : 'text-black/60 hover:text-black'
                }`}
              >
                Sell
              </button>
            </div>

            <div>
              <label htmlFor="swap-sol" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                Amount (SOL)
              </label>
              <input
                id="swap-sol"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-base font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {['0.1', '0.5', '1', '5'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className="rounded-lg border border-black/10 bg-[#F5F4F0] py-1.5 font-mono text-[11px] text-black/70 hover:text-black cursor-pointer"
                  >
                    {preset} SOL
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-black/10 bg-[#F5F4F0] p-3 font-mono text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Est. Output</span>
                <span className="font-semibold text-[var(--ink)]">
                  {estTokens.toLocaleString()} {displayTicker}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Auth</span>
                <span className="text-emerald-700 font-medium">{displayScheme}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#111214] py-3.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              {walletConnected
                ? `${side === 'buy' ? 'Buy' : 'Sell'} ${displayTicker}`
                : 'Connect Wallet to Trade'}
            </button>

            {lastOrder && (
              <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3 font-mono text-[11px] text-emerald-900">
                {lastOrder}
              </div>
            )}
          </form>

          {/* Bonding Curve + On-Chain Mint Specs */}
          <div className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-4 font-mono text-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--ink)]">
                {onChain ? 'ON-CHAIN MINT SPECS' : 'BONDING PROGRESS'}
              </span>
              <span className="font-bold text-[#0047FF]">{pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10">
              <div
                className={`h-full transition-all ${pct >= 100 ? 'bg-emerald-600' : 'bg-[#0047FF]'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="space-y-1.5 pt-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Reserve</span>
                <span className="font-semibold text-[var(--ink)]">
                  {raisedSol.toFixed(1)} / {displayTargetSol} SOL
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Total Supply</span>
                <span className="font-semibold text-[var(--ink)]">
                  {onChain ? onChain.supplyFormatted : '1,000,000,000'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Mint Authority</span>
                <span className="font-semibold text-emerald-800">
                  {onChain
                    ? onChain.mintAuthority
                      ? `${onChain.mintAuthority.slice(0, 4)}...${onChain.mintAuthority.slice(-4)}`
                      : 'Revoked (Fixed)'
                    : 'Revoked'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Decimals</span>
                <span className="font-semibold text-[var(--ink)]">
                  {onChain ? onChain.decimals : 6}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
