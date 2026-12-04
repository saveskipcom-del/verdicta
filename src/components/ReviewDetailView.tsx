import { headers } from 'next/headers';
import {
  SITE_URL,
  getProductVisitUrl,
  getReviewPublicUrl,
  type ProductReview,
} from '@/data/reviews';
import { buildReviewJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { EditorialImage } from '@/components/EditorialImage';
import {
  ReviewEvaluationTabs,
  TrustBadgeEmbedButton,
  UserReviewsSection,
} from '@/components/ReviewDetailClient';
import { TrustStars } from '@/components/TrustStars';

interface ReviewDetailViewProps {
  review: ProductReview;
  alternatives: ProductReview[];
}

export async function ReviewDetailView({ review, alternatives }: ReviewDetailViewProps) {
  const hdrs = await headers();
  const rawHost = (hdrs.get('host') || '').split(':')[0].toLowerCase();
  const isSubdomain = rawHost.endsWith('.verdicta.org') && rawHost !== 'verdicta.org';
  const portalHref = (path: string) => (isSubdomain ? `${SITE_URL}${path}` : path);

  const visitUrl = getProductVisitUrl(review);
  const visitRel = review.affiliateUrl
    ? 'noopener noreferrer nofollow sponsored'
    : 'noopener noreferrer nofollow';
  const seoHeadline =
    review.tagline.toLowerCase().includes(review.name.toLowerCase()) &&
    /\breview\b/i.test(review.tagline)
      ? review.tagline
      : `${review.name} Review: ${review.tagline}`;

  return (
    <>
      <JsonLd data={buildReviewJsonLd(review)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        {/* SEO Breadcrumb (subdomain-safe) */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          <a href={portalHref('/')} className="hover:text-light-primary dark:hover:text-dark-primary">
            <span className="font-label text-label-md">Home</span>
          </a>
          <span aria-hidden="true">/</span>
          <a
            href={portalHref(`/categories/${review.category}`)}
            className="hover:text-light-primary dark:hover:text-dark-primary"
          >
            <span className="font-label text-label-md">{review.categoryLabel}</span>
          </a>
          <span aria-hidden="true">/</span>
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            {review.name} ({review.websiteDomain}) Review
          </span>
        </nav>

        {/* Article Grid: 8 cols main review + 4 cols sticky verdict card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <article className="lg:col-span-8 flex flex-col gap-gutter-xl">
            <header className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {review.badge && (
                  <span className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                    <span
                      className="material-symbols-outlined material-symbols-filled text-[16px]"
                      aria-hidden="true"
                    >
                      verified
                    </span>
                    <span className="font-label text-label-sm">{review.badge}</span>
                  </span>
                )}
                <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary px-2.5 py-0.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  {getReviewPublicUrl(review).replace(/^https?:\/\//, '')}
                </span>
                {review.claimed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm border bg-[#00B67A]/10 text-[#008A5C] dark:text-[#4AE3A8] border-[#00B67A]/40">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      verified
                    </span>
                    Claimed profile
                  </span>
                ) : (
                  <a
                    href={portalHref(`/claim?product=${review.slug}`)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm border bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary hover:text-light-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      domain
                    </span>
                    Unclaimed · Claim profile
                  </a>
                )}
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Updated {review.updatedAt}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <TrustStars rating={review.userRating} size="md" showLabel showScore />
                <a
                  href="#user-reviews"
                  className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary hover:underline"
                >
                  ({review.userReviewCount.toLocaleString()} reviews)
                </a>
              </div>

              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {seoHeadline}
              </h1>

              <div className="flex items-center gap-gutter-md">
                <EditorialImage
                  src={review.author.avatarUrl}
                  alt={review.author.name}
                  fallbackLabel={review.author.name[0]}
                  className="w-10 h-10 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                />
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    {review.author.name} · {review.author.role}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {review.author.testDuration} · {review.readTime}
                  </span>
                </div>
              </div>
            </header>

            {/* Mobile Verdict CTA Card */}
            <section className="lg:hidden p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    Editorial Score
                  </span>
                  <span className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                    {review.editorialScore.toFixed(1)} / 10
                  </span>
                </div>
                <a href="#user-reviews" className="text-right hover:underline">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    User Rating
                  </span>
                  <span className="font-headline text-headline-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                    {review.userRating.toFixed(1)} ★ ({review.userReviewCount.toLocaleString()})
                  </span>
                </a>
              </div>
              <a
                href={visitUrl}
                target="_blank"
                rel={visitRel}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
              >
                <span className="font-label text-label-lg">Visit {review.websiteDomain}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            </section>

            <EditorialImage
              src={review.heroImageUrl}
              alt={review.heroImageAlt}
              fallbackLabel={`${review.name} Interface`}
              priority
              className="w-full h-48 sm:h-56 lg:h-80 object-cover rounded-md border border-light-outline-variant dark:border-dark-outline-variant"
            />

            {/* Editorial Verdict Summary */}
            <section
              aria-labelledby="verdict-summary-heading"
              className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
            >
              <h2
                id="verdict-summary-heading"
                className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary"
              >
                Bottom Line Verdict
              </h2>
              <p className="font-body text-body-md lg:text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty">
                {review.editorialVerdict}
              </p>
            </section>

            {/* Pros & Cons Grid */}
            <section aria-labelledby="pros-cons-heading" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <h2 id="pros-cons-heading" className="sr-only">
                Pros and Cons
              </h2>
              <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs text-light-secondary dark:text-dark-secondary">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    check_circle
                  </span>
                  <h3 className="font-headline text-headline-sm">What we liked</h3>
                </div>
                <ul className="flex flex-col gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {review.pros.map((pro) => (
                    <li key={pro} className="font-body text-body-md">
                      • {pro}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs text-light-tertiary dark:text-dark-tertiary">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    error
                  </span>
                  <h3 className="font-headline text-headline-sm">Trade-offs</h3>
                </div>
                <ul className="flex flex-col gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {review.cons.map((con) => (
                    <li key={con} className="font-body text-body-md">
                      • {con}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Tabbed Lab Benchmarks & Pricing Breakdown */}
            <ReviewEvaluationTabs review={review} />

            {/* Long-Form Editorial Analysis */}
            <section aria-labelledby="deep-dive-heading" className="flex flex-col gap-gutter-lg">
              <h2
                id="deep-dive-heading"
                className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
              >
                {review.name} Lab Testing &amp; In-Depth Review
              </h2>
              {review.longFormSections.map((sec) => (
                <div key={sec.heading} className="flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    {sec.heading}
                  </h3>
                  {sec.body
                    .split(/\n\n+/)
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p
                        key={idx}
                        className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed"
                      >
                        {para}
                      </p>
                    ))}
                </div>
              ))}
            </section>

            {/* SEO FAQ Accordion/List */}
            {review.faqs.length > 0 && (
              <section
                aria-labelledby="faq-heading"
                className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant"
              >
                <h2
                  id="faq-heading"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
                >
                  {review.name} Frequently Asked Questions
                </h2>
                <div className="flex flex-col gap-gutter-md">
                  {review.faqs.map((faq) => (
                    <div
                      key={faq.question}
                      className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-xs"
                    >
                      <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                        {faq.question}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Verified User Reviews Section directly after FAQs */}
            <UserReviewsSection review={review} />
          </article>

          {/* Sticky Right Sidebar: Hybrid Verdict Scorecard */}
          <aside className="hidden lg:flex lg:col-span-4 lg:sticky lg:top-24 flex-col gap-gutter-lg">
            <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-hero flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-col">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Verdicta Score
                  </span>
                  <span className="font-display text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
                    {review.editorialScore.toFixed(1)}
                  </span>
                </div>
                <a href="#user-reviews" className="text-right flex flex-col items-end gap-1 group">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Verdicta TrustScore
                  </span>
                  <TrustStars rating={review.userRating} size="sm" showLabel showScore />
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums group-hover:text-light-primary">
                    {review.userReviewCount.toLocaleString()} reviews ↓
                  </span>
                </a>
              </div>

              <dl className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <dt className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Starting price
                  </dt>
                  <dd className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {review.startingPrice}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <dt className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Platforms
                  </dt>
                  <dd className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface text-right">
                    {review.platforms}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <dt className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Best for
                  </dt>
                  <dd className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface text-right">
                    {review.bestFor}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
                <a
                  href={visitUrl}
                  target="_blank"
                  rel={visitRel}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">Visit {review.websiteDomain}</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
                <a
                  href={portalHref(`/categories/${review.category}`)}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    category
                  </span>
                  <span className="font-label text-label-lg">
                    Browse {review.categoryLabel}
                  </span>
                </a>
                <TrustBadgeEmbedButton review={review} />
              </div>
            </div>

            {/* Profile Transparency Card (Trustpilot-inspired) */}
            <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Profile Transparency
                </span>
                <span className="material-symbols-outlined text-[18px] text-[#00B67A]" aria-hidden="true">
                  shield
                </span>
              </div>
              <ul className="flex flex-col gap-1.5 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li>
                  • Status: <strong>{review.claimed ? 'Claimed & Active' : 'Unclaimed Profile'}</strong>
                </li>
                <li>
                  • Public replies:{' '}
                  <strong>
                    {review.userReviews.filter((r) => Boolean(r.replyText)).length} posted
                  </strong>
                </li>
                <li>• Spam protection: Google reCAPTCHA v2 &amp; community flagging active</li>
              </ul>
              {!review.claimed && (
                <a
                  href={portalHref(`/claim?product=${review.slug}`)}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline pt-1"
                >
                  Represent {review.name}? Claim or verify profile →
                </a>
              )}
            </div>
          </aside>
        </div>

        {alternatives.length > 0 && (
          <section
            aria-labelledby="alternatives-heading"
            className="pt-gutter-xl border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2
                id="alternatives-heading"
                className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
              >
                Top {review.categoryLabel} Alternatives
              </h2>
              <a
                href={portalHref(`/categories/${review.category}`)}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                View all {review.categoryLabel}
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {alternatives.map((alt) => (
                <div
                  key={alt.slug}
                  className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary transition-colors flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <a
                        href={getReviewPublicUrl(alt)}
                        className="font-headline text-headline-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {alt.name}
                      </a>
                      <span className="font-mono text-mono-md text-light-secondary dark:text-dark-secondary tabular-nums">
                        {alt.editorialScore.toFixed(1)} / 10
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {alt.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {alt.startingPrice}
                    </span>
                    <a
                      href={getReviewPublicUrl(alt)}
                      className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Read review →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
