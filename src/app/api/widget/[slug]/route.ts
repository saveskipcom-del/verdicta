import { getTrustScoreMeta } from '@/data/reviews';
import { getReviewBySlugFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const review = await getReviewBySlugFromD1(slug);

  if (!review) {
    return new Response('Profile not found', { status: 404 });
  }

  const hasUserReviews = review.userReviewCount > 0;
  const meta = getTrustScoreMeta(hasUserReviews ? review.userRating : Math.min(5, review.editorialScore / 2));
  const fullStars = hasUserReviews ? Math.round(Math.min(5, Math.max(0, review.userRating))) : 0;
  const countLabel = hasUserReviews
    ? `Based on ${review.userReviewCount.toLocaleString()} reviews`
    : 'Awaiting 1st community review';
  const ratingLabel = hasUserReviews
    ? `${meta.label} · ${review.userRating.toFixed(1)} / 5`
    : `First Verdict · ${review.editorialScore.toFixed(1)} / 10`;

  const starBoxes = [0, 1, 2, 3, 4]
    .map((idx) => {
      const x = 16 + idx * 24;
      const fill = idx < fullStars ? meta.colorHex : '#DCDCE6';
      return `<g transform="translate(${x}, 40)">
        <rect width="20" height="20" rx="3" fill="${fill}"/>
        <polygon points="10,3.2 12.1,7.5 16.8,8.2 13.4,11.5 14.2,16.2 10,14 5.8,16.2 6.6,11.5 3.2,8.2 7.9,7.5" fill="#FFFFFF"/>
      </g>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96" role="img" aria-label="${escapeXml(review.name)} TrustScore ${review.userRating.toFixed(1)} out of 5 on Verdicta">
  <rect x="0.5" y="0.5" width="319" height="95" rx="8" fill="#FFFFFF" stroke="#DCDCE6"/>
  <text x="16" y="27" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="14" font-weight="700" fill="#1A1B23">${escapeXml(review.name.slice(0, 26))}</text>
  <text x="304" y="27" text-anchor="end" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#00B67A">${review.claimed ? 'Claimed Profile' : 'Verdicta Verified'}</text>
  ${starBoxes}
  <text x="142" y="54" font-family="Inter, sans-serif" font-size="13" font-weight="700" fill="#1A1B23">${escapeXml(ratingLabel)}</text>
  <text x="16" y="80" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#5A5D72">${escapeXml(countLabel)} · verdicta.org</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
