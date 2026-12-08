import { useEffect, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { ArrowUpRight } from 'lucide-react';
import { DocsPage } from './components/DocsPage';
import { ExplorePage } from './components/ExplorePage';
import { LaunchPage } from './components/LaunchPage';
import { TokenPage } from './components/TokenPage';
import { getAllTokens, type LaunchToken } from './data/tokens';
import { initSmoothScroll, runPageChoreography } from './engine/motion';
import { fetchRegistryTokens } from './lib/porterRegistry';
import type { SolanaCluster } from './main';

type Route =
  | { page: 'landing' }
  | { page: 'explore' }
  | { page: 'launch' }
  | { page: 'docs' }
  | { page: 'token'; tokenId: string };

function parseRoute(pathname: string): Route {
  if (pathname.startsWith('/launch')) return { page: 'launch' };
  if (pathname.startsWith('/explore')) return { page: 'explore' };
  if (pathname.startsWith('/docs')) return { page: 'docs' };
  if (pathname.startsWith('/token/')) {
    const id = pathname.replace('/token/', '').trim();
    return id ? { page: 'token', tokenId: id } : { page: 'explore' };
  }
  return { page: 'landing' };
}

interface AppProps {
  cluster: SolanaCluster;
}

export function App({ cluster }: AppProps) {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [tokens, setTokens] = useState<LaunchToken[]>(() => getAllTokens());
  const [registryError, setRegistryError] = useState<string | null>(null);
  const { publicKey, connected, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const mainRef = useRef<HTMLElement>(null);

  const shortAddress = publicKey
    ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}`
    : null;

  const navigate = (next: Route) => {
    setRoute(next);
    const targetPath =
      next.page === 'launch'
        ? '/launch'
        : next.page === 'explore'
          ? '/explore'
          : next.page === 'docs'
            ? '/docs'
            : next.page === 'token'
              ? `/token/${next.tokenId}`
              : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const cleanupScroll = initSmoothScroll();
    const onPopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      cleanupScroll();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchRegistryTokens()
      .then((registryTokens) => {
        if (cancelled) return;
        setTokens((current) => {
          const merged = new Map<string, LaunchToken>();
          for (const token of registryTokens) merged.set(token.fullMint || token.id, token);
          for (const token of current) {
            const key = token.fullMint || token.id;
            if (!merged.has(key)) merged.set(key, token);
          }
          return Array.from(merged.values());
        });
        setRegistryError(null);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRegistryError(
            error instanceof Error
              ? error.message
              : 'The Porter launch registry could not be reached.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const revert = runPageChoreography(mainRef.current);
    return revert;
  }, [route.page]);

  const handleConnectClick = () => {
    if (connected) {
      disconnect();
    } else {
      setVisible(true);
    }
  };

  const showConnectBtn =
    route.page === 'explore' || route.page === 'launch' || route.page === 'token';

  const activeToken: LaunchToken | null = (() => {
    if (route.page !== 'token') return null;
    const found = tokens.find((t) => t.id === route.tokenId || t.fullMint === route.tokenId);
    if (found) return found;
    return {
      id: route.tokenId,
      mint: `${route.tokenId.slice(0, 6)}...${route.tokenId.slice(-4)}`,
      fullMint: route.tokenId,
      cluster,
      name: 'Loading Mint...',
      ticker: '$SPL',
      initials: 'SPL',
      accentBg: '#111214',
      accentFg: '#F5B700',
      description: 'Mint details are fetched from the selected Solana RPC.',
      age: 'on-chain',
      scheme: 'Solana token',
      status: 'unknown',
      links: {},
    };
  })();

  return (
    <div className="min-h-screen flex flex-col bg-dot-canvas text-[var(--ink)]">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {/* Berry-inspired Floating Pill Navbar */}
      <header className="sticky top-0 z-40 pt-3 px-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'landing' })}
            className="flex items-center gap-3 py-2 transition-opacity duration-200 hover:opacity-80 cursor-pointer"
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#F5B700" />
              <path
                d="M7 16L12 7L17 16"
                stroke="#0D0E10"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
              Porter
            </span>
          </button>

          <nav
            aria-label="Primary"
            className="flex items-center gap-0 sm:gap-2 rounded-2xl border border-black/10 bg-black/[0.045] p-2 pl-3 sm:pl-5 backdrop-blur-md shadow-sm"
          >
            <button
              type="button"
              onClick={() => navigate({ page: 'explore' })}
              className={`draw-link px-2.5 sm:px-3 py-2 text-sm font-medium cursor-pointer ${
                route.page === 'explore' || route.page === 'token' ? 'text-black' : 'text-black/70'
              }`}
            >
              Explore
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'docs' })}
              className={`draw-link px-2.5 sm:px-3 py-2 text-sm font-medium cursor-pointer ${
                route.page === 'docs' ? 'text-black' : 'text-black/70'
              }`}
            >
              Docs
            </button>

            <div className="ml-1">
              {showConnectBtn ? (
                <button
                  type="button"
                  onClick={handleConnectClick}
                  title={connected ? 'Click to disconnect Solana wallet' : 'Connect Solana wallet'}
                  className="rounded-xl bg-[#111214] px-4 sm:px-5 py-2.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer font-mono"
                >
                  {shortAddress ?? 'CONNECT'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'launch' })}
                  className="rounded-xl bg-[#111214] px-4 sm:px-5 py-2.5 text-sm font-semibold text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
                >
                  LAUNCH
                </button>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className={`relative flex-1 flex justify-center overflow-hidden px-4 ${
          route.page === 'landing'
            ? 'items-center py-8'
            : 'items-start pt-4 sm:pt-6 pb-10'
        }`}
      >
        {/* Top-left halftone lattice artwork */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 220"
          className="pointer-events-none absolute -left-8 top-0 w-56 sm:w-80 opacity-85"
        >
          <defs>
            <pattern id="pq-dots" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.4" fill="#D97706" />
            </pattern>
            <pattern id="pq-dots-muted" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.1" fill="#111214" fillOpacity="0.22" />
            </pattern>
          </defs>
          <path d="M0 10 Q90 35 160 110" stroke="rgba(17,18,20,0.22)" strokeWidth="2" fill="none" />
          <path d="M25 0 Q70 70 60 140" stroke="rgba(17,18,20,0.16)" strokeWidth="1.5" fill="none" />
          <circle cx="52" cy="96" r="38" fill="url(#pq-dots)" />
          <circle cx="132" cy="138" r="32" fill="url(#pq-dots)" />
          <ellipse cx="145" cy="54" rx="46" ry="18" transform="rotate(-18 145 54)" fill="url(#pq-dots-muted)" />
        </svg>

        {route.page === 'launch' ? (
          <LaunchPage
            cluster={cluster}
            onTokenLaunched={(token) => {
              setTokens((current) => [
                token,
                ...current.filter((item) => (item.fullMint || item.id) !== (token.fullMint || token.id)),
              ]);
              navigate({ page: 'token', tokenId: token.id });
            }}
          />
        ) : route.page === 'explore' ? (
          <ExplorePage
            tokens={tokens}
            cluster={cluster}
            registryError={registryError}
            onLaunchNew={() => navigate({ page: 'launch' })}
            onSelectToken={(token) => navigate({ page: 'token', tokenId: token.id })}
            onInspectMint={(mintAddr) => navigate({ page: 'token', tokenId: mintAddr })}
          />
        ) : route.page === 'docs' ? (
          <DocsPage onLaunch={() => navigate({ page: 'launch' })} />
        ) : route.page === 'token' && activeToken ? (
          <TokenPage
            token={activeToken}
            walletConnected={connected}
            onConnect={handleConnectClick}
            onBackToExplore={() => navigate({ page: 'explore' })}
          />
        ) : (
          <div className="relative z-10 mx-auto max-w-6xl text-center space-y-8">
            <h1
              data-intro
              className="font-display text-[clamp(2.4rem,7.8vw,7rem)] font-extrabold text-[var(--ink)] tracking-tight leading-[0.95]"
            >
              <span className="block sm:whitespace-nowrap">
                Building a quantum-safe
              </span>
              <span className="block sm:whitespace-nowrap">way to launch</span>
            </h1>

            <p
              data-intro
              className="mx-auto max-w-xl text-base sm:text-xl leading-relaxed text-[var(--muted)]"
            >
              Post-quantum signing is in development. Launch and trade tokens on Solana today.
            </p>

            <div data-intro className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => navigate({ page: 'launch' })}
                className="group inline-flex items-center gap-3 rounded-full bg-[#111214] px-9 py-4 text-base font-semibold text-[#F5F4F0] shadow-lg shadow-black/15 transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                <ArrowUpRight className="h-5 w-5" />
                <span className="roll">
                  <span>Launch a Token</span>
                  <span aria-hidden="true">Launch a Token</span>
                </span>
              </button>
            </div>

            <div
              data-intro
              className="pt-3 flex flex-wrap items-center justify-center gap-6 font-mono text-xs sm:text-sm tracking-wider text-black/50"
            >
              <span>ML-DSA-65 IN DEVELOPMENT</span>
              <span>•</span>
              <span>FIPS 204 ROADMAP</span>
              <span>•</span>
              <span>YOUR WALLET SIGNS</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
