import type { Metadata } from 'next';
import { SITE_URL, type ProductReview, type CategoryMeta } from '@/data/reviews';

export function buildCanonical(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized === '/' ? '' : normalized}`;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  type = 'website',
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article';
}): Metadata {
  const canonical = buildCanonical(path);
  return {
    title,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Verdicta',
      type,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-snippet': -1,
        'max-image-preview': 'large',
        'max-video-preview': -1,
      },
    },
  };
}

export function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Verdicta',
        description:
          'Independent lab-tested reviews, verified user ratings, and side-by-side comparisons for websites, SaaS tools, AI apps, and digital products.',
        url: SITE_URL,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Verdicta Index',
        url: SITE_URL,
        publishingPrinciples: `${SITE_URL}/editorial-policy`,
      },
    ],
  };
}

export function buildReviewJsonLd(review: ProductReview) {
  const url = buildCanonical(`/reviews/${review.slug}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Review',
        '@id': `${url}#review`,
        url,
        name: review.tagline,
        headline: review.tagline,
        reviewBody: review.editorialVerdict,
        dateModified: review.updatedIso,
        datePublished: review.updatedIso,
        author: {
          '@type': 'Person',
          name: review.author.name,
          jobTitle: review.author.role,
        },
        publisher: {
          '@type': 'Organization',
          name: 'Verdicta',
          url: SITE_URL,
        },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: review.editorialScore.toFixed(1),
          bestRating: '10',
          worstRating: '0',
        },
        itemReviewed: {
          '@type': 'SoftwareApplication',
          name: review.name,
          applicationCategory: review.schemaCategory,
          operatingSystem: review.platforms,
          url: review.websiteUrl,
          offers: {
            '@type': 'Offer',
            price: String(review.startingPriceNumeric),
            priceCurrency: 'USD',
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: review.userRating.toFixed(1),
            bestRating: '5',
            worstRating: '1',
            reviewCount: review.userReviewCount,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: review.categoryLabel,
            item: buildCanonical(`/categories/${review.category}`),
          },
          { '@type': 'ListItem', position: 3, name: `${review.name} Review`, item: url },
        ],
      },
      ...(review.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: review.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };
}

export function buildDirectoryJsonLd({
  title,
  description,
  path,
  reviews,
  category,
}: {
  title: string;
  description: string;
  path: string;
  reviews: ProductReview[];
  category?: CategoryMeta;
}) {
  const url = buildCanonical(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: reviews.length,
          itemListElement: reviews.map((r, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: r.name,
            url: buildCanonical(`/reviews/${r.slug}`),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          ...(category
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'All Categories',
                  item: buildCanonical('/categories'),
                },
                { '@type': 'ListItem', position: 3, name: category.name, item: url },
              ]
            : [{ '@type': 'ListItem', position: 2, name: 'All Categories', item: url }]),
        ],
      },
    ],
  };
}
