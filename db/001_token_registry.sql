CREATE TABLE IF NOT EXISTS porter_tokens (
  mint_address text PRIMARY KEY,
  tx_signature text NOT NULL UNIQUE,
  creator_address text NOT NULL,
  name varchar(32) NOT NULL,
  symbol varchar(10) NOT NULL,
  description text NOT NULL DEFAULT '',
  metadata_uri text NOT NULL,
  image_url text,
  website text,
  twitter text,
  telegram text,
  discord text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS porter_tokens_created_at_idx
  ON porter_tokens (created_at DESC);

CREATE INDEX IF NOT EXISTS porter_tokens_creator_address_idx
  ON porter_tokens (creator_address);

ALTER TABLE porter_tokens ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anonymous;
GRANT SELECT, INSERT ON porter_tokens TO anonymous;

DROP POLICY IF EXISTS porter_tokens_public_read ON porter_tokens;
CREATE POLICY porter_tokens_public_read
  ON porter_tokens FOR SELECT TO anonymous
  USING (true);

DROP POLICY IF EXISTS porter_tokens_public_insert ON porter_tokens;
CREATE POLICY porter_tokens_public_insert
  ON porter_tokens FOR INSERT TO anonymous
  WITH CHECK (true);
