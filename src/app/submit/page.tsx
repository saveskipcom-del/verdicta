import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SubmitFormClient } from '@/components/SubmitFormClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Write a Review or Submit a Profile',
  description:
    'Share a verified practitioner review or nominate a website, SaaS platform, or AI tool for independent testing by Verdicta Lab.',
  path: '/submit',
});

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; product?: string; slug?: string }>;
}) {
  const [{ mode, product, slug }, products] = await Promise.all([
    searchParams,
    getAllProductSummariesFromD1(),
  ]);
  const initialMode =
    mode === 'review' ? 'review' : mode === 'claim' ? 'claim' : 'product';

  const jsonLd = buildEditorialPageJsonLd({
    name: 'Contribute to the Verdicta Index',
    description:
      'Share a verified practitioner review or nominate a website, SaaS platform, or AI tool for independent testing by Verdicta Lab.',
    path: '/submit',
    breadcrumbName: 'Contribute',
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
            <span className="font-label text-label-md text-light-on-surface">Contribute</span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Contribute to the Verdicta Index
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Publish a practitioner review based on real production usage, or nominate a web product for our next quarterly lab benchmark cycle.
          </p>
        </div>

        <SubmitFormClient
          initialMode={initialMode}
          initialProductSlug={product || slug}
          products={products}
        />
      </main>
    </>
  );
}
