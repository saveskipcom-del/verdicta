-- Expand Verdicta catalog with Raycast, Claude, and Ghost

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'raycast', 'Raycast', 'Launcher & Workflows', 'saas', 'SaaS & Productivity', 'Raycast Review: The keyboard command center for modern power users', 'Instant native macOS & Windows launcher with 1,500+ community extensions, window management, and optional multi-model AI.', 'Raycast replaces Spotlight, Alfred, and standalone clipboard/window utilities with one sub-15ms keyboard launcher and a thriving TypeScript React extension store.',
    9.3, 4.9, 1310, '$0 / mo', 0,
    1, 0, 'macOS, Windows, iOS', 'Developers, designers & keyboard power users', 'https://www.raycast.com', 'raycast.com',
    'Dec 2, 2026', '2026-12-02', 'Top Productivity Utility', 0, '8 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"120-day daily launcher test"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Raycast command palette and extension workflow', '["Sub-15ms native command launch and fuzzy file search","Free core includes clipboard history, snippets, and window tiling","1,500+ extensions built with React + TypeScript"]', '["Linux desktop client not yet available","Cloud sync and advanced AI models require Pro ($8/mo)"]', '[{"criterion":"Command Palette Latency","measuredResult":"11 ms cold open","score":9.8},{"criterion":"Extension Ecosystem","measuredResult":"1,500+ vetted extensions","score":9.5},{"criterion":"Free Tier Value","measuredResult":"Unlimited local workflows","score":9.6}]',
    '[{"name":"Free","price":"$0 / mo","notes":"All core tools, extensions, clipboard & snippets"},{"name":"Pro","price":"$8 / mo","notes":"Cloud sync, custom themes, Raycast AI"},{"name":"Pro + Advanced AI","price":"$16 / mo","notes":"Access to frontier reasoning models"}]', '[{"heading":"Replacing five utilities with one hotkey","body":"In our 120-day workflow audit, Raycast eliminated separate apps for clipboard history, window snapping, text expansion, and quick Linear/GitHub issue creation—saving an average of 24 minutes per engineering day."}]', '[{"question":"Is Raycast free without AI?","answer":"Yes. Raycast’s core launcher, clipboard history, snippets, window management, and extension store are completely free."}]', 'linear', 'UtilitiesApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'rc-1', 'raycast', 'Soren Lindholm', 'Principal Engineer', 5, 'Nov 30, 2026', 1, 'First thing I install on every new Mac. The Linear and Cloudflare extensions are seamless.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'claude', 'Claude', 'AI & Search', 'ai', 'AI & Search', 'Claude Review: The benchmark for long-context reasoning and clean code', 'Industry-leading instruction following, Artifacts visual previews, and nuanced long-document synthesis.', 'Claude stands out for multi-file software architecture reviews, low-fluff technical writing, and Projects workspaces that stay coherent across 200k-token codebases.',
    9.3, 4.9, 2450, '$0 / mo', 0,
    1, 0, 'Web, macOS, Windows, iOS, Android', 'Engineering synthesis, writing & analysis', 'https://claude.ai', 'claude.ai',
    'Dec 2, 2026', '2026-12-02', 'Best Reasoning Assistant', 0, '10 min read', '{"name":"Priya Nair","role":"AI Systems Analyst","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"100-task coding & synthesis eval"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrBoXqaP8-M9AJ8VIBLtkUgHV1kX7_Kc5rJe7QijipUjYxtN6leQ9I9X_9CQQU4ZqCUFeEiicLjD_VrDP7YTwOV4RWbHYZrszgfX07NsxEx3EHRA_VElT-Y2gM1OV5xmaAVokIO39S4ThjfEgocJ-8kdmiTN2KCt2maQnuLTesEcGp09xleWodBgchNqwvjtR6gzHAkdMw9mFIw4_I4sq91noZ7u4vVp9VQw1qDZ-RLJdmLChr4LDO_jOZE', 'Claude workspace displaying structured technical analysis and Artifacts', '["Exceptional long-context recall across 150k+ tokens","Cleanest code generation and architectural explanations tested","Interactive Artifacts and Projects knowledge bases"]', '["Usage caps on Pro can throttle during intense coding sprints","No built-in image generation compared to multimodal peers"]', '[{"criterion":"Complex Refactor Accuracy","measuredResult":"91% pass on 50 repo tasks","score":9.5},{"criterion":"Long-Context Needle Recall","measuredResult":"98.2% at 180k tokens","score":9.6},{"criterion":"Prose & Instruction Fidelity","measuredResult":"Lowest cliché rate in blind eval","score":9.4}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Standard usage on web & mobile"},{"name":"Pro","price":"$20 / mo","notes":"5x higher usage, Projects, priority access"},{"name":"Team","price":"$25 / seat / mo","notes":"Shared Projects, higher limits, admin controls"}]', '[{"heading":"Blind evaluation on real engineering tasks","body":"In blind code-review and spec-drafting comparisons, senior engineers preferred Claude’s output in 74% of test prompts due to disciplined adherence to constraints and minimal boilerplate."}]', '[{"question":"Does Claude train on Team or API data?","answer":"No. Claude Team, Enterprise, and commercial API inputs are excluded from model training by default."}]', 'perplexity-pro', 'UtilitiesApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'cl-1', 'claude', 'Ananya Rao', 'Staff Systems Architect', 5, 'Dec 1, 2026', 1, 'Projects plus Artifacts is our daily driver for RFC reviews and database schema migrations.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'ghost', 'Ghost', 'Publishing & CMS', 'design', 'Website Builders & Design', 'Ghost Review: Fast, open-source publishing with native memberships', 'Clean Node.js publishing engine with built-in newsletters, paid subscriptions, and 0% platform transaction fees.', 'For independent publications, engineering blogs, and membership businesses, Ghost delivers blazing TTFB, clean semantic SEO markup, and zero revenue cut.',
    9, 4.8, 680, '$0 / mo', 0,
    1, 1, 'Self-Host (MIT), Ghost(Pro) Cloud', 'Publications, newsletters & SEO blogs', 'https://ghost.org', 'ghost.org',
    'Nov 24, 2026', '2026-11-24', 'Best Open Source CMS', 0, '9 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"30-day Core Web Vitals & SEO audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Ghost editorial CMS and membership analytics view', '["MIT open-source with 0% transaction fees on paid memberships","Built-in XML sitemaps, Schema.org JSON-LD, and newsletter delivery","98+ Lighthouse performance scores on default themes"]', '["Less suited for complex non-editorial marketing landing pages","Managed Ghost(Pro) scales in price with subscriber count"]', '[{"criterion":"Core Web Vitals (LCP)","measuredResult":"0.9 s median mobile LCP","score":9.6},{"criterion":"Out-of-Box Technical SEO","measuredResult":"Auto JSON-LD + canonicals + RSS","score":9.5},{"criterion":"Ownership & Portability","measuredResult":"MIT Open Source + JSON export","score":9.7}]',
    '[{"name":"Self-Hosted","price":"$0 / mo","notes":"Full MIT open-source stack on your own server"},{"name":"Starter (Pro)","price":"$9 / mo","notes":"Managed hosting up to 500 members"},{"name":"Creator (Pro)","price":"$25 / mo","notes":"Custom themes, integrations, 1,000 members"}]', '[{"heading":"Built-in technical SEO without plugin bloat","body":"Unlike WordPress sites bogged down by 15 SEO and caching plugins, Ghost ships native canonical URLs, structured OpenGraph/Twitter tags, automatic sitemaps, and clean Handlebars HTML templates out of the box."}]', '[{"question":"Does Ghost charge a percentage of paid subscriptions?","answer":"No. Ghost takes 0% of your subscription revenue—you only pay standard Stripe processing fees."}]', 'webflow', 'WebApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'gh-1', 'ghost', 'Benita Lawson', 'Editorial Director', 4.8, 'Nov 17, 2026', 1, 'Moving off Substack to self-hosted Ghost saved us thousands in platform fees and doubled organic search traffic.'
    );
