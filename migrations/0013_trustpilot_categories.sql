-- Migrate legacy 8 categories in products & submissions to Trustpilot-style 22-category hierarchy

UPDATE products SET category = 'electronics-technology', category_label = 'Electronics & Technology' WHERE category IN ('saas', 'ai', 'hosting', 'security', 'developer');
UPDATE products SET category = 'business-services', category_label = 'Business Services' WHERE category = 'design';
UPDATE products SET category = 'money-insurance', category_label = 'Money & Insurance' WHERE category = 'fintech';
UPDATE products SET category = 'shopping-fashion', category_label = 'Shopping & Fashion' WHERE category = 'ecommerce';

-- Specific domain category refinements for existing catalog profiles
UPDATE products SET category = 'shopping-fashion', category_label = 'Shopping & Fashion', sub_category = 'Malls & Marketplaces' WHERE slug = 'etsy';
UPDATE products SET category = 'hobbies-crafts', category_label = 'Hobbies & Crafts', sub_category = 'Art & Handicraft' WHERE slug = 'tedswoodworking';
UPDATE products SET category = 'health-medical', category_label = 'Health & Medical', sub_category = 'Pharmacy & Medicine' WHERE slug IN ('getyusleep', 'audifort', 'prodentim', 'phytomem-one', 'femicore', 'prostavive', 'complete-joint-care');
UPDATE products SET category = 'beauty-well-being', category_label = 'Beauty & Well-being', sub_category = 'Personal Care' WHERE slug = 'kerassentials';
UPDATE products SET category = 'utilities', category_label = 'Utilities', sub_category = 'Energy & Power' WHERE slug IN ('the-energy-revolution', 'water-freedom-system');

UPDATE product_submissions SET category = 'electronics-technology' WHERE category IN ('saas', 'ai', 'hosting', 'security', 'developer');
UPDATE product_submissions SET category = 'business-services' WHERE category = 'design';
UPDATE product_submissions SET category = 'money-insurance' WHERE category = 'fintech';
UPDATE product_submissions SET category = 'shopping-fashion' WHERE category = 'ecommerce';

UPDATE radar_trends SET category = 'electronics-technology' WHERE category IN ('saas', 'ai', 'hosting', 'security', 'developer');
UPDATE radar_trends SET category = 'business-services' WHERE category = 'design';
UPDATE radar_trends SET category = 'money-insurance' WHERE category = 'fintech';
UPDATE radar_trends SET category = 'shopping-fashion' WHERE category = 'ecommerce';
