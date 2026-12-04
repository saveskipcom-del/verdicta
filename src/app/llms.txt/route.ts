import { CATEGORIES, SITE_URL, getReviewPublicUrl } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

export async function GET() {
  const reviews = await getAllProductSummariesFromD1();

  const lines = [
    '# Verdicta — Independent Web & Profile Review Index',
    '',
    `> Independent lab-tested reviews, edge benchmarks, and verified user ratings for companies, websites, services, SaaS tools, AI apps, and verified profiles. Canonical domain: ${SITE_URL}`,
    '',
    '## Core Index Pages',
    `- [Homepage](${SITE_URL}/)`,
    `- [All Reviews Directory](${SITE_URL}/reviews)`,
    `- [Category Directory](${SITE_URL}/categories)`,
    `- [Scoring Methodology v4.2](${SITE_URL}/methodology)`,
    `- [About Us](${SITE_URL}/about)`,
    `- [For Businesses & Profile Verification](${SITE_URL}/for-businesses)`,
    `- [Editorial Independence Policy](${SITE_URL}/editorial-policy)`,
    `- [Reviewer Guidelines](${SITE_URL}/reviewer-guidelines)`,
    `- [Contact Us](${SITE_URL}/contact)`,
    `- [Terms of Service](${SITE_URL}/terms)`,
    `- [Privacy Policy](${SITE_URL}/privacy)`,
    `- [JSON Index API](${SITE_URL}/api/profiles)`,
    `- [RSS Feed](${SITE_URL}/rss.xml)`,
    '',
    '## Categories',
    ...CATEGORIES.map((c) => `- [${c.name}](${SITE_URL}/categories/${c.slug}): ${c.description}`),
    '',
    '## Reviewed Profiles & Benchmarks',
    ...reviews.map(
      (r) =>
        `- [${r.name} (${r.editorialScore.toFixed(1)}/10 Editorial, ${r.userRating.toFixed(
          1
        )}/5 User Avg)](${getReviewPublicUrl(r)}): ${r.summary}`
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
