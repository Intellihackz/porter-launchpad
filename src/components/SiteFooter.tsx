type FooterPage = 'landing' | 'explore' | 'launch' | 'docs' | 'terms' | 'privacy' | 'token';

interface SiteFooterProps {
  current: FooterPage;
  onNavigate: (page: Exclude<FooterPage, 'token'>) => void;
}

const PRODUCT: { label: string; page: Exclude<FooterPage, 'token'> }[] = [
  { label: 'Launches', page: 'explore' },
  { label: 'Launch a token', page: 'launch' },
  { label: 'Documentation', page: 'docs' },
];

const LEGAL: { label: string; page: Exclude<FooterPage, 'token'> }[] = [
  { label: 'Terms', page: 'terms' },
  { label: 'Privacy', page: 'privacy' },
];

export function SiteFooter({ current, onNavigate }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <button type="button" className="site-brand" onClick={() => onNavigate('landing')}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2 23 22H1L12 2Z" fill="#000000" />
            </svg>
            <span>Porter</span>
          </button>
          <p>Post-quantum cryptography for Solana token launches, powered by ML-DSA-65.</p>
        </div>

        <nav aria-label="Product">
          <p className="site-footer__label">Product</p>
          <ul>
            {PRODUCT.map((item) => (
              <li key={item.page}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  aria-current={current === item.page ? 'page' : undefined}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal">
          <p className="site-footer__label">Legal</p>
          <ul>
            {LEGAL.map((item) => (
              <li key={item.page}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  aria-current={current === item.page ? 'page' : undefined}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="site-footer__label">Network</p>
          <ul className="site-footer__facts">
            <li>Solana mainnet</li>
            <li>NIST FIPS 204 · ML-DSA-65</li>
            <li>Wallet-signed transactions</li>
          </ul>
        </div>
      </div>
      <div className="site-footer__bar">
        <p>© 2026 Porter</p>
        <p>Non-custodial. Post-quantum launch attestations.</p>
      </div>
    </footer>
  );
}
