import Link from 'next/link';
import type { Metadata } from 'next';
import { CATEGORIES } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SearchBar } from '@/components/SearchBar';
import { CategoriesDirectoryClient } from '@/components/CategoriesDirectoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'All 22 Business, Service & Software Categories',
  description:
    'Explore all 22 Verdicta review categories and 180+ specialized subcategories—from Animals & Pets, Beauty, Business Services, and Health to Electronics, Money & Insurance, Shopping, Travel, and Vehicles.',
  path: '/categories',
  keywords: [
    'review categories',
    'business directory',
    'service reviews',
    'software categories',
    'verified company reviews',
  ],
});

export default async function CategoriesPage() {
  const reviews = await getAllProductSummariesFromD1();
  const totalSubcategories = CATEGORIES.reduce((sum, c) => sum + c.subcategories.length, 0);

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: 'Categories & Specialties | Verdicta',
          description:
            'Explore 22 verified review categories and specialized subcategories across services, retail, healthcare, finance, technology, travel, and local trades.',
          path: '/categories',
          reviews,
        })}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Categories Hub Hero */}
        <section className="p-gutter-lg lg:p-8 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-2 max-w-2xl">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-gutter-sm text-light-on-surface-variant"
            >
              <Link href="/" className="hover:text-light-primary">
                <span className="font-label text-label-md">Home</span>
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-label text-label-md text-light-on-surface">
                Categories
              </span>
            </nav>

            <h1 className="font-display text-headline-lg-mobile lg:text-[38px] lg:leading-[1.12] tracking-tight font-bold text-light-on-surface">
              What are you looking for?
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Browse <strong>{CATEGORIES.length} primary categories</strong> and{' '}
              <strong>{totalSubcategories} subcategories</strong> across businesses, local services, healthcare, money, retail, travel, and technology. Or{' '}
              <Link href="/reviews" className="text-light-primary hover:underline font-medium">
                open the full Reviews Directory →
              </Link>
            </p>
          </div>

          <div className="w-full lg:max-w-sm shrink-0">
            <SearchBar
              products={reviews}
              showTrending={false}
              placeholder="Search any brand or domain..."
            />
          </div>
        </section>

        <CategoriesDirectoryClient reviews={reviews} />
      </main>
    </>
  );
}
