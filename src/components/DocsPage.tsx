import { DocumentPage, type DocumentLink } from './DocumentPage';

interface DocsPageProps {
  onLaunch: () => void;
  onExplore: () => void;
  onTerms: () => void;
  onPrivacy: () => void;
}

const UPDATED = '8 December 2026';

export function DocsPage({ onLaunch, onExplore, onTerms, onPrivacy }: DocsPageProps) {
  const nav: DocumentLink[] = [
    { label: 'Launches', onClick: onExplore },
    { label: 'Launch a token', onClick: onLaunch },
    { label: 'Terms', onClick: onTerms },
    { label: 'Privacy', onClick: onPrivacy },
  ];

  return (
    <DocumentPage
      title="Documentation"
      lede="How Porter pairs Solana token launches with wallet-bound ML-DSA-65 launch attestations."
      updated={UPDATED}
      nav={nav}
      sections={[
        {
          id: 'create',
          title: 'Create a token',
          body: (
            <>
              <p>
                Connect a Solana wallet, then enter a name and ticker. Porter uploads the image
                and metadata JSON to IPFS through its server-side Pinata integration and includes
                the resulting public URI in the create transaction. You can attach a first buy in
                SOL, or leave it at zero.
              </p>
              <p>
                Porter asks a transaction service to build an unsigned create transaction. Your
                wallet first signs a message binding a temporary ML-DSA-65 public key to the launch
                intent. The ML-DSA-65 key signs that intent; your wallet then signs the transaction
                and Solana mainnet confirms it. Porter signs a receipt that binds the intent to the
                mint and confirmed transaction. The receipt is saved in this browser with the token
                and can be downloaded as JSON.
              </p>
            </>
          ),
        },
        {
          id: 'trade',
          title: 'Trade',
          body: (
            <>
              <p>
                Open a token and choose buy or sell. Buys are entered in SOL. Sells are entered in
                tokens. Each trade is its own signature. Porter does not keep an order open after
                you reject or confirm it.
              </p>
              <p>
                The trade panel uses an automatic route, caps slippage at 10%, and attaches a
                priority fee of 0.00005 SOL. It also lists a 0.5% service fee plus Solana network
                fees. The market that fills the order can charge its own fee on top of that.
              </p>
            </>
          ),
        },
        {
          id: 'wallets',
          title: 'Wallets',
          body: (
            <>
              <p>
                Phantom, Solflare, Backpack, and other Wallet Standard wallets can connect.
                Porter reads the public address to build transactions and to label the account in
                the header. It never asks for a seed phrase or a private key.
              </p>
              <p>
                Connect and disconnect are available on Launches, the launch form, and token
                pages. Disconnecting only ends the session in this tab. It does not move funds.
              </p>
            </>
          ),
        },
        {
          id: 'signing',
          title: 'Signing',
          body: (
            <>
              <p>
                ML-DSA-65, standardized in NIST FIPS 204, signs the launch intent and the
                downloadable launch receipt. A temporary key is generated in your browser for
                each launch; its private key is not stored. Your Solana wallet signs a message
                binding the key to your address, and it still authorizes the on-chain transaction.
              </p>
              <p>
                The receipt links the signed intent to the token mint and confirmed transaction.
                ML-DSA-65 is used for launch attestations, not trades. The browser-based JavaScript
                cryptography implementation has not received an independent security audit and
                does not claim constant-time execution.
              </p>
            </>
          ),
        },
        {
          id: 'markets',
          title: 'Launches and market data',
          body: (
            <>
              <p>
                Launches lists tokens saved in this browser. If a wallet is connected, Porter can
                also load the shared Porter registry and look up Token-2022 mints it associates
                with that account. Paste any Solana mint address to open it, including tokens that
                were not created here. The browser writes launch records directly to Neon’s
                public registry; verify a mint on-chain before relying on a registry entry.
              </p>
              <p>
                Token pages load mint details from the configured Solana RPC. The chart tries to
                follow a live market feed. If that feed is unavailable, the page says so. Curve
                statistics beyond that feed are not part of this version.
              </p>
            </>
          ),
        },
        {
          id: 'limits',
          title: 'What this version does not do',
          body: (
            <p>
              Porter does not custody SOL or tokens, run its own exchange, or replace the wallet
              you already use. It does not provide investment, legal, or tax advice. Read the{' '}
              <button type="button" onClick={onTerms}>
                terms
              </button>{' '}
              and{' '}
              <button type="button" onClick={onPrivacy}>
                privacy
              </button>{' '}
              notes before you launch or trade.
            </p>
          ),
        },
      ]}
    />
  );
}
