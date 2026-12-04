import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound, permanentRedirect } from 'next/navigation';
import { PRODUCT_REVIEWS, getReviewPublicUrl } from '@/data/reviews';
import { getCategoryAlternativesFromD1, getReviewBySlugFromD1 } from '@/lib/d1';
import { buildPageMetadata } from '@/lib/seo';
import { ReviewDetailView } from '@/components/ReviewDetailView';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return PRODUCT_REVIEWS.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const review = await getReviewBySlugFromD1(slug);
  if (!review) {
    return buildPageMetadata({
      title: 'Review Not Found',
      description: 'Requested review does not exist.',
      path: `/reviews/${slug}`,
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

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [review, reqHeaders] = await Promise.all([getReviewBySlugFromD1(slug), headers()]);

  if (!review) notFound();

  const host = (reqHeaders.get('host') || '').split(':')[0].toLowerCase();
  if (host === 'verdicta.org' || host === 'www.verdicta.org') {
    permanentRedirect(getReviewPublicUrl(review));
  }

  const alternatives = await getCategoryAlternativesFromD1(review.category, review.slug, 3);

  return <ReviewDetailView review={review} alternatives={alternatives} />;
}
