CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register', 'reset_pass', 'change_phone')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_phone_purpose ON otp_codes (phone, purpose, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_webhooks (
  tx_id TEXT PRIMARY KEY,
  operator TEXT NOT NULL DEFAULT '',
  sender_phone TEXT NOT NULL,
  amount BIGINT NOT NULL,
  account_id TEXT REFERENCES accounts(id),
  days_added INTEGER NOT NULL DEFAULT 30,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);