-- Trustpilot-inspired review platform features: claimed profiles, review headlines, experience dates, official replies, and review flagging

ALTER TABLE products ADD COLUMN claimed INTEGER NOT NULL DEFAULT 0;

ALTER TABLE user_reviews ADD COLUMN title TEXT;
ALTER TABLE user_reviews ADD COLUMN experience_date TEXT;
ALTER TABLE user_reviews ADD COLUMN reply_text TEXT;
ALTER TABLE user_reviews ADD COLUMN reply_author TEXT;
ALTER TABLE user_reviews ADD COLUMN reply_date TEXT;
ALTER TABLE user_reviews ADD COLUMN flags_count INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS review_flags (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  reporter_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(review_id, reporter_hash),
  FOREIGN KEY (review_id) REFERENCES user_reviews(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_flags_status ON review_flags(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_reviews_flags ON user_reviews(flags_count DESC, created_at DESC);
