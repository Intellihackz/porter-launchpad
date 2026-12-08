import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { clusterApiUrl } from '@solana/web3.js';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import App from './App';
import './index.css';

export type SolanaCluster = 'mainnet-beta';

function Root() {
  const cluster: SolanaCluster = 'mainnet-beta';
  const endpoint = import.meta.env.VITE_SOLANA_RPC_URL || clusterApiUrl('mainnet-beta');

  // Wallet Standard auto-detects Phantom, Solflare, Backpack, etc. without native USB/hardware adapters
  const wallets = useMemo(() => [], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <App cluster={cluster} />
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
