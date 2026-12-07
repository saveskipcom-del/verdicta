import Link from 'next/link';
import type { Metadata } from 'next';
import { getReviewPublicUrl } from '@/data/reviews';
import { searchReviewsFromD1 } from '@/lib/d1';
import { buildPageMetadata, buildSearchJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SearchBar } from '@/components/SearchBar';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';
import { SearchIntentRecorder } from '@/components/ProfileEngagementPanel';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}): Promise<Metadata> {
  const { q } = await searchParams;
  const query = (q || '').trim();
  return buildPageMetadata({
    title: query ? `Search results for "${query}"` : 'Search Independent Reviews',
    description: query
      ? `Verdicta search results for ${query}: editorial scores, benchmarks, and verified user ratings.`
      : 'Search 1,240+ lab-tested reviews across SaaS, AI apps, hosting, and websites.',
    path: '/search',
    noindex: Boolean(query),
  });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page: rawPage } = await searchParams;
  const query = (q || '').trim();
  const requestedPage = Number(rawPage || '1');
  const results = await searchReviewsFromD1(query);
  const pagination = paginateItems(results, requestedPage, 12);

  return (
    <>
      <JsonLd data={buildSearchJsonLd(query, results)} />
      <SearchIntentRecorder query={query} topCategory={results[0]?.category} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-md max-w-2xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">Search</span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
            {query ? `Results for "${query}"` : 'Search the Verdicta Index'}
          </h1>

          <SearchBar initialQuery={query} showTrending={false} />
        </div>

        <section aria-label="Search results" className="flex flex-col gap-gutter-md">
          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            {results.length} {results.length === 1 ? 'review' : 'reviews'} matched
          </p>

          {results.length === 0 ? (
            <div className="p-gutter-xl rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col items-start gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                No reviewed profile matched &ldquo;{query}&rdquo;
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Try searching by category (SaaS, AI, Hosting, Design, Fintech, E-Commerce, Security, DevTools) or request a lab review for this profile.
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <Link
                  href="/categories"
                  className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary"
                >
                  Browse all categories
                </Link>
                <Link
                  href="/submit"
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Submit profile for review
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
                {pagination.items.map((item) => (
                  <Link
                    key={item.slug}
                    href={getReviewPublicUrl(item)}
                    className="group flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card hover:border-light-primary transition-colors"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <span className="font-label text-label-sm text-light-primary">
                            {item.subCategory}
                          </span>
                          <h2 className="font-headline text-headline-sm text-light-on-surface group-hover:text-light-primary">
                            {item.name}
                          </h2>
                        </div>
                        <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">
                          {item.editorialScore.toFixed(1)} / 10
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                        {item.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant text-light-on-surface-variant">
                      <span className="font-mono text-mono-sm tabular-nums">
                        {item.userReviewCount > 0
                          ? `${item.userRating.toFixed(1)} ★ (${item.userReviewCount.toLocaleString()})`
                          : 'First Verdict'}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums">{item.startingPrice}</span>
                    </div>
                  </Link>
                ))}
              </div>

              <PaginationBar
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                startIndex={pagination.startIndex}
                endIndex={pagination.endIndex}
                itemLabel="profiles"
                basePath="/search"
                queryParams={query ? { q: query } : undefined}
              />
            </>
          )}
        </section>
      </main>
    </>
  );
}
