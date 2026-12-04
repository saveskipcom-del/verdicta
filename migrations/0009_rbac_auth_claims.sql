CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role_title TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile_claims (
  id TEXT PRIMARY KEY,
  product_slug TEXT NOT NULL,
  user_id TEXT NOT NULL,
  work_email TEXT NOT NULL,
  company_role TEXT NOT NULL,
  verification_method TEXT NOT NULL DEFAULT 'dns',
  verification_token TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  reviewed_at TEXT
);

ALTER TABLE products ADD COLUMN owner_user_id TEXT;
ALTER TABLE user_reviews ADD COLUMN user_id TEXT;

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_profile_claims_user ON profile_claims(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_claims_product ON profile_claims(product_slug, status);
CREATE INDEX IF NOT EXISTS idx_user_reviews_user_id ON user_reviews(user_id, created_at DESC);
