CREATE TABLE IF NOT EXISTS porter_launches (
  metadata_id UUID PRIMARY KEY,
  mint_address TEXT UNIQUE,
  creator_address TEXT NOT NULL,
  signature TEXT UNIQUE,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_data_url TEXT NOT NULL,
  website_url TEXT,
  x_url TEXT,
  telegram_url TEXT,
  discord_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  launched_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS porter_launches_launched_at_idx
  ON porter_launches (launched_at DESC)
  WHERE mint_address IS NOT NULL;
