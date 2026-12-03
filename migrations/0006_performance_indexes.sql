-- Performance indexes for Verdicta D1 hot paths
CREATE INDEX IF NOT EXISTS idx_products_featured_score ON products(featured DESC, editorial_score DESC);
CREATE INDEX IF NOT EXISTS idx_products_website_domain_nocase ON products(website_domain COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_products_slug_nocase ON products(slug COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits(reset_at);
CREATE INDEX IF NOT EXISTS idx_submissions_status_created ON product_submissions(status, created_at DESC);
