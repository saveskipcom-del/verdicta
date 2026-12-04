import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Reviewer Guidelines & Moderation Policy',
  description:
    'Community rules for publishing authentic reviews on Verdicta: first-hand usage, conflict-of-interest bans, flagging workflow, and zero censorship.',
  path: '/reviewer-guidelines',
});

export default function ReviewerGuidelinesPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Reviewer Guidelines | Verdicta',
    description:
      'Verdicta community reviewer guidelines, authenticity standards, flagging criteria, and dispute resolution.',
    path: '/reviewer-guidelines',
    breadcrumbName: 'Reviewer Guidelines',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Reviewer Guidelines
            </span>
          </nav>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Reviewer &amp; Community Guidelines
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Keeping Verdicta useful requires constructive, first-hand feedback from real practitioners—protected equally from vendor censorship and astroturfing.
          </p>
        </header>

        <div className="flex flex-col gap-gutter-lg p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              1. Share real, first-hand software experience
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Only review software, websites, or platforms you have directly tested, deployed, or subscribed to. Mention the specific workflow, team size, pricing tier, or experience month so buyers understand context.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              2. No conflicts of interest or paid incentives
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Employees, founders, investors, or paid agencies must not submit positive community reviews on their own products or negative attacks on direct competitors. Undisclosed affiliate links and promotional referrals inside reviews are removed immediately.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              3. Respect privacy &amp; keep criticism constructive
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Harsh critique of reliability, support delays, or billing surprises is always welcome—even 1-star ratings will never be hidden at a vendor&rsquo;s request. However, do not post personal employee names, private phone numbers, API tokens, or hateful speech.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              4. Community flagging &amp; transparent disputes
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Every review card includes a{' '}
              <strong>Report</strong> action so readers and claimed profile owners can flag suspected spam, personal data exposure, or fake accounts. Flagged reviews enter moderation review while verified owners can post an immediate public clarification alongside any review.
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-gutter-sm">
          <Link
            href="/submit?mode=review"
            className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
          >
            Write a Verified Review
          </Link>
          <Link
            href="/editorial-policy"
            className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary"
          >
            Read Editorial Independence Policy
          </Link>
        </div>
      </main>
    </>
  );
}
