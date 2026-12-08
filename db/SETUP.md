# Porter registry setup

The launch registry and hosted token metadata use Pxxl Functions and any reachable hosted PostgreSQL database. A Pxxl-specific database or Pxxl object storage is not required; uploaded images are stored as base64 in PostgreSQL.

1. Provision PostgreSQL with a provider that accepts connections from Pxxl Functions. Prefer its pooled connection URL and require SSL if offered.
2. Add the connection URL as the server-side `DATABASE_URL` secret in Pxxl. Do not expose it through a `VITE_` variable.
3. Run [`001_porter_launches.sql`](./001_porter_launches.sql) once against that database.
4. Set `PUBLIC_APP_URL=https://useporter.lol` for production metadata links.
5. Optionally set `SOLANA_RPC_URL` to a mainnet RPC endpoint; launch verification falls back to Solana's public mainnet RPC.
6. Deploy the site with the committed `pxxl.toml`.

The chart loads recent candles and streams public trades directly in the browser. Chart trades are not stored in the registry.
