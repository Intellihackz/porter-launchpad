import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { clusterApiUrl } from '@solana/web3.js';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import '@solana/wallet-adapter-react-ui/styles.css';
import App from './App';
import './index.css';

export type SolanaCluster = 'devnet' | 'mainnet-beta';

function Root() {
  const [cluster, setCluster] = useState<SolanaCluster>('devnet');

  const endpoint = useMemo(() => {
    if (cluster === 'mainnet-beta') {
      return import.meta.env.VITE_SOLANA_RPC_URL || clusterApiUrl('mainnet-beta');
    }
    return clusterApiUrl('devnet');
  }, [cluster]);

  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    [],
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <App cluster={cluster} onChangeCluster={setCluster} />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
