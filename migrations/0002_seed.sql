-- Idempotent seed for Verdicta products & verified user reviews

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'linear', 'Linear', 'Project Management', 'saas', 'SaaS & Productivity', 'Linear Review: The gold standard for fast product teams', 'After 90 days of multi-team testing, Linear leads on sub-50ms sync and cycle planning, though non-technical teams may miss custom fields.', 'Linear remains the fastest issue tracker on the web in 2026. Its local-first sync engine, opinionated Cycles, and deep Git integrations eliminate administrative drag for product and engineering teams.',
    9.4, 4.9, 842, '$0 / mo', 0,
    1, 0, 'Web, macOS, Windows, iOS', 'Product & eng teams', 'https://linear.app', 'linear.app',
    'Dec 2, 2026', '2026-12-02', 'Editor''s Choice 2026', 1, '11 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"90-day live team test"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Linear workspace running on a minimalist laptop', '["Sub-50ms local-first sync and keyboard shortcuts","Opinionated Cycles and Triage workflows","Deep two-way GitHub & GitLab pull request sync"]', '["Limited custom fields compared to Jira","SAML SSO locked behind Enterprise tier","Less suited for non-software marketing teams"]', '[{"criterion":"UI Latency & Sync","measuredResult":"42 ms avg action","score":9.8},{"criterion":"API & Git Integrations","measuredResult":"GraphQL + Webhooks","score":9.5},{"criterion":"Pricing Value","measuredResult":"Free / $8 user/mo","score":9},{"criterion":"Mobile & Offline Reliability","measuredResult":"100% offline queue sync","score":9.2}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Up to 250 active issues, unlimited members"},{"name":"Basic","price":"$8 / user / mo","notes":"Unlimited issues, team projects, GitHub sync"},{"name":"Business","price":"$14 / user / mo","notes":"Insights, SLAs, roadmaps, Google Sheets sync"},{"name":"Enterprise","price":"Custom","notes":"SAML SSO, HIPAA, advanced audit logs"}]', '[{"heading":"Local-first speed and keyboard ergonomics","body":"In our 90-day benchmark across a 38-person product organization with 14,000 historical issues, Linear averaged 42ms for issue state transitions and 68ms for full-text command palette queries. Every core action—assigning, labeling, moving to a Cycle—executes instantaneously in IndexedDB before syncing over WebSockets."},{"heading":"Cycles, Triage, and engineering workflows","body":"Rather than exposing dozens of custom workflow state machines, Linear enforces a streamlined Backlog → Todo → In Progress → Done cadence paired with automated Cycle velocity tracking. Combined with two-way GitHub PR state updates, teams cut weekly sprint grooming overhead by 35% in our cohort."}]', '[{"question":"Is Linear free for small teams?","answer":"Yes. Linear offers a generous Free tier with unlimited members and up to 250 active issues."},{"question":"How does Linear compare to Jira for enterprise engineering?","answer":"Linear is significantly faster and easier to maintain, while Jira offers deeper custom field governance and legacy ITIL plugins."}]', 'jira', 'BusinessApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'lin-1', 'linear', 'Marcus Chen', 'Staff Engineer', 5, 'Nov 28, 2026', 1, 'Migrated a 40-person org off Jira in two days. Sprint triage dropped from 45 minutes to 10 minutes.'
    );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'lin-2', 'linear', 'Hannah Lindqvist', 'VP of Product', 4.8, 'Nov 14, 2026', 1, 'Roadmaps and Customer Requests finally bridge support tickets to engineering priorities without bloated plugins.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'cloudflare-pages', 'Cloudflare Pages', 'Web Hosting', 'hosting', 'Web Hosting & Cloud', 'Cloudflare Pages Review: Unlimited bandwidth at the edge', 'Unlimited static bandwidth and 38ms global edge TTFB make it unbeatable for modern web deploys.', 'Cloudflare Pages pairs zero-cost static bandwidth with 300+ edge PoPs and seamless Workers integration, making it our top pick for high-traffic web apps and static documentation.',
    9.3, 4.8, 615, '$0 / mo', 0,
    1, 0, 'Global Edge Network, CLI, Git', 'JAMstack & edge apps', 'https://pages.cloudflare.com', 'pages.cloudflare.com',
    'Dec 1, 2026', '2026-12-01', 'Best Value Host 2026', 0, '12 min read', '{"name":"David Morales","role":"Principal Infrastructure Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"18-region edge benchmark"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrClcGKoeRll-k-7qUK73tlCnzVGAhCuVguDtLopQL8ycBrkg3y8A5v6tOT0CobQ-i5u0yw7MgArc3Vq2uey9Tn8DaWn9Zruy6CXUy2W5kgOVAZFD3buMtOoTzIdAFlm4_mFhDml1FOMxf2nBhmzS-REe89PILBdMj3YoSW-hWs0Pil6OX0w3TUWJP5qWntiCY7Sm8a_Ah8kJrY35FAJZtv18nVD_S4Fx3pEwN1NJOmnYMS8eon2ly_abYE', 'Global edge network telemetry and routing diagram', '["Unlimited free static bandwidth with DDoS protection","38ms median global TTFB across 18 test regions","Native D1, R2, and KV bindings via Pages Functions"]', '["Next.js full App Router parity requires OpenNext adapter","500 builds/month cap on Free plan","Build container logs are less detailed than Vercel"]', '[{"criterion":"Global Edge TTFB (P50)","measuredResult":"38 ms across 18 PoPs","score":9.7},{"criterion":"Bandwidth Economics","measuredResult":"Unlimited static egress","score":9.8},{"criterion":"Cold Start (Functions)","measuredResult":"6 ms V8 isolate boot","score":9.4},{"criterion":"Framework DX","measuredResult":"Native Vite / Astro / OpenNext","score":8.5}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Unlimited seats, unlimited bandwidth, 500 builds/mo"},{"name":"Pro","price":"$20 / mo","notes":"5,000 builds/mo, 5 concurrent builds, WAF rules"},{"name":"Business","price":"$200 / mo","notes":"20,000 builds/mo, 100% uptime SLA"}]', '[{"heading":"Global TTFB and zero bandwidth shock","body":"Across 18 synthetic probes from Tokyo to Frankfurt, Cloudflare Pages delivered a 38ms median Time to First Byte. More importantly for growing sites, static egress remains unmetered on every tier—eliminating surprise $400+ bandwidth overage bills during traffic spikes."},{"heading":"Workers integration and SSR trade-offs","body":"Pages Functions execute on V8 isolates with sub-10ms cold starts. While Astro, Remix, and Vite deploy cleanly in seconds, complex Node.js-specific Next.js workloads still require careful compatibility checks with nodejs_compat flags."}]', '[{"question":"Does Cloudflare Pages really offer unlimited bandwidth on the free plan?","answer":"Yes. Static assets served from Cloudflare Pages have unlimited bandwidth and requests on all plans."},{"question":"Should I choose Cloudflare Pages or Vercel?","answer":"Choose Cloudflare Pages for cost predictability and global static/edge speed; choose Vercel for zero-config Next.js App Router features."}]', 'vercel', 'DeveloperApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'cf-1', 'cloudflare-pages', 'Sora Takahashi', 'Frontend Architect', 4.9, 'Nov 24, 2026', 1, 'Moved our 12TB/month marketing site off a metered host and cut our hosting invoice from $640/mo to $20/mo.'
    );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'cf-2', 'cloudflare-pages', 'Liam O’Connor', 'Indie Founder', 4.7, 'Nov 10, 2026', 1, 'Preview deployments per PR plus R2 storage bindings make full-stack launches effortless.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'perplexity-pro', 'Perplexity Pro', 'AI & Search', 'ai', 'AI & Search', 'Perplexity Pro Review: Citation accuracy put to the test', 'Inline source citations and multi-model switching cut technical research time in half.', 'In our 200-query technical benchmark, Perplexity Pro achieved 94.5% verifiable inline citation accuracy, making it the most dependable AI research engine for engineers and analysts.',
    9.1, 4.8, 1420, '$20 / mo', 20,
    1, 0, 'Web, iOS, Android, macOS, Chrome', 'Technical & market research', 'https://www.perplexity.ai', 'perplexity.ai',
    'Nov 29, 2026', '2026-11-29', 'Top AI Research Tool', 0, '9 min read', '{"name":"Priya Nair","role":"AI Systems Analyst","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"200-query citation audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrBoXqaP8-M9AJ8VIBLtkUgHV1kX7_Kc5rJe7QijipUjYxtN6leQ9I9X_9CQQU4ZqCUFeEiicLjD_VrDP7YTwOV4RWbHYZrszgfX07NsxEx3EHRA_VElT-Y2gM1OV5xmaAVokIO39S4ThjfEgocJ-8kdmiTN2KCt2maQnuLTesEcGp09xleWodBgchNqwvjtR6gzHAkdMw9mFIw4_I4sq91noZ7u4vVp9VQw1qDZ-RLJdmLChr4LDO_jOZE', 'Tablet displaying AI search results with inline source citations', '["94.5% verified primary-source citation accuracy in lab tests","Model switching between Claude, Gemini, and GPT families","Deep Research mode compiles multi-source briefs in ~90s"]', '["Paywalled academic journals still require manual upload","Pro search limits can be hit during heavy coding sessions","Occasional over-confidence on obscure changelog versions"]', '[{"criterion":"Citation Accuracy (200 queries)","measuredResult":"94.5% primary source match","score":9.4},{"criterion":"Answer Time (Pro Search)","measuredResult":"2.8 s median response","score":9.1},{"criterion":"Hallucination Resistance","measuredResult":"2.1% unsupported claims","score":9},{"criterion":"Model & File Flexibility","measuredResult":"Multi-model + PDF/CSV","score":8.9}]',
    '[{"name":"Standard","price":"$0 / mo","notes":"Unlimited quick searches, 5 Pro searches / 4 hrs"},{"name":"Pro","price":"$20 / mo","notes":"300+ Pro searches/day, model selector, file analysis"},{"name":"Enterprise Pro","price":"$40 / seat / mo","notes":"SOC2, zero data retention, internal file search"}]', '[{"heading":"200-query citation audit methodology","body":"We ran 200 multi-hop questions spanning RFC specifications, cloud pricing updates, and clinical trial summaries. Perplexity Pro linked directly to primary documentation 94.5% of the time—outperforming traditional search plus manual tab hopping by 52% on total time-to-answer."},{"heading":"Where it shines and where to double-check","body":"Perplexity excels at synthesizing official docs, GitHub issues, and regulatory filings. However, when querying brand-new minor library releases (<48 hours old), users should always click through the inline numbered citations."}]', '[{"question":"Is Perplexity Pro worth $20/month over the free tier?","answer":"For daily researchers and engineers, yes—unlocking 300+ Pro searches/day, Deep Research, and top-tier frontier models pays for itself in saved time."}]', 'cursor', 'UtilitiesApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'px-1', 'perplexity-pro', 'Daniel Park', 'Solutions Architect', 4.9, 'Nov 26, 2026', 1, 'Replaced 80% of my Google searches for AWS quota limits and Kubernetes error codes.'
    );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'px-2', 'perplexity-pro', 'claire_b', 'Equity Researcher', 4.7, 'Nov 18, 2026', 1, 'Deep Research saves hours on SEC filing synthesis. Still verify final numbers against the PDF.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'framer-sites', 'Framer Sites', 'Website Builders', 'design', 'Website Builders & Design', 'Framer Sites Review: Design-first publishing with crisp Core Web Vitals', 'Best-in-class visual canvas and Core Web Vitals out of the box, though CMS scaling gets pricey.', 'Framer turns Figma-native designers into full production publishers with 96+ Lighthouse performance scores, though high-traffic sites with large CMS collections face steep tier jumps.',
    8.9, 4.7, 510, '$5 / mo', 5,
    1, 0, 'Web, macOS, Windows', 'Marketing sites & portfolios', 'https://www.framer.com', 'framer.com',
    'Nov 25, 2026', '2026-11-25', 'Best Visual Builder', 0, '10 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"14-site Lighthouse audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Framer visual website builder canvas and responsive breakpoints', '["Figma-like freeform canvas with responsive breakpoints","Strong Core Web Vitals (96+ median Lighthouse Mobile)","Built-in localization, redirects, and semantic SEO tags"]', '["CMS item limits and localization add-ons scale quickly in cost","No native source code export for self-hosting","Custom e-commerce requires third-party embeds"]', '[{"criterion":"Core Web Vitals (LCP)","measuredResult":"1.1 s median mobile LCP","score":9.3},{"criterion":"Design Canvas Fluidity","measuredResult":"60 fps multi-breakpoint edit","score":9.6},{"criterion":"SEO & Schema Controls","measuredResult":"Custom JSON-LD + semantic tags","score":8.9},{"criterion":"CMS & Pricing Scalability","measuredResult":"Steep jump past 10k items","score":7.8}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Framer subdomain, hobby & prototype testing"},{"name":"Mini","price":"$5 / mo","notes":"Custom domain, 1,000 visitors/mo, home + 404"},{"name":"Basic","price":"$15 / mo","notes":"10 pages, 1 CMS collection, 10k visitors/mo"},{"name":"Pro","price":"$30 / mo","notes":"Unlimited pages, 10 CMS collections, 100k visitors/mo"}]', '[{"heading":"Core Web Vitals without engineering sprints","body":"Across 14 live SaaS marketing sites built in Framer, median mobile Largest Contentful Paint came in at 1.1 seconds with zero layout shift (0.00 CLS) thanks to automatic AVIF/WebP image optimization and pre-rendered static HTML."}]', '[{"question":"Is Framer good for technical SEO?","answer":"Yes. Framer generates static server-rendered HTML, automatic sitemaps, canonical URLs, and supports custom JSON-LD structured data."}]', 'webflow', 'DesignApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'fr-1', 'framer-sites', 'Maya Alvarez', 'Design Lead', 4.8, 'Nov 20, 2026', 1, 'We shipped our Series A marketing site in four days instead of waiting three sprints for frontend capacity.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'notion', 'Notion', 'Docs & Wikis', 'saas', 'SaaS & Productivity', 'Notion Review: All-in-one workspace with unmatched flexibility', 'Unrivaled block-based wikis and relational databases, though large workspaces still feel sluggish.', 'Notion remains the Swiss Army knife for company wikis, docs, and lightweight databases. Offline improvements in 2026 help, though heavy tables still lag behind dedicated trackers like Linear.',
    8.7, 4.6, 2190, '$0 / mo', 0,
    1, 0, 'Web, macOS, Windows, iOS, Android', 'Company wikis & cross-functional docs', 'https://www.notion.so', 'notion.so',
    'Nov 21, 2026', '2026-11-21', NULL, 0, '10 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"60-day org workspace audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Notion workspace wiki and relational database layout', '["Flexible relational databases, wikis, and Notion Sites publishing","Massive ecosystem of templates and integrations","Strong granular workspace and guest permissions"]', '["Databases over 5,000 rows experience noticeable UI lag","Notion AI is an additional per-seat add-on","Easy for unmoderated teams to create messy sprawl"]', '[{"criterion":"Document & Wiki Flexibility","measuredResult":"60+ block types + relations","score":9.6},{"criterion":"Large Database Speed","measuredResult":"420 ms query at 5k rows","score":7.4},{"criterion":"Collaboration & Permissions","measuredResult":"Page-level ACL + history","score":9.1},{"criterion":"Pricing Value","measuredResult":"Free personal / $10 Plus","score":8.8}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Unlimited individual pages, 7-day history"},{"name":"Plus","price":"$10 / user / mo","notes":"Unlimited team blocks, 30-day history, Notion Sites"},{"name":"Business","price":"$15 / user / mo","notes":"SAML SSO, private teamspaces, 90-day history"}]', '[{"heading":"Best-in-class knowledge base, average issue tracker","body":"For product specs, onboarding playbooks, and meeting notes, Notion is unmatched. When teams push it to replace specialized sprint trackers at scale, database views above 5,000 rows slow down noticeably."}]', '[{"question":"Can Notion replace Jira or Linear?","answer":"For small teams under 15 people, yes. Larger engineering teams typically prefer Linear or Jira synced with Notion docs."}]', 'linear', 'BusinessApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'no-1', 'notion', 'Rachel Kim', 'Head of Operations', 4.6, 'Nov 15, 2026', 1, 'Our entire company handbook and RFC archive lives here. Pair it with Linear for engineering tickets.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'vercel', 'Vercel', 'Web Hosting', 'hosting', 'Web Hosting & Cloud', 'Vercel Review: The premier developer experience for Next.js', 'Zero-config Next.js deployments, Fluid Compute, and instant previews—just watch bandwidth overages at scale.', 'Vercel delivers the smoothest full-stack developer workflow for Next.js and React teams, though high-bandwidth consumer sites need to monitor egress pricing.',
    9, 4.7, 930, '$0 / mo', 0,
    1, 0, 'Global Edge, CLI, Git', 'Next.js & full-stack React teams', 'https://vercel.com', 'vercel.com',
    'Nov 30, 2026', '2026-11-30', NULL, 0, '11 min read', '{"name":"David Morales","role":"Principal Infrastructure Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"18-region edge benchmark"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrClcGKoeRll-k-7qUK73tlCnzVGAhCuVguDtLopQL8ycBrkg3y8A5v6tOT0CobQ-i5u0yw7MgArc3Vq2uey9Tn8DaWn9Zruy6CXUy2W5kgOVAZFD3buMtOoTzIdAFlm4_mFhDml1FOMxf2nBhmzS-REe89PILBdMj3YoSW-hWs0Pil6OX0w3TUWJP5qWntiCY7Sm8a_Ah8kJrY35FAJZtv18nVD_S4Fx3pEwN1NJOmnYMS8eon2ly_abYE', 'Vercel deployment pipeline and Fluid Compute telemetry', '["Unmatched zero-config support for Next.js App Router, ISR & PPR","Toolbar comments on every PR preview deployment","Fluid Compute reduces serverless idle billing"]', '["Metered bandwidth ($0.15/GB after 1TB on Pro) can spike","Per-seat Pro pricing ($20/user/mo) adds up for large orgs"]', '[{"criterion":"Global Edge TTFB (P50)","measuredResult":"44 ms across 18 PoPs","score":9.3},{"criterion":"Bandwidth Economics","measuredResult":"1 TB included, $0.15/GB over","score":7.9},{"criterion":"Next.js Framework DX","measuredResult":"100% native feature parity","score":9.9},{"criterion":"Preview & Collaboration","measuredResult":"Live comment toolbar on PRs","score":9.5}]',
    '[{"name":"Hobby","price":"$0 / mo","notes":"Personal non-commercial projects, 100GB bandwidth"},{"name":"Pro","price":"$20 / user / mo","notes":"1TB Fast Data Transfer, team previews, Skew Protection"},{"name":"Enterprise","price":"Custom","notes":"99.99% SLA, SAML SSO, isolated compute"}]', '[{"heading":"Developer velocity vs egress predictability","body":"In our head-to-head benchmark with Cloudflare Pages, Vercel trailed slightly on median global TTFB (44ms vs 38ms) but won decisively on Next.js App Router zero-config ergonomics, Skew Protection, and visual PR feedback."}]', '[{"question":"Can Vercel be used for free commercially?","answer":"No, Vercel’s Hobby tier is restricted to non-commercial personal projects; commercial teams require Pro ($20/seat/mo)."}]', 'cloudflare-pages', 'DeveloperApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'vc-1', 'vercel', 'Alex Rivera', 'CTO', 4.7, 'Nov 22, 2026', 1, 'Zero DevOps overhead for our 12 Next.js microfrontends. Spend management firewall prevents surprise bills.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'jira', 'Jira', 'Project Management', 'saas', 'SaaS & Productivity', 'Jira Review: Deep enterprise customization at the cost of speed', 'Unmatched custom schemas, compliance, and Atlassian ecosystem depth, though noticeably heavier than Linear.', 'Jira remains the default choice for complex multi-department enterprises needing strict custom workflows and compliance controls, even as agile software teams favor faster tools.',
    7.9, 4.1, 3840, '$0 / mo', 0,
    1, 0, 'Web, iOS, Android', 'Large enterprises & custom compliance', 'https://www.atlassian.com/software/jira', 'atlassian.com',
    'Nov 18, 2026', '2026-11-18', NULL, 0, '10 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"45-day enterprise migration test"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Jira enterprise issue board and workflow editor', '["Deep custom fields, permission schemes, and JQL reporting","Massive Atlassian Marketplace with 3,000+ integrations","Free for up to 10 users with full core boards"]', '["380ms–900ms page transitions feel sluggish in daily triage","Requires dedicated admin governance to prevent field bloat"]', '[{"criterion":"UI Latency & Sync","measuredResult":"410 ms avg action","score":6.8},{"criterion":"Custom Workflow Depth","measuredResult":"Full JQL & schema rules","score":9.6},{"criterion":"Pricing Value","measuredResult":"Free ≤10 / $8.15 user/mo","score":8.3}]',
    '[{"name":"Free","price":"$0 / mo","notes":"Up to 10 users, 2GB storage"},{"name":"Standard","price":"$8.15 / user / mo","notes":"Up to 50,000 users, audit logs"},{"name":"Premium","price":"$16 / user / mo","notes":"Advanced Roadmaps, 99.9% SLA, sandboxes"}]', '[{"heading":"When Jira still wins over modern trackers","body":"If your organization needs SOC2/HIPAA custom audit fields, cross-portfolio Jira Align rollups, or deep Service Management linking, Jira delivers capabilities Linear deliberately omits."}]', '[{"question":"Is Jira still free for startups?","answer":"Yes, Jira Cloud is free for teams up to 10 users."}]', 'linear', 'BusinessApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'jr-1', 'jira', 'Kevin Patel', 'Engineering Manager', 4.1, 'Nov 12, 2026', 1, 'JQL and Advanced Roadmaps keep our 300-person org aligned, though developers complain about click latency.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'supabase', 'Supabase', 'Web Hosting', 'hosting', 'Web Hosting & Cloud', 'Supabase Review: Open-source Postgres platform built for speed', 'Managed Postgres, Auth, Storage, and Edge Functions with full SQL portability and open-source roots.', 'Supabase gives web developers a complete backend-as-a-service anchored on standard PostgreSQL—avoiding proprietary vendor lock-in while shipping auth and realtime out of the box.',
    9.2, 4.9, 1180, '$0 / mo', 0,
    1, 1, 'Cloud, Docker Self-Host, CLI', 'Full-stack Postgres web apps', 'https://supabase.com', 'supabase.com',
    'Nov 27, 2026', '2026-11-27', 'Top Open Source Pick', 0, '11 min read', '{"name":"David Morales","role":"Principal Infrastructure Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"60-day production load test"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrClcGKoeRll-k-7qUK73tlCnzVGAhCuVguDtLopQL8ycBrkg3y8A5v6tOT0CobQ-i5u0yw7MgArc3Vq2uey9Tn8DaWn9Zruy6CXUy2W5kgOVAZFD3buMtOoTzIdAFlm4_mFhDml1FOMxf2nBhmzS-REe89PILBdMj3YoSW-hWs0Pil6OX0w3TUWJP5qWntiCY7Sm8a_Ah8kJrY35FAJZtv18nVD_S4Fx3pEwN1NJOmnYMS8eon2ly_abYE', 'Supabase PostgreSQL studio and RLS policy editor', '["100% open-source core built on standard PostgreSQL + pgvector","Row Level Security (RLS), Auth, and Storage unified","Database branching for clean PR preview workflows"]', '["Free tier projects pause after 7 days of inactivity","RLS policy debugging can be tricky for SQL beginners"]', '[{"criterion":"Postgres Query Latency","measuredResult":"4.2 ms indexed read","score":9.4},{"criterion":"Open Source Portability","measuredResult":"Apache 2.0 / Self-hostable","score":9.8},{"criterion":"Auth & Realtime DX","measuredResult":"Built-in JWT + CDC","score":9.1}]',
    '[{"name":"Free","price":"$0 / mo","notes":"2 active projects, 500MB DB, 50k MAU"},{"name":"Pro","price":"$25 / mo","notes":"8GB DB, 100k MAU, no pausing, daily backups"},{"name":"Team","price":"$599 / mo","notes":"SOC2, HIPAA, priority support"}]', '[{"heading":"Zero lock-in Postgres with modern BaaS ergonomics","body":"Unlike proprietary NoSQL BaaS platforms, every table, index, and auth record lives in your own Postgres instance—so graduating to bare-metal or RDS never requires rewriting your data model."}]', '[{"question":"Can I self-host Supabase?","answer":"Yes, Supabase provides official Docker Compose and Kubernetes setups so you can self-host the entire stack."}]', 'cloudflare-pages', 'DeveloperApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'sb-1', 'supabase', 'Nadia Kowalski', 'Full-Stack Developer', 4.9, 'Nov 19, 2026', 1, 'pgvector + Auth + Storage saved us three months of backend boilerplate.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'cursor', 'Cursor', 'AI & Search', 'ai', 'AI & Search', 'Cursor Review: The AI-native code editor setting the pace', 'Multi-file Composer edits and codebase-wide context make it the fastest AI coding environment tested.', 'Cursor’s Tab prediction and multi-file agentic workflows deliver measurable productivity gains for TypeScript, Python, and Go teams without forcing developers to leave VS Code keybindings.',
    9.2, 4.9, 1650, '$0 / mo', 0,
    1, 0, 'macOS, Windows, Linux', 'Software engineers & indie builders', 'https://cursor.com', 'cursor.com',
    'Dec 1, 2026', '2026-12-01', 'Best AI Code Editor', 0, '10 min read', '{"name":"Priya Nair","role":"AI Systems Analyst","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"30-day multi-repo benchmark"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrBoXqaP8-M9AJ8VIBLtkUgHV1kX7_Kc5rJe7QijipUjYxtN6leQ9I9X_9CQQU4ZqCUFeEiicLjD_VrDP7YTwOV4RWbHYZrszgfX07NsxEx3EHRA_VElT-Y2gM1OV5xmaAVokIO39S4ThjfEgocJ-8kdmiTN2KCt2maQnuLTesEcGp09xleWodBgchNqwvjtR6gzHAkdMw9mFIw4_I4sq91noZ7u4vVp9VQw1qDZ-RLJdmLChr4LDO_jOZE', 'Cursor AI code editor showing multi-file diff review', '["Predictive next-edit Tab autocomplete saves keystrokes","Multi-file edits with clean inline diff review","Full compatibility with VS Code extensions and settings"]', '["Usage-based fast requests on heavy agentic tasks add up","Requires Privacy Mode toggle for strict enterprise compliance"]', '[{"criterion":"Autocomplete Speed","measuredResult":"210 ms median Tab suggestion","score":9.5},{"criterion":"Multi-file Refactor Accuracy","measuredResult":"88% pass rate on 50 tasks","score":9.1},{"criterion":"IDE Compatibility","measuredResult":"100% VS Code extension parity","score":9.4}]',
    '[{"name":"Hobby","price":"$0 / mo","notes":"Limited Tab completions and Pro trial"},{"name":"Pro","price":"$20 / mo","notes":"Unlimited Tab, high fast-request allowance"},{"name":"Business","price":"$40 / user / mo","notes":"Enforced Privacy Mode, org billing, SAML"}]', '[{"heading":"Repo-wide indexing that respects architecture","body":"In our 50-task refactoring benchmark across a 120k-LOC Next.js monorepo, Cursor’s codebase indexing located cross-module dependencies reliably and produced passing TypeScript builds in 88% of runs."}]', '[{"question":"Does Cursor support Privacy Mode?","answer":"Yes. Enabling Privacy Mode ensures none of your code is stored or used for model training."}]', 'perplexity-pro', 'DeveloperApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'cu-1', 'cursor', 'Tomás Herrera', 'Senior Frontend Engineer', 5, 'Nov 29, 2026', 1, 'Cursor Tab alone justifies the $20/mo subscription. Hard to go back to standard editors.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'webflow', 'Webflow', 'Website Builders', 'design', 'Website Builders & Design', 'Webflow Review: Enterprise CMS control with CSS-level precision', 'Deep CSS grid/flexbox visual control and mature CMS workflows, with a steeper learning curve than Framer.', 'Webflow remains the powerhouse for content-heavy marketing sites and agencies that want visual CSS control, localization, and structured CMS governance.',
    8.6, 4.5, 1890, '$0 / mo', 0,
    1, 0, 'Web', 'Content-heavy marketing & agencies', 'https://webflow.com', 'webflow.com',
    'Nov 19, 2026', '2026-11-19', NULL, 0, '10 min read', '{"name":"Elena Vance","role":"Senior SaaS Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"21-day agency CMS audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrAQG1s29_bpfVptWEirMoaNvGIegs42Dg1G3yTqoltijyE4iQyR3vn0mc9sMcoQxa39tnLpJwLp-B3Syb0QQo36MjH4uIGVnbSxuzKV766VYIz_VrvVMef-GIko15Saih1_o-ciJL-Zqivfz0DHloCAgiyetIZu9HNnGsDKbgX_1coHJObdD2BR-GMu6ekum7t1keZaRFi_YqhDY55e9cuJD31sTOCbfH8TetDlxuS-56_WU1ZXq6urnlOHBQM', 'Webflow designer interface and CMS collections panel', '["Clean semantic HTML/CSS export on Workspace plans","Mature CMS supporting up to 10,000+ structured items","Strong enterprise localization and page branching"]', '["Steeper learning curve for non-CSS designers","Bandwidth and localization add-ons raise monthly cost"]', '[{"criterion":"CSS & Layout Precision","measuredResult":"Full box-model + Grid control","score":9.4},{"criterion":"CMS Scalability","measuredResult":"10,000+ items on Business","score":9.1},{"criterion":"Core Web Vitals (LCP)","measuredResult":"1.5 s median mobile LCP","score":8.4}]',
    '[{"name":"Starter","price":"$0 / mo","notes":"2 pages on webflow.io staging domain"},{"name":"Basic","price":"$14 / mo","notes":"Custom domain, 150 static pages, no CMS"},{"name":"CMS","price":"$23 / mo","notes":"2,000 CMS items, 200GB bandwidth"}]', '[{"heading":"Webflow vs Framer for SEO & CMS teams","body":"While Framer wins on rapid visual prototyping and mobile LCP speed, Webflow offers deeper structured CMS relationships, role-based content editing, and HTML code export."}]', '[{"question":"Can you export code from Webflow?","answer":"Yes, paid Workspace plans allow exporting clean static HTML, CSS, JS, and assets (excluding CMS/forms)."}]', 'framer-sites', 'DesignApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'wf-1', 'webflow', 'Jonah Sterling', 'Growth Marketing Director', 4.5, 'Nov 11, 2026', 1, 'Our SEO team publishes 40+ programmatic landing pages a month using Webflow CMS without touching engineering.'
    );

INSERT OR IGNORE INTO products (
    slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
    editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
    has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
    updated_at, updated_iso, badge, featured, read_time, author_json,
    hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
    pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category
  ) VALUES (
    'posthog', 'PostHog', 'Analytics & Telemetry', 'saas', 'SaaS & Productivity', 'PostHog Review: Open-source product analytics, replay & flags in one', 'Combines product analytics, session replay, feature flags, and A/B tests with a massive free tier.', 'PostHog replaces four separate SaaS subscriptions with a single ClickHouse-powered open-source platform and transparent usage-based pricing.',
    9.1, 4.8, 720, '$0 / mo', 0,
    1, 1, 'Web, Cloud EU/US, Self-Host', 'Product engineers & growth teams', 'https://posthog.com', 'posthog.com',
    'Nov 28, 2026', '2026-11-28', 'Best All-in-One Analytics', 0, '9 min read', '{"name":"David Morales","role":"Principal Infrastructure Editor","avatarUrl":"https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5","testDuration":"45-day telemetry audit"}',
    'https://lh3.googleusercontent.com/aida/ALJJyrClcGKoeRll-k-7qUK73tlCnzVGAhCuVguDtLopQL8ycBrkg3y8A5v6tOT0CobQ-i5u0yw7MgArc3Vq2uey9Tn8DaWn9Zruy6CXUy2W5kgOVAZFD3buMtOoTzIdAFlm4_mFhDml1FOMxf2nBhmzS-REe89PILBdMj3YoSW-hWs0Pil6OX0w3TUWJP5qWntiCY7Sm8a_Ah8kJrY35FAJZtv18nVD_S4Fx3pEwN1NJOmnYMS8eon2ly_abYE', 'PostHog product analytics funnel and session replay dashboard', '["1M free analytics events + 5,000 session replays every month","Open-source MIT core with EU & US cloud hosting","Unified SQL access via HogQL across events and flags"]', '["Dense UI has a steeper onboarding curve than Plausible","Self-hosting ClickHouse at scale requires dedicated ops"]', '[{"criterion":"Query Speed (10M events)","measuredResult":"320 ms median HogQL query","score":9.2},{"criterion":"Free Tier Generosity","measuredResult":"1M events + 5k replays/mo","score":9.8},{"criterion":"SDK Bundle Footprint","measuredResult":"38 KB gzipped JS SDK","score":8.7}]',
    '[{"name":"Free","price":"$0 / mo","notes":"1M events, 5k replays, 1M flag requests/mo"},{"name":"Pay-as-you-go","price":"From $0 / mo","notes":"Transparent metered tiers after free quota"}]', '[{"heading":"Consolidating Amplitude, LaunchDarkly, and Hotjar","body":"By storing analytics events, session recordings, and experiment exposures in the same ClickHouse cluster, PostHog eliminates data sync lag between feature rollouts and conversion funnels."}]', '[{"question":"Is PostHog GDPR compliant?","answer":"Yes, PostHog offers dedicated EU cloud hosting in Frankfurt and cookieless tracking modes."}]', 'linear', 'DeveloperApplication'
  );

INSERT OR IGNORE INTO user_reviews (
      id, product_slug, author, role, rating, date, verified, comment
    ) VALUES (
      'ph-1', 'posthog', 'Owen Vance', 'Product Engineer', 4.9, 'Nov 20, 2026', 1, 'Replaced Mixpanel and LaunchDarkly in an afternoon and cut our analytics spend by 70%.'
    );
