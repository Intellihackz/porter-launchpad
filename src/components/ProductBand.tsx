interface ProductBandProps {
  onDocs: () => void;
  onLaunch: () => void;
}

const STEPS = [
  {
    title: 'Create',
    body: 'Name, ticker, and an optional metadata URI. Add a first buy in SOL or leave it at zero. Your wallet signs the create transaction.',
  },
  {
    title: 'Find it',
    body: 'The mint is saved in this browser and listed under Launches. Paste any other Solana mint to open it.',
  },
  {
    title: 'Trade',
    body: 'Buy with SOL or sell the token. Each trade is a separate signature, with slippage, a priority fee, and network fees shown before you sign.',
  },
];

const STATUS = [
  { label: 'Available now', value: 'Launch and trade on Solana mainnet' },
  { label: 'In development', value: 'ML-DSA-65, based on NIST FIPS 204' },
  { label: 'Signing today', value: 'Your Solana wallet, not a lattice signature' },
];

export function ProductBand({ onDocs, onLaunch }: ProductBandProps) {
  return (
    <section className="product-sheet" aria-labelledby="product-sheet-title">
      <div className="product-sheet__intro" data-reveal>
        <h2 id="product-sheet-title" className="font-display">
          A launch surface for Solana.
        </h2>
        <p>
          Porter prepares the transaction. Your wallet decides whether it exists. Post-quantum
          signing is the work still ahead, and the interface keeps that separate from the
          signature you make today.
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
