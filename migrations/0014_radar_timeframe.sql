-- Track selected Google Trends timeframe window per scanned opportunity
ALTER TABLE radar_trends ADD COLUMN timeframe TEXT NOT NULL DEFAULT 'now 7-d';
