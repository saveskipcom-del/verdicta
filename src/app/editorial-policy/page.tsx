import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Editorial Policy & Independence Standards',
  description:
    'Verdicta editorial independence standards: zero sponsored placements, self-funded test accounts, and transparent correction logs.',
  path: '/editorial-policy',
});

export default function EditorialPolicyPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Editorial Policy & Independence Standards | Verdicta',
    description:
      'Verdicta editorial independence standards: zero sponsored placements, self-funded test accounts, and transparent correction logs.',
    path: '/editorial-policy',
    breadcrumbName: 'Editorial Policy',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">Editorial Policy</span>
          </nav>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Editorial Policy &amp; Independence
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Verdicta never accepts payment for review placement, score adjustments, or expedited coverage.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-lg p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              1. Self-funded software subscriptions
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Every SaaS, AI, and hosting product evaluated in our lab is purchased at standard retail rates using anonymous company accounts so our telemetry reflects real customer onboarding and billing.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              2. Zero affiliate score influence
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Outbound product links carry <code className="font-mono text-mono-sm">rel=&quot;noopener noreferrer nofollow&quot;</code> and editorial analysts have no visibility into commercial partnerships.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              3. Quarterly re-testing &amp; corrections
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              When a vendor ships major pricing changes or architectural upgrades, we re-run our benchmark suite and update the review timestamp and score history publicly.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
