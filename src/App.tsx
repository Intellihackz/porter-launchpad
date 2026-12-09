import { useEffect, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { DocsPage } from './components/DocsPage';
import { ExplorePage } from './components/ExplorePage';
import { LaunchPage } from './components/LaunchPage';
import { PrivacyPage } from './components/PrivacyPage';
import { ProductBand } from './components/ProductBand';
import { SiteFooter } from './components/SiteFooter';
import { TermsPage } from './components/TermsPage';
import { TokenPage } from './components/TokenPage';
import { getAllTokens, type LaunchToken } from './data/tokens';
import { initSmoothScroll, runPageChoreography } from './engine/motion';
import { fetchRegistryTokens } from './lib/porterApi';
import type { SolanaCluster } from './main';

type Route =
  | { page: 'landing' }
  | { page: 'explore' }
  | { page: 'launch' }
  | { page: 'docs' }
  | { page: 'terms' }
  | { page: 'privacy' }
  | { page: 'token'; tokenId: string };

function parseRoute(pathname: string): Route {
  if (pathname.startsWith('/launch')) return { page: 'launch' };
  if (pathname.startsWith('/explore')) return { page: 'explore' };
  if (pathname.startsWith('/docs')) return { page: 'docs' };
  if (pathname.startsWith('/terms')) return { page: 'terms' };
  if (pathname.startsWith('/privacy')) return { page: 'privacy' };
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
  const [scrollToExplore, setScrollToExplore] = useState(false);
  const { publicKey, connected, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const mainRef = useRef<HTMLElement>(null);

  const shortAddress = publicKey
    ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}`
    : null;

  const navigate = (next: Route) => {
    setRoute(next);
    const targetPath =
      next.page === 'landing'
        ? '/'
        : next.page === 'token'
          ? `/token/${next.tokenId}`
          : `/${next.page}`;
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
    let active = true;
    fetchRegistryTokens()
      .then((registryTokens) => {
        if (!active) return;
        setTokens((current) => {
          const merged = new Map(
            registryTokens.map((token) => [token.fullMint || token.id, token]),
          );
          for (const token of current) {
            const key = token.fullMint || token.id;
            merged.set(key, { ...merged.get(key), ...token });
          }
          return Array.from(merged.values());
        });
        setRegistryError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRegistryError(
          error instanceof Error ? error.message : 'Could not load the shared token registry.',
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const revert = runPageChoreography(mainRef.current);
    return revert;
  }, [route.page]);

  useEffect(() => {
    if (!scrollToExplore || route.page !== 'landing') return;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById('explore-launches')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      setScrollToExplore(false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [route.page, scrollToExplore]);

  const handleExploreNavigation = () => {
    if (route.page === 'landing') {
      document.getElementById('explore-launches')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      return;
    }

    setScrollToExplore(true);
    navigate({ page: 'landing' });
  };

  const handleConnectClick = () => {
    if (connected) {
      disconnect();
    } else {
      setVisible(true);
    }
  };

  const handleSelectToken = (token: LaunchToken) => {
    setTokens((current) => [
      token,
      ...current.filter((item) => (item.fullMint || item.id) !== (token.fullMint || token.id)),
    ]);
    navigate({ page: 'token', tokenId: token.id });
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
    <div className="porter-vercel min-h-screen flex flex-col bg-dot-canvas text-[var(--ink)]">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header sticky top-0 z-40 px-4">
        <div className="site-header__inner mx-auto flex max-w-7xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'landing' })}
            className="site-brand flex items-center gap-2 py-2 transition-opacity duration-200 hover:opacity-80 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2 23 22H1L12 2Z" fill="#000000" />
            </svg>
            <span className="font-display text-base font-medium tracking-tight text-[var(--ink)]">
              Porter
            </span>
          </button>

          <nav
            aria-label="Primary"
            className="site-nav flex items-center gap-4 sm:gap-6"
          >
            <button
              type="button"
              onClick={handleExploreNavigation}
              className={`draw-link px-1 py-2 text-sm font-normal cursor-pointer ${route.page === 'explore' || route.page === 'token' ? 'text-black' : 'text-black/70'
                }`}
            >
              Explore
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'docs' })}
              className={`draw-link px-1 py-2 text-sm font-normal cursor-pointer ${route.page === 'docs' ? 'text-black' : 'text-black/70'
                }`}
              aria-current={route.page === 'docs' ? 'page' : undefined}
            >
              Docs
            </button>

            <div className="ml-0 sm:ml-1">

              <button
                type="button"
                onClick={handleConnectClick}
                title={connected ? 'Click to disconnect Solana wallet' : 'Connect Solana wallet'}
                className="site-nav__action rounded-md bg-[#111214] px-3 py-2 text-sm font-normal text-[#F5F4F0] transition-transform duration-200 hover:scale-[1.02] active:scale-95 cursor-pointer font-mono"
              >
                {shortAddress ?? 'CONNECT'}
              </button>

            </div>
          </nav>
        </div>
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className={`relative flex-1 flex justify-center overflow-x-clip px-4 ${route.page === 'landing'
            ? 'items-stretch'
            : 'items-start pt-4 sm:pt-6 pb-10'
          }`}
      >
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
            onSelectToken={handleSelectToken}
            onInspectMint={(mintAddr) => navigate({ page: 'token', tokenId: mintAddr })}
          />
        ) : route.page === 'docs' ? (
          <DocsPage
            onLaunch={() => navigate({ page: 'launch' })}
            onExplore={() => navigate({ page: 'explore' })}
            onTerms={() => navigate({ page: 'terms' })}
            onPrivacy={() => navigate({ page: 'privacy' })}
          />
        ) : route.page === 'terms' ? (
          <TermsPage
            onDocs={() => navigate({ page: 'docs' })}
            onPrivacy={() => navigate({ page: 'privacy' })}
            onLaunch={() => navigate({ page: 'launch' })}
          />
        ) : route.page === 'privacy' ? (
          <PrivacyPage
            onDocs={() => navigate({ page: 'docs' })}
            onTerms={() => navigate({ page: 'terms' })}
            onLaunch={() => navigate({ page: 'launch' })}
          />
        ) : route.page === 'token' && activeToken ? (
          <TokenPage
            token={activeToken}
            walletConnected={connected}
            onConnect={handleConnectClick}
            onBackToExplore={() => navigate({ page: 'explore' })}
          />
        ) : (
          <div className="home-page w-full">
            <section className="home-hero mx-auto" aria-labelledby="home-title">
              <div className="home-hero__statement">
                <h1
                  id="home-title"
                  data-intro
                  className="home-hero__title font-display text-[clamp(2.4rem,7.8vw,7rem)] font-normal text-[var(--ink)] tracking-tight leading-none"
                >
                  Porter brings post-quantum
                  <span>cryptography to Solana</span>
                  token launches.
                </h1>
                <p
                  data-intro
                  className="home-hero__summary text-base leading-relaxed text-[var(--muted)]"
                >
                  It pairs token creation and trading with ML-DSA-65, the NIST FIPS 204 signature
                  standard, to create a cryptographically signed record of what launched and who
                  authorized it.
                </p>
              </div>
              <div className="home-hero__mark" aria-hidden="true">
                <svg viewBox="0 0 180 180" focusable="false">
                  <path d="M90 10 174 164H6L90 10Z" fill="#000000" />
                </svg>
              </div>
              <div className="home-hero__facts" data-intro>
                <p className="home-hero__eyebrow">SOLANA TOKEN LAUNCHPAD</p>
                <div className="home-hero__fact">
                  <span className="home-hero__label">AVAILABLE NOW</span>
                  <p>Launch and trade tokens on Solana.</p>
                </div>
                <div className="home-hero__fact">
                  <span className="home-hero__label">POST-QUANTUM SIGNATURE</span>
                  <p>ML-DSA-65, standardized in NIST FIPS 204.</p>
                </div>
              </div>
            </section>
            <ExplorePage
              tokens={tokens}
              cluster={cluster}
              registryError={registryError}
              onLaunchNew={() => navigate({ page: 'launch' })}
              onSelectToken={handleSelectToken}
              onInspectMint={(mintAddr) => navigate({ page: 'token', tokenId: mintAddr })}
              embedded
            />
            <ProductBand
              onDocs={() => navigate({ page: 'docs' })}
              onLaunch={() => navigate({ page: 'launch' })}
            />
          </div>
        )}
      </main>

      <SiteFooter
        current={route.page}
        onNavigate={(page) => {
          if (page === 'explore') {
            handleExploreNavigation();
            return;
          }
          navigate({ page });
        }}
      />
    </div>
  );
}

export default App;
