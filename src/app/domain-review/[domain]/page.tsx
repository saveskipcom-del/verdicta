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
      description: 'Requested profile review was not found on Verdicta.',
      path: '/',
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: `${review.name} (${review.websiteDomain}) Review (2026) — ${review.editorialScore.toFixed(1)}/10 Verdict${
      review.userReviewCount > 0 ? ` & ${review.userReviewCount.toLocaleString()} User Ratings` : ''
    }`,
    description:
      review.userReviewCount > 0
        ? `${review.name} (${review.websiteDomain}) independent review: ${review.editorialScore.toFixed(
            1
          )}/10 editorial score, ${review.userRating.toFixed(
            1
          )}/5 user TrustScore, verified pros & cons, pricing tiers, and real user feedback.`
        : `${review.name} (${review.websiteDomain}) First Verdict: ${review.editorialScore.toFixed(
            1
          )}/10 rubric score across trust, security, pricing, and utility, plus pros, cons & pricing analysis.`,
    path: getReviewPublicUrl(review),
    type: 'article',
    imageUrl: review.heroImageUrl,
    publishedTime: review.updatedIso,
    modifiedTime: review.updatedIso,
    section: review.categoryLabel,
    authorName: review.author.name,
    keywords: [
      `${review.name} review`,
      `${review.name} reviews 2026`,
      `is ${review.name} legit`,
      `${review.websiteDomain} review`,
      `${review.name} pricing`,
      `${review.name} alternatives`,
      review.categoryLabel,
      review.subCategory,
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
