import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { ClaimProfileClient } from '@/components/ClaimProfileClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Claim & Verify Company Profile',
  description:
    'Verify ownership of your website or SaaS profile on Verdicta via DNS TXT or editorial review to post official public replies.',
  path: '/claim',
});

export default async function ClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; slug?: string }>;
}) {
  const [{ product, slug }, products] = await Promise.all([
    searchParams,
    getAllProductSummariesFromD1(),
  ]);

  const jsonLd = buildEditorialPageJsonLd({
    name: 'Claim & Verify Company Profile',
    description:
      'Claim your website or software profile on Verdicta to verify domain ownership and reply publicly to customer reviews.',
    path: '/claim',
    breadcrumbName: 'Claim Profile',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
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
              Claim Profile
            </span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Claim &amp; Verify Your Profile
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Verify ownership of your website domain to unlock the Claimed badge, post official public responses to customer reviews, and embed live TrustBadges.
          </p>
        </div>

        <ClaimProfileClient initialProductSlug={product || slug} products={products} />
      </main>
    </>
  );
}
