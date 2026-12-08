import { useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { ArrowUpRight, ImagePlus, Loader2, Rocket, X } from 'lucide-react';
import { saveLaunchedToken, type LaunchToken } from '../data/tokens';
import { launchPumpToken } from '../lib/pumpPortal';
import {
  createMetadataDraft,
  deleteMetadataDraft,
  registerLaunch,
} from '../lib/porterRegistry';
import type { SolanaCluster } from '../main';

interface LaunchPageProps {
  cluster: SolanaCluster;
  onTokenLaunched: (token: LaunchToken) => void;
}

export function LaunchPage({ cluster, onTokenLaunched }: LaunchPageProps) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { setVisible } = useWalletModal();

  const [name, setName] = useState('');
  const [ticker, setTicker] = useState('');
  const [description, setDescription] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [website, setWebsite] = useState('');
  const [twitter, setTwitter] = useState('');
  const [telegram, setTelegram] = useState('');
  const [discord, setDiscord] = useState('');
  const [initialBuySol, setInitialBuySol] = useState('0');
  const [isDeploying, setIsDeploying] = useState(false);
  const [isRetryingRegistry, setIsRetryingRegistry] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registryWarning, setRegistryWarning] = useState<string | null>(null);
  const [deployedToken, setDeployedToken] = useState<LaunchToken | null>(null);
  const [deployedMetadataId, setDeployedMetadataId] = useState<string | null>(null);
  const [deployedCreator, setDeployedCreator] = useState<string | null>(null);

  const cleanTicker = ticker.trim().replace(/^\$/, '').toUpperCase();
  const explorerTxUrl = deployedToken?.txSignature
    ? `https://explorer.solana.com/tx/${deployedToken.txSignature}`
    : null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Choose an image under 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRegistryWarning(null);

    if (!imagePreview) {
      setErrorMsg('Upload an image for your token.');
      return;
    }

    const firstBuy = Number(initialBuySol);
    if (!Number.isFinite(firstBuy) || firstBuy < 0) {
      setErrorMsg('Initial buy must be zero or a positive SOL amount.');
      return;
    }

    if (!wallet.connected || !wallet.publicKey) {
      setVisible(true);
      return;
    }

    setIsDeploying(true);
    let metadataId: string | null = null;
    let launchConfirmed = false;
    try {
      const metadata = await createMetadataDraft({
        creator: wallet.publicKey.toBase58(),
        name: name.trim(),
        symbol: cleanTicker,
        description: description.trim(),
        imageDataUrl: imagePreview,
        website: website.trim() || undefined,
        x: twitter.trim() || undefined,
        telegram: telegram.trim() || undefined,
        discord: discord.trim() || undefined,
      });
      metadataId = metadata.metadataId;

      const result = await launchPumpToken(connection, wallet, {
        name: name.trim(),
        symbol: cleanTicker,
        uri: metadata.metadataUri,
        initialBuySol: firstBuy,
      });
      launchConfirmed = true;

      const newToken: LaunchToken = {
        id: result.mintAddress,
        mint: `${result.mintAddress.slice(0, 6)}...${result.mintAddress.slice(-4)}`,
        fullMint: result.mintAddress,
        txSignature: result.signature,
        creatorAddress: wallet.publicKey.toBase58(),
        cluster,
        name: name.trim(),
        ticker: `$${cleanTicker}`,
        initials: cleanTicker.slice(0, 4),
        accentBg: '#111214',
        accentFg: '#F5B700',
        imageDataUrl: imagePreview ?? undefined,
        description: description.trim() || 'Launched with Porter on Solana.',
        age: 'just now',
        scheme: 'Porter',
        status: 'bonding',
        links: {
          web: website.trim() || undefined,
          x: twitter.trim() || undefined,
          tg: telegram.trim() || undefined,
          discord: discord.trim() || undefined,
        },
      };

      saveLaunchedToken(newToken);
      setDeployedToken(newToken);
      setDeployedMetadataId(metadata.metadataId);
      setDeployedCreator(wallet.publicKey.toBase58());

      try {
        await registerLaunch({
          metadataId: metadata.metadataId,
          mint: result.mintAddress,
          creator: wallet.publicKey.toBase58(),
          signature: result.signature,
        });
      } catch (err) {
        setRegistryWarning(
          err instanceof Error
            ? err.message
            : 'Token launched, but it could not be added to the Porter registry.',
        );
      }
    } catch (err) {
      if (metadataId && !launchConfirmed) {
        try {
          await deleteMetadataDraft(metadataId);
        } catch (cleanupError) {
          console.error('Could not remove unused metadata draft.', cleanupError);
        }
      }
      setErrorMsg(err instanceof Error ? err.message : 'Transaction failed or was rejected.');
    } finally {
      setIsDeploying(false);
    }
  };

  const retryRegistrySave = async () => {
    if (!deployedToken?.fullMint || !deployedToken.txSignature || !deployedMetadataId || !deployedCreator) {
      setRegistryWarning('Launch details are incomplete; refresh and inspect the transaction before retrying.');
      return;
    }

    setIsRetryingRegistry(true);
    try {
      await registerLaunch({
        metadataId: deployedMetadataId,
        mint: deployedToken.fullMint,
        creator: deployedCreator,
        signature: deployedToken.txSignature,
      });
      setRegistryWarning(null);
    } catch (err) {
      setRegistryWarning(
        err instanceof Error
          ? err.message
          : 'Token launched, but it could not be added to the Porter registry.',
      );
    } finally {
      setIsRetryingRegistry(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-6">
      <div className="text-center space-y-2">
        <h1
          data-intro
          className="font-display text-[clamp(2.2rem,5.5vw,4.2rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.96]"
        >
          Launch with Porter
        </h1>
        <p data-intro className="mx-auto max-w-xl text-sm text-[var(--muted)]">
          Building toward a quantum-safe future. Launch on Solana today.
        </p>
      </div>

      <div
        data-intro
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-3xl border border-black/10 bg-[#ECEAE3]/85 p-5 sm:p-7 backdrop-blur-md shadow-xl shadow-black/5"
      >
        <form onSubmit={handleDeploy} className="lg:col-span-7 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="shrink-0">
              <span className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
                Image
              </span>
              <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-black/20 bg-[#F5F4F0]">
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Token image preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => setImagePreview(null)}
                      className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-black"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 text-black/50 hover:text-black">
                    <ImagePlus className="h-5 w-5" />
                    <span className="font-mono text-[10px]">UPLOAD</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3">
              <div>
                <label htmlFor="launch-name" className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
                  Token name
                </label>
                <input
                  id="launch-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={32}
                  required
                  className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="launch-ticker" className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
                  Ticker
                </label>
                <input
                  id="launch-ticker"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.replace(/^\$/, '').toUpperCase().slice(0, 10))}
                  maxLength={10}
                  required
                  className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="launch-description" className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
              Description
            </label>
            <textarea
              id="launch-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this token about?"
              className="w-full resize-none rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
              Links (optional)
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
              <input
                type="url"
                value={discord}
                onChange={(e) => setDiscord(e.target.value)}
                placeholder="https://discord.gg/..."
                aria-label="Discord URL"
                className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              Porter hosts your image and token metadata when you launch.
            </p>
          </div>

          <div>
            <label htmlFor="initial-buy" className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
              Initial buy (SOL) · optional
            </label>
            <input
              id="initial-buy"
              type="number"
              min="0"
              step="any"
              value={initialBuySol}
              onChange={(e) => setInitialBuySol(e.target.value)}
              className="w-full rounded-xl border border-black/12 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
            <p className="mt-1.5 text-xs text-[var(--muted)]">Set to 0 to skip.</p>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-xl border border-rose-600/30 bg-rose-500/10 px-3.5 py-2.5 font-mono text-xs text-rose-800">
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
                <span>Building, signing & confirming...</span>
              </>
            ) : wallet.connected ? (
              <>
                <ArrowUpRight className="h-4 w-4" />
                <span>Launch {cleanTicker ? `$${cleanTicker}` : 'token'}</span>
              </>
            ) : (
              <>
                <ArrowUpRight className="h-4 w-4" />
                <span>Connect wallet to create</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-[#F5F4F0] p-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-[#ECEAE3]/60 p-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-[#111214] font-mono text-xs font-bold text-[#F5B700]">
                {imagePreview ? (
                  <img src={imagePreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  cleanTicker.slice(0, 4) || 'TOKEN'
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate font-bold text-sm text-[var(--ink)]">
                  {name.trim() || 'Your token name'}
                </div>
                <div className="font-mono text-xs font-semibold text-[#0047FF]">
                  {cleanTicker ? `$${cleanTicker}` : '$TICKER'}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
                  {description.trim() || 'Your token description'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-black/10 bg-[#ECEAE3]/60 p-4">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase text-[var(--ink)]">
                <Rocket className="h-4 w-4 text-[#0047FF]" />
                THE QUANTUM ROADMAP
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                ML-DSA signing is in development. Today, your Solana wallet signs each transaction.
              </p>
            </div>

            <div className="rounded-xl border border-amber-600/20 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-950">
              Mainnet transactions use real SOL. Review each wallet prompt before confirming.
            </div>
          </div>

          {deployedToken ? (
            <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3.5 font-mono text-xs space-y-2">
              <div className="font-semibold text-emerald-800">Token created and confirmed</div>
              <div className="break-all text-black/75">{deployedToken.fullMint}</div>
              {registryWarning ? (
                <div role="status" className="rounded-lg border border-amber-700/20 bg-amber-500/10 p-2 text-amber-950">
                  <p>{registryWarning}</p>
                  <button
                    type="button"
                    onClick={retryRegistrySave}
                    disabled={isRetryingRegistry}
                    className="mt-2 inline-flex items-center gap-1 font-semibold underline disabled:opacity-60"
                  >
                    {isRetryingRegistry ? 'Retrying…' : 'Retry registry save'}
                  </button>
                </div>
              ) : (
                <div className="text-emerald-800">Saved to the Porter launch registry.</div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onTokenLaunched(deployedToken)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#111214] px-3 py-1.5 text-[11px] font-semibold text-[#F5F4F0] cursor-pointer"
                >
                  Open token page <ArrowUpRight className="h-3 w-3" />
                </button>
                {explorerTxUrl && (
                  <a
                    href={explorerTxUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-900 underline text-[11px]"
                  >
                    View transaction
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1 font-mono text-[11px] text-[var(--muted)]">
              <span>SOLANA MAINNET</span>
              <span>WALLET APPROVAL</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
