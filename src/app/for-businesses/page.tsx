import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'For Businesses — Claim Your Profile & Embed TrustBadges',
  description:
    'Claim your company profile on Verdicta for free via DNS TXT verification, reply publicly to customer reviews, and embed live TrustBadge SVG widgets.',
  path: '/for-businesses',
});

export default function ForBusinessesPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Verdicta For Businesses',
    description:
      'Claim and verify your business profile via DNS TXT, publish official team replies, and embed real-time Verdicta TrustScore badges.',
    path: '/for-businesses',
    breadcrumbName: 'For Businesses',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              For Businesses
            </span>
          </nav>

          <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary/10 text-light-primary font-mono text-[11px] font-semibold">
            Free Domain Verification · Zero Pay-to-Play
          </span>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Turn verified customer trust into higher conversion
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            Claim your Verdicta workspace to verify domain ownership via DNS TXT, publish official responses on customer reviews, and embed live TrustScore SVG badges directly on your pricing and checkout pages.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-2">
            <Link
              href="/claim"
              className="px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-light-primary-container transition-colors"
            >
              Claim Your Profile Now
            </Link>
            <Link
              href="/auth?mode=signup&role=owner"
              className="px-5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-lg hover:border-light-primary transition-colors"
            >
              Create Business Owner Account
            </Link>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-light-primary font-semibold">STEP 01</span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Instant DNS TXT Verification
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Add a unique <code className="font-mono text-mono-sm">verdicta-verify=...</code> TXT record on your domain and click Verify Now for automated cryptographic claim approval.
            </p>
          </div>

          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-light-secondary font-semibold">STEP 02</span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Official Team Replies
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Verified profile owners unlock the inline Reply control directly under every customer review to address bugs, pricing questions, or feature updates transparently.
            </p>
          </div>

          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-light-primary font-semibold">STEP 03</span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Live TrustBadge Widgets
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Grab a zero-JS lightweight SVG badge from your profile page (<code className="font-mono text-mono-sm">/api/widget/[slug]</code>) synced directly to live D1 ratings.
            </p>
          </div>
        </section>

        <section className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Company not listed in Verdicta yet?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Nominate your website or SaaS profile for our next independent Verdicta Lab benchmark run.
            </p>
          </div>
          <Link
            href="/submit?mode=product"
            className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md shrink-0 hover:bg-light-primary-container"
          >
            Submit New Profile →
          </Link>
        </section>
      </main>
    </>
  );
}
