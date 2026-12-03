import { CATEGORIES, SITE_URL } from '@/data/reviews';
import { getAllReviewsFromD1 } from '@/lib/d1';
import { TOP_COMPARISON_PAIRS } from '@/app/compare/[pair]/page';

export const dynamic = 'force-dynamic';

export async function GET() {
  const reviews = await getAllReviewsFromD1();

  const lines = [
    '# Verdicta — Independent Web & Product Review Index',
    '',
    `> Independent lab-tested reviews, verified user ratings, and side-by-side comparisons for websites, SaaS tools, AI apps, and digital products. Canonical domain: ${SITE_URL}`,
    '',
    '## Core Index Pages',
    `- [Homepage](${SITE_URL}/)`,
    `- [All Reviews Directory](${SITE_URL}/reviews)`,
    `- [Category Directory](${SITE_URL}/categories)`,
    `- [Side-by-Side Comparison Matrix](${SITE_URL}/compare)`,
    `- [Scoring Methodology v4.2](${SITE_URL}/methodology)`,
    `- [Editorial Independence Policy](${SITE_URL}/editorial-policy)`,
    `- [JSON Index API](${SITE_URL}/api/products)`,
    `- [RSS Feed](${SITE_URL}/rss.xml)`,
    '',
    '## Categories',
    ...CATEGORIES.map((c) => `- [${c.name}](${SITE_URL}/categories/${c.slug}): ${c.description}`),
    '',
    '## Head-to-Head Comparisons',
    ...TOP_COMPARISON_PAIRS.map((pair) => `- [${pair.replace('-vs-', ' vs ')}](${SITE_URL}/compare/${pair})`),
    '',
    '## Reviewed Products & Benchmarks',
    ...reviews.map(
      (r) =>
        `- [${r.name} (${r.editorialScore.toFixed(1)}/10 Editorial, ${r.userRating.toFixed(
          1
        )}/5 User Avg)](${SITE_URL}/reviews/${r.slug}): ${r.summary}`
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
