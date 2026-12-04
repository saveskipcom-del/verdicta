import type { Metadata } from 'next';
import {
  SITE_URL,
  getReviewPublicUrl,
  type ProductReview,
  type CategoryMeta,
  type ReviewFAQ,
} from '@/data/reviews';

export function buildCanonical(pathOrUrl: string): string {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized === '/' ? '' : normalized}`;
}

function resolveSafeOgImage(imageUrl?: string): string {
  const cleaned = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (cleaned.startsWith('https://') || cleaned.startsWith('http://')) {
    return cleaned;
  }
  return `${SITE_URL}/og-default.png`;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  type = 'website',
  imageUrl,
  publishedTime,
  modifiedTime,
  section,
  authorName,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article';
  imageUrl?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  authorName?: string;
  noindex?: boolean;
}): Metadata {
  const canonical = buildCanonical(path);
  const ogImage = resolveSafeOgImage(imageUrl);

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
      ...(type === 'article'
        ? {
            publishedTime,
            modifiedTime: modifiedTime || publishedTime,
            section,
            authors: authorName ? [authorName] : ['Verdicta Editorial Lab'],
            tags: keywords?.slice(0, 8),
          }
        : {}),
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@verdictaindex',
      creator: '@verdictaindex',
      title,
      description,
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
    },
    robots: noindex
      ? {
          index: false,
          follow: true,
        }
      : {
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

function resolveSchemaEntityType(r: ProductReview): string {
  switch (r.category) {
    case 'electronics-technology':
      return r.schemaCategory || 'SoftwareApplication';
    case 'money-insurance':
      return 'FinancialService';
    case 'shopping-fashion':
      return 'Store';
    case 'restaurants-bars':
      return 'Restaurant';
    case 'health-medical':
      return 'MedicalOrganization';
    case 'education-training':
      return 'EducationalOrganization';
    case 'legal-services-government':
      return 'LegalService';
    case 'travel-vacation':
      return 'TravelAgency';
    case 'home-services':
    case 'beauty-well-being':
    case 'animals-pets':
    case 'vehicles-transportation':
    case 'construction-manufacturing':
      return 'LocalBusiness';
    default:
      return 'Organization';
  }
}

function buildSoftwareAppNode(r: ProductReview) {
  const reviewUrl = getReviewPublicUrl(r);
  const entityType = resolveSchemaEntityType(r);
  const isSoftware =
    entityType.includes('Application') || r.category === 'electronics-technology';

  return {
    '@type': entityType,
    '@id': `${reviewUrl}/#entity`,
    name: r.name,
    description: r.summary,
    image: resolveSafeOgImage(r.heroImageUrl),
    url: r.websiteUrl,
    ...(isSoftware
      ? {
          applicationCategory: r.schemaCategory || 'WebApplication',
          operatingSystem: r.platforms,
          offers: {
            '@type': 'Offer',
            price: String(r.startingPriceNumeric),
            priceCurrency: 'USD',
            availability: 'https://schema.org/OnlineOnly',
          },
        }
      : {}),
    ...(r.userReviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: r.userRating.toFixed(1),
            bestRating: '5',
            worstRating: '1',
            ratingCount: r.userReviewCount,
            reviewCount: r.userReviewCount,
          },
        }
      : {}),
    ...(r.userReviews && r.userReviews.length > 0
      ? {
          review: r.userReviews.slice(0, 5).map((ur) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: ur.author },
            name: ur.title || `${ur.author}'s review of ${r.name}`,
            reviewBody: ur.comment,
            datePublished: ur.date,
            reviewRating: {
              '@type': 'Rating',
              ratingValue: String(ur.rating),
              bestRating: '5',
              worstRating: '1',
            },
          })),
        }
      : {}),
  };
}

export function buildOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Verdicta',
    alternateName: 'Verdicta Index',
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/icon-512.png`,
      width: 512,
      height: 512,
    },
    publishingPrinciples: `${SITE_URL}/editorial-policy`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${SITE_URL}/contact`,
      availableLanguage: ['English'],
    },
  };
}

export function buildWebsiteJsonLd(reviews: ProductReview[] = []) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Verdicta',
        description:
          'Independent lab-tested reviews, edge benchmarks, and verified user ratings for websites, SaaS tools, AI apps, and digital products.',
        url: SITE_URL,
        inLanguage: 'en-US',
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      buildOrganizationNode(),
      ...(reviews.length > 0
        ? [
            {
              '@type': 'ItemList',
              '@id': `${SITE_URL}/#featured-index`,
              name: 'Top Verified Web & SaaS Verdicts',
              numberOfItems: reviews.length,
              itemListElement: reviews.slice(0, 14).map((r, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: getReviewPublicUrl(r),
                name: `${r.name} Review (${r.editorialScore.toFixed(1)}/10)`,
                item: buildSoftwareAppNode(r),
              })),
            },
          ]
        : []),
    ],
  };
}

export function buildReviewJsonLd(review: ProductReview) {
  const url = getReviewPublicUrl(review);
  const seoHeadline =
    review.tagline.toLowerCase().includes(review.name.toLowerCase()) &&
    /\breview\b/i.test(review.tagline)
      ? review.tagline
      : `${review.name} Review: ${review.tagline}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'Review',
        '@id': `${url}/#review`,
        url,
        name: seoHeadline,
        headline: seoHeadline,
        description: review.summary,
        reviewBody: review.editorialVerdict,
        inLanguage: 'en-US',
        dateModified: review.updatedIso,
        datePublished: review.updatedIso,
        author: {
          '@type': 'Person',
          name: review.author.name,
          jobTitle: review.author.role,
          url: `${SITE_URL}/editorial-policy`,
        },
        publisher: { '@id': `${SITE_URL}/#organization` },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: review.editorialScore.toFixed(1),
          bestRating: '10',
          worstRating: '0',
        },
        positiveNotes: {
          '@type': 'ItemList',
          itemListElement: review.pros.map((pro, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: pro,
          })),
        },
        negativeNotes: {
          '@type': 'ItemList',
          itemListElement: review.cons.map((con, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: con,
          })),
        },
        itemReviewed: buildSoftwareAppNode(review),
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
      buildOrganizationNode(),
      {
        '@type': 'CollectionPage',
        '@id': `${url}#collection`,
        name: title,
        description,
        url,
        inLanguage: 'en-US',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: reviews.length,
          itemListElement: reviews.slice(0, 24).map((r, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: r.name,
            url: getReviewPublicUrl(r),
            item: buildSoftwareAppNode(r),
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

export function buildSearchJsonLd(query: string, results: ProductReview[]) {
  const path = query ? `/search?q=${encodeURIComponent(query)}` : '/search';
  const url = buildCanonical(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SearchResultsPage',
        '@id': `${url}#search`,
        name: query ? `Search results for "${query}" | Verdicta` : 'Search Verdicta Index',
        url,
        inLanguage: 'en-US',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: results.length,
          itemListElement: results.map((r, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: r.name,
            url: getReviewPublicUrl(r),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Search', item: buildCanonical('/search') },
        ],
      },
    ],
  };
}

export function buildEditorialPageJsonLd({
  name,
  description,
  path,
  breadcrumbName,
  pageType = 'WebPage',
  faqs = [],
}: {
  name: string;
  description: string;
  path: string;
  breadcrumbName: string;
  pageType?: 'WebPage' | 'AboutPage' | 'ContactPage';
  faqs?: ReviewFAQ[];
}) {
  const url = buildCanonical(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': pageType,
        '@id': `${url}#webpage`,
        name,
        description,
        url,
        inLanguage: 'en-US',
        publisher: { '@id': `${SITE_URL}/#organization` },
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: breadcrumbName, item: url },
        ],
      },
      ...(faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map((faq) => ({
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
