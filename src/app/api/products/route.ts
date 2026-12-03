import { NextResponse } from 'next/server';
import { getReviewPublicUrl } from '@/data/reviews';
import { getAllProductSummariesFromD1, getPlatformStatsFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get('category') || '').trim().toLowerCase();
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const freeTier = searchParams.get('freeTier') === 'true';
  const openSource = searchParams.get('openSource') === 'true';

  const [reviews, stats] = await Promise.all([
    getAllProductSummariesFromD1(),
    getPlatformStatsFromD1(),
  ]);

  const filtered = reviews.filter((r) => {
    if (category && category !== 'all' && r.category !== category) return false;
    if (freeTier && !r.hasFreeTier) return false;
    if (openSource && !r.isOpenSource) return false;
    if (q) {
      const hay = `${r.name} ${r.slug} ${r.websiteDomain} ${r.subCategory} ${r.categoryLabel} ${r.summary} ${r.bestFor}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json(
    {
      ok: true,
      count: filtered.length,
      stats,
      products: filtered.map((p) => ({
        slug: p.slug,
        name: p.name,
        category: p.category,
        subCategory: p.subCategory,
        editorialScore: p.editorialScore,
        userRating: p.userRating,
        userReviewCount: p.userReviewCount,
        startingPrice: p.startingPrice,
        hasFreeTier: p.hasFreeTier,
        isOpenSource: p.isOpenSource,
        updatedIso: p.updatedIso,
        url: getReviewPublicUrl(p),
      })),
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
