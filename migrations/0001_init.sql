-- Verdicta Cloudflare D1 Schema (verdictadb)

CREATE TABLE IF NOT EXISTS products (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  category TEXT NOT NULL,
  category_label TEXT NOT NULL,
  tagline TEXT NOT NULL,
  summary TEXT NOT NULL,
  editorial_verdict TEXT NOT NULL,
  editorial_score REAL NOT NULL,
  user_rating REAL NOT NULL,
  user_review_count INTEGER NOT NULL DEFAULT 0,
  starting_price TEXT NOT NULL,
  starting_price_numeric REAL NOT NULL DEFAULT 0,
  has_free_tier INTEGER NOT NULL DEFAULT 0,
  is_open_source INTEGER NOT NULL DEFAULT 0,
  platforms TEXT NOT NULL,
  best_for TEXT NOT NULL,
  website_url TEXT NOT NULL,
  website_domain TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_iso TEXT NOT NULL,
  badge TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  read_time TEXT NOT NULL,
  author_json TEXT NOT NULL,
  hero_image_url TEXT NOT NULL,
  hero_image_alt TEXT NOT NULL,
  pros_json TEXT NOT NULL,
  cons_json TEXT NOT NULL,
  benchmarks_json TEXT NOT NULL,
  pricing_tiers_json TEXT NOT NULL,
  long_form_sections_json TEXT NOT NULL,
  faqs_json TEXT NOT NULL,
  primary_competitor_slug TEXT NOT NULL,
  schema_category TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category, editorial_score DESC);

CREATE TABLE IF NOT EXISTS user_reviews (
  id TEXT PRIMARY KEY,
  product_slug TEXT NOT NULL,
  author TEXT NOT NULL,
  role TEXT NOT NULL,
  rating REAL NOT NULL,
  date TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 1,
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_slug) REFERENCES products(slug) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_reviews_product ON user_reviews(product_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS product_submissions (
  id TEXT PRIMARY KEY,
  product_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  category TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
