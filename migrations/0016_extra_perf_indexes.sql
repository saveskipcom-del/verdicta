-- Additional composite indexes to minimize D1 rows read on homepage, moderation, and directory queries
CREATE INDEX IF NOT EXISTS idx_user_reviews_published_created
  ON user_reviews (status, created_at DESC, helpful_count DESC);

CREATE INDEX IF NOT EXISTS idx_products_claimed
  ON products (claimed, editorial_score DESC);
