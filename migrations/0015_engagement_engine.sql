-- Phase 1: High-Engagement Taste Graph, Bookmarks & Live Trending Counters

CREATE TABLE IF NOT EXISTS user_bookmarks (
  user_id TEXT NOT NULL,
  product_slug TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, product_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user ON user_bookmarks (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_interests (
  user_id TEXT PRIMARY KEY,
  categories_json TEXT NOT NULL DEFAULT '{}',
  recent_slugs_json TEXT NOT NULL DEFAULT '[]',
  recent_queries_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile_engagement (
  product_slug TEXT PRIMARY KEY,
  views_7d INTEGER NOT NULL DEFAULT 0,
  views_total INTEGER NOT NULL DEFAULT 0,
  compare_count INTEGER NOT NULL DEFAULT 0,
  bookmark_count INTEGER NOT NULL DEFAULT 0,
  last_engaged_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_profile_engagement_trending ON profile_engagement (views_7d DESC, bookmark_count DESC);
