import { DocumentPage, type DocumentLink } from './DocumentPage';

interface PrivacyPageProps {
  onDocs: () => void;
  onTerms: () => void;
  onLaunch: () => void;
}

const UPDATED = '8 December 2026';

export function PrivacyPage({ onDocs, onTerms, onLaunch }: PrivacyPageProps) {
  const nav: DocumentLink[] = [
    { label: 'Documentation', onClick: onDocs },
    { label: 'Terms', onClick: onTerms },
    { label: 'Launch a token', onClick: onLaunch },
    { label: 'Privacy', current: true },
  ];

  return (
    <DocumentPage
      title="Privacy"
      lede="Porter has no accounts. What leaves your browser is the data required to create token metadata, build a Solana transaction, look up a mint, or publish a confirmed launch."
      updated={UPDATED}
      nav={nav}
      sections={[
        {
          id: 'browser',
          title: 'This browser',
          body: (
            <>
              <p>
                When you launch a token, Porter saves a local record so Launches can show it
                again. That record can include the name, ticker, description, mint address,
                transaction signature, creator address, links you typed, an image preview, and
                the ML-DSA-65 launch receipt. It stays in local storage on this device. Clearing
                site data removes it. It does not delete the token on Solana.
              </p>
              <p>
                The wallet adapter may store its own connection preference in the browser. Porter
                does not run a separate login.
              </p>
            </>
          ),
        },
        {
          id: 'registry',
          title: 'Metadata and shared registry',
          body: (
            <p>
              When you launch, the image and token details are sent to Porter’s metadata
              endpoint. The endpoint uses a server-side Pinata credential to pin the image and
              metadata JSON to IPFS; the resulting public metadata URI is included in the
              Solana create transaction. After confirmation, the browser saves the mint,
              transaction signature, creator address, metadata URI, and social links directly
              to Neon’s public Data API. Registry entries are public to visitors of the site.
              Pinata and Neon may log requests under their own policies.
            </p>
          ),
        },
        {
          id: 'wallet',
          title: 'Your wallet',
          body: (
            <p>
              Connecting a wallet shares the public address with this page. Porter uses it to
              shorten the address in the header, request a launch key-binding message signature,
              sign transactions, and look up launches tied to that account. The private key never
              comes to Porter. The wallet vendor’s own privacy policy covers the wallet software.
            </p>
          ),
        },
        {
          id: 'attestation',
          title: 'Launch attestation',
          body: (
            <p>
              Porter generates a temporary ML-DSA-65 key in the browser for each launch. Its
              private key is cleared after the receipt is created and is not stored. The receipt is
              saved with the local launch record or downloaded by you. The receipt is created and
              stored on this device; Porter does not upload it to a receipt-verification service.
            </p>
          ),
        },
        {
          id: 'chain',
          title: 'Solana and the RPC',
          body: (
            <p>
              Mint lookups, balances, and submitted transactions go through a Solana RPC
              endpoint. That endpoint sees the addresses and requests your browser sends. Confirmed
              transactions are public on Solana. Anyone can read them, with or without Porter.
            </p>
          ),
        },
        {
          id: 'builder',
          title: 'Transaction builder',
          body: (
            <p>
              Create, buy, and sell actions are prepared by PumpPortal at pumpportal.fun. The
              request includes your public key, the action, the mint, amounts, slippage, a
              priority fee, and, for a launch, the name, ticker, and metadata URI. That service
              returns an unsigned transaction. Your wallet still has to sign it.
            </p>
          ),
        },
        {
          id: 'not-collected',
          title: 'What this version does not collect',
          body: (
            <p>
              Porter does not ask for a name, email, phone number, or seed phrase. This version
              does not ship a Porter account system or a marketing tracker in the page. Third
              parties listed above can still log what you send them.
            </p>
          ),
        },
        {
          id: 'retention',
          title: 'Retention',
          body: (
            <p>
              Local launch records remain until you clear them. Submitted launch records remain
              in Porter’s registry unless removed by the site operator. IPFS metadata and
              on-chain data are public and are not removed by clearing browser data or deleting
              a registry entry.
            </p>
          ),
        },
        {
          id: 'related',
          title: 'Related notes',
          body: (
            <p>
              How the product behaves is in the{' '}
              <button type="button" onClick={onDocs}>
                documentation
              </button>
              . The limits on that use are in the{' '}
              <button type="button" onClick={onTerms}>
                terms
              </button>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
