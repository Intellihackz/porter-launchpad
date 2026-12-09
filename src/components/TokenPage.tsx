import { useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
  Activity,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  Send,
} from 'lucide-react';
import type { LaunchToken } from '../data/tokens';
import {
  fetchTokenDetails,
  isValidSolanaAddress,
  type OnChainTokenDetails,
} from '../lib/solanaFetch';
import { tradePumpToken } from '../lib/pumpPortal';
import { LaunchAttestationCard } from './LaunchAttestationCard';
import { TokenChart } from './TokenChart';

interface TokenPageProps {
  token: LaunchToken;
  walletConnected: boolean;
  onConnect: () => void;
  onBackToExplore: () => void;
}

export function TokenPage({
  token,
  walletConnected,
  onConnect,
  onBackToExplore,
}: TokenPageProps) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('0.1');
  const [copiedMint, setCopiedMint] = useState(false);
  const [isTrading, setIsTrading] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [tradeSignature, setTradeSignature] = useState<string | null>(null);

  const [onChain, setOnChain] = useState<OnChainTokenDetails | null>(null);
  const [loadingChain, setLoadingChain] = useState(false);
  const [chainError, setChainError] = useState<string | null>(null);

  const mintTarget = token.fullMint || token.id;
  const hasRealMint = isValidSolanaAddress(mintTarget);
  const activeCluster = 'mainnet';
  const cleanAmount = Number(amount);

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
  const displayProtocol = token.scheme;
  const isPorterToken = token.scheme === 'Porter';
  const explorerMintUrl = hasRealMint
    ? `https://explorer.solana.com/address/${mintTarget}`
    : null;

  const handleCopyMint = () => {
    navigator.clipboard?.writeText(mintTarget);
    setCopiedMint(true);
    setTimeout(() => setCopiedMint(false), 1600);
  };

  const handleTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setTradeError(null);
    setTradeSignature(null);

    if (!hasRealMint) {
      setTradeError('A valid Solana mint address is required to trade.');
      return;
    }
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      setTradeError('Enter an amount greater than zero.');
      return;
    }
    if (!walletConnected || !wallet.publicKey) {
      onConnect();
      return;
    }

    setIsTrading(true);
    try {
      const signature = await tradePumpToken(connection, wallet, {
        mintAddress: mintTarget,
        side,
        amount: cleanAmount,
      });
      setTradeSignature(signature);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Trade failed or was rejected.');
    } finally {
      setIsTrading(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl space-y-4">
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
            {token.imageUrl || token.imageDataUrl ? (
              <img src={token.imageUrl || token.imageDataUrl} alt="" className="h-full w-full object-cover" />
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
              <span className="rounded-lg bg-[#111214] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#F5F4F0]">
                {displayProtocol}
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
                {copiedMint ? (
                  <Check className="h-3 w-3 text-emerald-700" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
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
          {token.links.discord && (
            <a
              href={token.links.discord}
              target="_blank"
              rel="noreferrer"
              aria-label="Token Discord"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-[#ECEAE3]/85 text-black/70 hover:text-black"
            >
              <MessageCircle className="h-4 w-4" />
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

      {token.pqAttestation && (
        <LaunchAttestationCard
          attestation={token.pqAttestation}
          mintAddress={mintTarget}
          transactionSignature={token.txSignature}
        />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <section className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-[var(--ink)]">
              <Activity className="h-4 w-4 text-emerald-700" />
              {isPorterToken ? 'PORTER MARKET' : 'TOKEN MARKET'}
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              Buy with SOL or sell your tokens with live market activity and on-chain mint details.
            </p>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Market data is fetched live and may not be available for every mint.
            </p>
            {hasRealMint && <TokenChart mint={mintTarget} />}
            {token.description && (
              <p className="mt-2 text-sm text-[var(--muted)]">{token.description}</p>
            )}
          </section>

          <section className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-4 backdrop-blur-md space-y-2.5">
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
                <div className="py-3 text-[var(--muted)]">
                  No recent transactions found for this mint.
                </div>
              ) : (
                onChain.recentTxs.map((tx) => (
                  <div key={tx.signature} className="flex items-center justify-between gap-2 py-2">
                    <a
                      href={`https://explorer.solana.com/tx/${tx.signature}`}
                      target="_blank"
                      rel="noreferrer"
                      className="max-w-[200px] truncate text-[#0047FF] hover:underline sm:max-w-xs"
                    >
                      {tx.signature.slice(0, 10)}...{tx.signature.slice(-8)}
                    </a>
                    <span className="text-[var(--muted)]">slot {tx.slot}</span>
                    <span className={tx.err ? 'text-rose-700' : 'font-semibold text-emerald-700'}>
                      {tx.err ? 'FAILED' : 'CONFIRMED'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={handleTrade}
            className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-5 backdrop-blur-md space-y-4 shadow-lg shadow-black/5"
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/10 bg-[#F5F4F0] p-1">
              {(['buy', 'sell'] as const).map((tradeSide) => (
                <button
                  key={tradeSide}
                  type="button"
                  onClick={() => {
                    setSide(tradeSide);
                    setAmount(tradeSide === 'buy' ? '0.1' : '1000');
                    setTradeError(null);
                  }}
                  className={`rounded-lg py-2 font-mono text-xs font-semibold uppercase transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                    side === tradeSide
                      ? 'bg-[#111214] text-[#F5F4F0]'
                      : 'text-black/60 hover:text-black'
                  }`}
                >
                  {tradeSide}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="trade-amount" className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
                {side === 'buy' ? 'Amount (SOL)' : `Amount (${displayTicker.replace(/^\$/, '')})`}
              </label>
              <input
                id="trade-amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-base font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {(side === 'buy' ? ['0.1', '0.5', '1', '5'] : ['100', '1000', '10000', '100000']).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(preset)}
                      className="rounded-lg border border-black/10 bg-[#F5F4F0] py-1.5 font-mono text-[11px] text-black/70 hover:text-black cursor-pointer"
                    >
                      {preset}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-xl border border-black/10 bg-[#F5F4F0] p-3 font-mono text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Route</span>
                <span className="font-semibold text-[var(--ink)]">Automatic</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Slippage</span>
                <span className="font-semibold text-[var(--ink)]">10% max</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Priority fee</span>
                <span className="font-semibold text-[var(--ink)]">0.00005 SOL</span>
              </div>
              <div className="text-[10px] leading-relaxed text-[var(--muted)]">
                0.5% service fee per trade, plus Solana network fees.
              </div>
            </div>

            {tradeError && (
              <div role="alert" className="rounded-lg bg-rose-500/10 p-2.5 font-mono text-[11px] text-rose-800">
                {tradeError}
              </div>
            )}
            {tradeSignature && (
              <div className="rounded-lg bg-emerald-500/10 p-2.5 font-mono text-[11px] text-emerald-900">
                Trade confirmed.{' '}
                <a
                  href={`https://explorer.solana.com/tx/${tradeSignature}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  View transaction
                </a>
              </div>
            )}

            <button
              type="submit"
              disabled={isTrading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#111214] py-3.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isTrading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirming trade...
                </>
              ) : walletConnected ? (
                `${side === 'buy' ? 'Buy' : 'Sell'} ${displayTicker}`
              ) : (
                'Connect wallet to trade'
              )}
            </button>
          </form>

          <section className="rounded-2xl border border-black/10 bg-[#ECEAE3]/85 p-4 font-mono text-xs space-y-3">
            <div className="font-semibold text-[var(--ink)]">ON-CHAIN TOKEN DETAILS</div>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Total supply</span>
                <span className="text-right font-semibold text-[var(--ink)]">
                  {onChain?.supplyFormatted || (loadingChain ? 'Loading...' : 'Unavailable')}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Decimals</span>
                <span className="font-semibold text-[var(--ink)]">
                  {onChain?.decimals ?? '—'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Mint authority</span>
                <span className="text-right font-semibold text-[var(--ink)]">
                  {onChain
                    ? onChain.mintAuthority
                      ? `${onChain.mintAuthority.slice(0, 4)}...${onChain.mintAuthority.slice(-4)}`
                      : 'Revoked'
                    : 'Unavailable'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
