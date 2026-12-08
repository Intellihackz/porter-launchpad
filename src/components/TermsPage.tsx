import { DocumentPage, type DocumentLink } from './DocumentPage';

interface TermsPageProps {
  onDocs: () => void;
  onPrivacy: () => void;
  onLaunch: () => void;
}

const UPDATED = '8 December 2026';

export function TermsPage({ onDocs, onPrivacy, onLaunch }: TermsPageProps) {
  const nav: DocumentLink[] = [
    { label: 'Documentation', onClick: onDocs },
    { label: 'Privacy', onClick: onPrivacy },
    { label: 'Launch a token', onClick: onLaunch },
    { label: 'Terms', current: true },
  ];

  return (
    <DocumentPage
      title="Terms"
      lede="These terms cover use of the Porter interface. They are not a solicitation to buy a token, and they do not make Porter your broker, custodian, or advisor."
      updated={UPDATED}
      nav={nav}
      sections={[
        {
          id: 'interface',
          title: 'The interface',
          body: (
            <p>
              Porter is a website for preparing Solana token launches and trades. You choose the
              action. Your wallet approves it. Using the site means you accept these terms. If you
              do not accept them, do not connect a wallet or submit a transaction.
            </p>
          ),
        },
        {
          id: 'custody',
          title: 'No custody',
          body: (
            <p>
              Porter does not hold your keys, seed phrase, SOL, or tokens. A connected wallet
              stays under your control. Rejecting a signature cancels that action. Porter cannot
              reverse a transaction that Solana has already confirmed.
            </p>
          ),
        },
        {
          id: 'transactions',
          title: 'Your transactions',
          body: (
            <>
              <p>
                You are responsible for the name, ticker, metadata, amounts, and mint addresses
                you submit. Check the wallet prompt before you sign. Tokens can fall to zero,
                liquidity can disappear, and a mint you did not create can behave in ways this
                interface does not describe.
              </p>
              <p>
                Launches and trades are sent on Solana mainnet. Test carefully. Nothing on Porter
                is a promise that a token will list, trade, graduate, or hold a price.
              </p>
            </>
          ),
        },
        {
          id: 'signing',
          title: 'Signatures',
          body: (
            <p>
              Launch intents and downloadable launch receipts are signed with ML-DSA-65 (NIST
              FIPS 204) in your browser. The temporary private key is not stored. Your Solana
              wallet signs a key-binding message and still signs each on-chain transaction.
              Receipts are off-chain attestations; trades are not post-quantum signed, and Solana
              does not verify these receipts on-chain. The JavaScript cryptography implementation
              has not received an independent security audit and does not claim constant-time
              execution.
            </p>
          ),
        },
        {
          id: 'third-parties',
          title: 'Third parties',
          body: (
            <p>
              Solana validators, your wallet vendor, the RPC endpoint, and the service that builds
              unsigned transactions all sit outside Porter. Their outages, fee changes, and rules
              can block or alter an action. Market programs that execute a swap have their own
              terms. Porter does not control them.
            </p>
          ),
        },
        {
          id: 'fees',
          title: 'Fees',
          body: (
            <p>
              You pay Solana network fees. The trade panel shows a priority fee of 0.00005 SOL and
              lists a 0.5% service fee. The venue that fills an order may charge more. Fee
              displays can change as the software changes. A quoted fee is not a guarantee of the
              amount that lands on-chain.
            </p>
          ),
        },
        {
          id: 'advice',
          title: 'No advice',
          body: (
            <p>
              Documentation, labels, and charts are product information. They are not investment,
              legal, accounting, or tax advice. You are responsible for whether a launch or trade
              is legal where you are, including sanctions, securities rules, and tax reporting.
            </p>
          ),
        },
        {
          id: 'availability',
          title: 'Availability and changes',
          body: (
            <>
              <p>
                The site is provided as available. Features can fail, change, or be removed.
                Local lists of launches live in your browser and can be cleared without notice
                from Porter. On-chain results remain on Solana either way.
              </p>
              <p>
                These terms can be updated by publishing a new date on this page. Continuing to
                use Porter after that date means you accept the update. The{' '}
                <button type="button" onClick={onPrivacy}>
                  privacy notes
                </button>{' '}
                explain what the interface stores. The{' '}
                <button type="button" onClick={onDocs}>
                  documentation
                </button>{' '}
                explains how the current flows work.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
