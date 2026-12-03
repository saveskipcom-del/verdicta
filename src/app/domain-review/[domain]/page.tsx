import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getReviewPublicUrl } from '@/data/reviews';
import { getCategoryAlternativesFromD1, getReviewByDomainOrSlugFromD1 } from '@/lib/d1';
import { buildPageMetadata } from '@/lib/seo';
import { ReviewDetailView } from '@/components/ReviewDetailView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await params;
  const decoded = decodeURIComponent(domain);
  const review = await getReviewByDomainOrSlugFromD1(decoded);

  if (!review) {
    return buildPageMetadata({
      title: 'Review Not Found',
      description: 'Requested product review was not found on Verdicta.',
      path: '/',
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: `${review.name} (${review.websiteDomain}) Review — ${review.editorialScore.toFixed(
      1
    )}/10 Verdict & ${review.userReviewCount.toLocaleString()} User Ratings`,
    description: `In-depth ${review.name} (${review.websiteDomain}) review: ${review.editorialScore.toFixed(
      1
    )}/10 editorial score, ${review.userRating.toFixed(
      1
    )}/5 user rating, pros and cons, pricing breakdown, and lab benchmarks.`,
    path: getReviewPublicUrl(review),
    type: 'article',
    imageUrl: review.heroImageUrl,
    keywords: [
      `${review.name} review`,
      `${review.websiteDomain} review`,
      `${review.name} pricing`,
      `${review.name} alternatives`,
      review.categoryLabel,
    ],
  });
}

export default async function DomainReviewPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const decoded = decodeURIComponent(domain);
  const review = await getReviewByDomainOrSlugFromD1(decoded);

  if (!review) notFound();

  const alternatives = await getCategoryAlternativesFromD1(review.category, review.slug, 3);

  return <ReviewDetailView review={review} alternatives={alternatives} />;
}
