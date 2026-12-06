import { useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { ArrowUpRight, Check, Copy, ImagePlus, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { saveLaunchedToken, type LaunchToken } from '../data/tokens';
import { launchSplToken2022 } from '../lib/solanaLaunch';
import type { SolanaCluster } from '../main';

type CurvePreset = 'standard' | 'steep' | 'flat';
type PqScheme = 'ML-DSA-65' | 'SLH-DSA-128f' | 'Hybrid-Ed25519-MLDSA';

const CURVE_PRESETS: Record<CurvePreset, { label: string; exp: number; defaultCap: string }> = {
  standard: { label: 'Standard (x²)', exp: 2, defaultCap: '85' },
  steep: { label: 'Steep (x³)', exp: 3, defaultCap: '120' },
  flat: { label: 'Linear (x¹.²)', exp: 1.2, defaultCap: '60' },
};

const PQ_STANDARDS: Record<PqScheme, string> = {
  'ML-DSA-65': 'NIST FIPS 204',
  'SLH-DSA-128f': 'NIST FIPS 205',
  'Hybrid-Ed25519-MLDSA': 'FIPS 204 + Ed25519',
};

interface LaunchPageProps {
  cluster: SolanaCluster;
  onChangeCluster: (cluster: SolanaCluster) => void;
  onTokenLaunched: (token: LaunchToken) => void;
}

export function LaunchPage({ cluster, onChangeCluster, onTokenLaunched }: LaunchPageProps) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { setVisible } = useWalletModal();

  const [name, setName] = useState('Lattice');
  const [ticker, setTicker] = useState('LAT');
  const [description, setDescription] = useState(
    'Post-quantum liquidity primitive secured by ML-DSA-65 lattice signatures on Solana.',
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [website, setWebsite] = useState('');
  const [twitter, setTwitter] = useState('');
  const [telegram, setTelegram] = useState('');
  const [supply, setSupply] = useState('1000000000');
  const [targetSol, setTargetSol] = useState('85');
  const [preset, setPreset] = useState<CurvePreset>('standard');
  const [pqScheme, setPqScheme] = useState<PqScheme>('ML-DSA-65');
  const [antiSnipe, setAntiSnipe] = useState(true);

  const [isDeploying, setIsDeploying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deployedToken, setDeployedToken] = useState<LaunchToken | null>(null);
  const [copied, setCopied] = useState(false);

  const cfg = CURVE_PRESETS[preset];
  const cleanTicker = `$${(ticker.trim() || 'TKN').toUpperCase()}`;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Build SVG curve preview points
  const width = 360;
  const height = 110;
  const padX = 16;
  const padY = 12;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const points: string[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = padX + t * usableW;
    const y = height - padY - Math.pow(t, cfg.exp) * usableH;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!wallet.connected || !wallet.publicKey) {
      setVisible(true);
      return;
    }

    setIsDeploying(true);
    try {
      const result = await launchSplToken2022(connection, wallet, {
        name: name.trim() || 'Untitled',
        symbol: cleanTicker,
        uri: website.trim() || 'https://porter.launchpad',
        supply: Number(supply) || 1_000_000_000,
        decimals: 6,
        pqScheme,
        graduationSol: Number(targetSol) || 85,
        revokeMintAuthority: true,
      });

      const shortMint = `${result.mintAddress.slice(0, 6)}...${result.mintAddress.slice(-4)}`;
      const newToken: LaunchToken = {
        id: result.mintAddress,
        mint: shortMint,
        fullMint: result.mintAddress,
        txSignature: result.signature,
        cluster,
        name: name.trim() || 'Untitled',
        ticker: cleanTicker,
        initials: (ticker.trim() || 'TKN').toUpperCase().slice(0, 4),
        accentBg: '#111214',
        accentFg: '#F5B700',
        imageDataUrl: imagePreview ?? undefined,
        description: description.trim() || 'Launched on Porter (SPL Token-2022).',
        age: 'just now',
        scheme: pqScheme,
        raisedSol: 0,
        targetSol: Number(targetSol) || 85,
        mcapUsd: '$0.0K',
        holders: 1,
        status: 'bonding',
        links: {
          web: website.trim() || undefined,
          x: twitter.trim() || undefined,
          tg: telegram.trim() || undefined,
        },
      };

      saveLaunchedToken(newToken);
      setDeployedToken(newToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transaction failed or was rejected.';
      setErrorMsg(msg);
    } finally {
      setIsDeploying(false);
    }
  };

  const linksObj: Record<string, string> = {};
  if (website.trim()) linksObj.website = website.trim();
  if (twitter.trim()) linksObj.x = twitter.trim();
  if (telegram.trim()) linksObj.telegram = telegram.trim();

  const payloadJson = JSON.stringify(
    {
      protocol: 'porter/pq-v1',
      standard: 'spl-token-2022',
      cluster,
      security: {
        scheme: pqScheme,
        nistStandard: PQ_STANDARDS[pqScheme],
        revokeMintAuthority: true,
      },
      token: {
        name: name.trim() || 'Untitled',
        symbol: cleanTicker,
        description: description.trim() || undefined,
        image: imageName ? `ipfs://${imageName}` : undefined,
        links: Object.keys(linksObj).length > 0 ? linksObj : undefined,
        supply: Number(supply) || 1_000_000_000,
      },
      curve: {
        preset,
        graduationSol: Number(targetSol) || 85,
      },
      antiSnipe: antiSnipe ? { slots: 12, maxWalletPct: 1.5 } : false,
    },
    null,
    2,
  );

  const handleCopy = () => {
    navigator.clipboard?.writeText(payloadJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const explorerTxUrl = deployedToken?.txSignature
    ? `https://explorer.solana.com/tx/${deployedToken.txSignature}${cluster === 'devnet' ? '?cluster=devnet' : ''}`
    : null;

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1
          data-intro
          className="font-display text-[clamp(2.2rem,5.5vw,4.2rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.96]"
        >
          L<span className="halftone-letter">a</span>unch a t<span className="halftone-letter">o</span>ken
        </h1>

        <p data-intro className="mx-auto max-w-lg text-sm text-[var(--muted)]">
          Zero-contract SPL Token-2022 deployment with embedded {pqScheme} metadata on Solana.
        </p>
      </div>

      {/* Main Launch Pad Surface */}
      <div
        data-intro
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-3xl border border-black/10 bg-[#ECEAE3]/85 p-5 sm:p-7 backdrop-blur-md shadow-xl shadow-black/5"
      >
        {/* Left: Token & Curve Form */}
        <form onSubmit={handleDeploy} className="lg:col-span-7 space-y-4">
          {/* Cluster Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-black/10 bg-[#F5F4F0] px-3.5 py-2">
            <span className="font-mono text-[11px] uppercase text-[var(--muted)]">
              Solana Network
            </span>
            <div className="flex items-center gap-1">
              {(['devnet', 'mainnet-beta'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => onChangeCluster(net)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition cursor-pointer ${
                    cluster === net
                      ? 'bg-[#111214] text-[#F5F4F0]'
                      : 'text-black/60 hover:text-black'
                  }`}
                >
                  {net === 'mainnet-beta' ? 'mainnet' : 'devnet'}
                </button>
              ))}
            </div>
          </div>

          {/* Image + Stacked Name/Ticker */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="shrink-0">
              <span className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                Token Image
              </span>
              <div className="relative h-32 w-32 rounded-2xl border border-dashed border-black/20 bg-[#F5F4F0] overflow-hidden flex items-center justify-center">
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Token preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => {
                        setImagePreview(null);
                        setImageName(null);
                      }}
                      className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-black cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <label className="flex h-full w-full flex-col items-center justify-center gap-1 text-black/50 hover:text-black cursor-pointer">
                    <ImagePlus className="h-5 w-5" />
                    <span className="font-mono text-[10px]">UPLOAD</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-3">
              <div>
                <label htmlFor="launch-name" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Token Name
                </label>
                <input
                  id="launch-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="launch-ticker" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                  Ticker
                </label>
                <input
                  id="launch-ticker"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().slice(0, 8))}
                  required
                  className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="launch-desc" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
              Description
            </label>
            <textarea
              id="launch-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this token about?"
              className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          {/* Social Links */}
          <div>
            <span className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
              Links (optional)
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://website"
                aria-label="Website URL"
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
              <input
                type="url"
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                placeholder="https://x.com/..."
                aria-label="X (Twitter) URL"
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
              <input
                type="url"
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="https://t.me/..."
                aria-label="Telegram URL"
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Supply & Target */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="launch-supply" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                Total Supply
              </label>
              <input
                id="launch-supply"
                value={supply}
                onChange={(e) => setSupply(e.target.value.replace(/\D/g, ''))}
                required
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label htmlFor="launch-cap" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                Graduation Target (SOL)
              </label>
              <input
                id="launch-cap"
                value={targetSol}
                onChange={(e) => setTargetSol(e.target.value.replace(/[^\d.]/g, ''))}
                required
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Curve Preset */}
          <div>
            <span className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-2">
              Bonding Curve Preset
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CURVE_PRESETS) as CurvePreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPreset(key);
                    setTargetSol(CURVE_PRESETS[key].defaultCap);
                  }}
                  className={`rounded-xl border px-3 py-2.5 font-mono text-xs font-medium transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                    preset === key
                      ? 'border-[#111214] bg-[#111214] text-[#F5F4F0]'
                      : 'border-black/10 bg-[#F5F4F0] text-black/70 hover:text-black'
                  }`}
                >
                  {CURVE_PRESETS[key].label}
                </button>
              ))}
            </div>
          </div>

          {/* PQ Signature Scheme & Anti-Snipe */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="launch-pq" className="block font-mono text-[11px] uppercase text-[var(--muted)] mb-1.5">
                PQ Signature Scheme
              </label>
              <select
                id="launch-pq"
                value={pqScheme}
                onChange={(e) => setPqScheme(e.target.value as PqScheme)}
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3 py-2.5 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              >
                <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204)</option>
                <option value="SLH-DSA-128f">SLH-DSA-128f (NIST FIPS 205)</option>
                <option value="Hybrid-Ed25519-MLDSA">Hybrid Ed25519 + ML-DSA-65</option>
              </select>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-black/10 bg-[#F5F4F0] px-3.5 py-2">
              <div>
                <div className="text-xs font-semibold text-[var(--ink)]">Anti-Snipe</div>
                <div className="text-[11px] text-[var(--muted)]">1.5% max / 12 slots</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={antiSnipe}
                onClick={() => setAntiSnipe((v) => !v)}
                className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${
                  antiSnipe
                    ? 'bg-[#111214] text-[#F5F4F0]'
                    : 'border border-black/15 bg-transparent text-black/55'
                }`}
              >
                {antiSnipe ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-600/30 bg-rose-500/10 px-3.5 py-2.5 font-mono text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isDeploying}
            className="w-full group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#111214] px-7 py-4 text-sm font-semibold text-[#F5F4F0] shadow-lg shadow-black/15 transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {isDeploying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing &amp; Confirming on {cluster}...</span>
              </>
            ) : wallet.connected ? (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Deploy {cleanTicker} on {cluster}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Connect Wallet to Deploy {cleanTicker}</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Token Card + Curve + Spec Preview */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-[#F5F4F0] p-5">
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-black/10 bg-[#ECEAE3]/60 p-3.5">
              <div className="h-12 w-12 shrink-0 rounded-xl border border-black/10 bg-[#111214] overflow-hidden flex items-center justify-center font-mono text-xs font-bold text-[#F5B700]">
                {imagePreview ? (
                  <img src={imagePreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  (ticker.trim() || 'TKN').slice(0, 4)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[var(--ink)] truncate">
                    {name.trim() || 'Untitled'}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#0047FF]">
                    {cleanTicker}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)] line-clamp-2">
                  {description.trim() || 'No description yet.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="font-semibold text-[var(--ink)]">CURVE PREVIEW</span>
              <span className="text-[#0047FF] font-semibold">{cleanTicker} • {targetSol || 85} SOL CAP</span>
            </div>

            <div className="rounded-xl border border-black/10 bg-[#ECEAE3]/60 p-3">
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible" aria-hidden="true">
                <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="rgba(17,18,20,0.16)" strokeWidth="1" />
                <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="rgba(17,18,20,0.16)" strokeWidth="1" />
                <polyline points={points.join(' ')} fill="none" stroke="#111214" strokeWidth="2.5" />
                <circle cx={width - padX} cy={padY} r="5" fill="#0047FF" />
              </svg>
            </div>

            <div className="rounded-xl border border-black/10 bg-[#111214] text-[#F5F4F0] overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
                <span className="font-mono text-[11px] text-white/65">launch-spec.json</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-mono text-[11px] text-white/80 transition-transform duration-150 hover:scale-105 hover:text-white cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre
                tabIndex={0}
                aria-label="Launch specification JSON"
                className="p-3.5 font-mono text-[11px] leading-relaxed text-[#E6E2D8] overflow-x-auto max-h-36"
              >
                <code>{payloadJson}</code>
              </pre>
            </div>
          </div>

          {deployedToken ? (
            <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3.5 font-mono text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" /> Minted on Solana ({cluster})
              </div>
              <div className="text-black/75 truncate">Mint: {deployedToken.fullMint}</div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onTokenLaunched(deployedToken)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#111214] px-3 py-1.5 text-[11px] font-semibold text-[#F5F4F0] cursor-pointer"
                >
                  Open Token Page <ArrowUpRight className="h-3 w-3" />
                </button>
                {explorerTxUrl && (
                  <a
                    href={explorerTxUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-emerald-900 text-[11px]"
                  >
                    View on Explorer ↗
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="font-mono text-[11px] text-[var(--muted)] flex items-center justify-between pt-1">
              <span>SPL TOKEN-2022</span>
              <span>FIXED SUPPLY (MINT REVOKED)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
