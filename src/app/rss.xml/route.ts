import { SITE_URL, getReviewPublicUrl } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const reviews = await getAllProductSummariesFromD1();
  const items = reviews
    .map(
      (r) => `
    <item>
      <title>${escapeXml(`${r.name} Review (${r.editorialScore.toFixed(1)}/10) — ${r.tagline}`)}</title>
      <link>${getReviewPublicUrl(r)}</link>
      <guid isPermaLink="true">${getReviewPublicUrl(r)}</guid>
      <pubDate>${new Date(r.updatedIso).toUTCString()}</pubDate>
      <category>${escapeXml(r.categoryLabel)}</category>
      <description>${escapeXml(r.editorialVerdict)}</description>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Verdicta — Independent Web &amp; Profile Reviews</title>
    <link>${SITE_URL}</link>
    <description>Lab-tested benchmarks and verified user ratings across SaaS, AI apps, hosting, and websites.</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
