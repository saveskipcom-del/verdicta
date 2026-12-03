ALTER TABLE user_reviews ADD COLUMN pros TEXT;
ALTER TABLE user_reviews ADD COLUMN cons TEXT;
ALTER TABLE user_reviews ADD COLUMN recommended INTEGER DEFAULT 1;
ALTER TABLE user_reviews ADD COLUMN reviewer_hash TEXT;
ALTER TABLE user_reviews ADD COLUMN updated_at TEXT;

CREATE TABLE IF NOT EXISTS reviewer_profiles (
  reviewer_hash TEXT PRIMARY KEY,
  display_name TEXT,
  role_title TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_user_reviews_reviewer_hash
  ON user_reviews(reviewer_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_review_votes_voter_hash
  ON review_votes(voter_hash);

CREATE INDEX IF NOT EXISTS idx_review_flags_reporter_hash
  ON review_flags(reporter_hash);
