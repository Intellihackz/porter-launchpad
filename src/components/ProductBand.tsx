interface ProductBandProps {
  onDocs: () => void;
  onLaunch: () => void;
}

const STEPS = [
  {
    title: 'Authorize',
    body: 'Your wallet binds a temporary ML-DSA-65 key to the launch intent. That post-quantum key signs the intent and links it to your address.',
  },
  {
    title: 'Attest',
    body: 'After confirmation, ML-DSA-65 signs a receipt linking the launch intent to its token mint and Solana transaction. Download the receipt as proof.',
  },
  {
    title: 'Trade',
    body: 'Buy with SOL or sell the token, with slippage, priority fee, and network fees shown before each trade.',
  },
];

const STATUS = [
  { label: 'Available now', value: 'Launch and trade on Solana mainnet' },
  { label: 'Post-quantum signing', value: 'ML-DSA-65, NIST FIPS 204' },
  { label: 'Launch record', value: 'Wallet-bound intent, signed receipt' },
];

export function ProductBand({ onDocs, onLaunch }: ProductBandProps) {
  return (
    <section className="product-sheet" aria-labelledby="product-sheet-title">
      <div className="product-sheet__intro" data-reveal>
        <h2 id="product-sheet-title" className="font-display">
          Post-quantum cryptography for Solana token launches.
        </h2>
        <p>
          Porter pairs token creation and trading with ML-DSA-65, the signature standard in NIST
          FIPS 204, to create a cryptographically signed record of what was launched and who
          authorized it.
        </p>
      </div>

      <ol className="product-sheet__steps" data-reveal>
        {STEPS.map((step) => (
          <li key={step.title}>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>

      <dl className="product-sheet__status" data-reveal>
        {STATUS.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="product-sheet__actions" data-reveal>
        <button type="button" className="product-sheet__ghost" onClick={onDocs}>
          Documentation
        </button>
        <button type="button" className="product-sheet__solid" onClick={onLaunch}>
          Launch a token
        </button>
      </div>
    </section>
  );
}
