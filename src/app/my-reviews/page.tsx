import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { MyReviewsClient } from '@/components/MyReviewsClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'My Reviews & Reviewer Profile',
  description:
    'Manage your published Verdicta community reviews, edit ratings and pros/cons, track helpful votes, and configure your reviewer profile.',
  path: '/my-reviews',
});

export default function MyReviewsPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'My Reviews & Reviewer Profile',
    description:
      'Manage your published Verdicta reviews, helpful vote impact, and default reviewer identity.',
    path: '/my-reviews',
    breadcrumbName: 'My Reviews',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-sm text-light-on-surface-variant"
          >
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              My Reviews
            </span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            My Reviews &amp; Reviewer Profile
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Track helpful votes, view company replies, update your ratings or pros &amp; cons, and manage every review you&apos;ve posted across Verdicta.
          </p>
        </div>

        <MyReviewsClient />
      </main>
    </>
  );
}
