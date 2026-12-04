-- Persist Google Trends Radar scan results and 1-click AI publishing state

CREATE TABLE IF NOT EXISTS radar_trends (
  id TEXT PRIMARY KEY,
  geo TEXT NOT NULL DEFAULT 'US',
  focus TEXT NOT NULL DEFAULT 'all',
  topic TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  target_url TEXT NOT NULL,
  domain TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'saas',
  search_volume TEXT NOT NULL,
  volume_numeric INTEGER NOT NULL DEFAULT 0,
  trend_velocity TEXT NOT NULL,
  source_signal TEXT NOT NULL,
  source_url TEXT,
  why_trending TEXT NOT NULL,
  opportunity_score INTEGER NOT NULL DEFAULT 80,
  status TEXT NOT NULL DEFAULT 'new',
  generated_slug TEXT,
  generated_review_url TEXT,
  scanned_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_radar_trends_score ON radar_trends (opportunity_score DESC, scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_radar_trends_domain ON radar_trends (domain);
