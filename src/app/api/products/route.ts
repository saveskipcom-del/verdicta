import { NextResponse } from 'next/server';
import { getCategoryMeta, getReviewPublicUrl } from '@/data/reviews';
import { getAllProductSummariesFromD1, getPlatformStatsFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCategory = (searchParams.get('category') || '').trim().toLowerCase();
  const resolvedCat = rawCategory && rawCategory !== 'all' ? getCategoryMeta(rawCategory)?.slug || rawCategory : '';
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const freeTier = searchParams.get('freeTier') === 'true';
  const openSource = searchParams.get('openSource') === 'true';

  const [reviews, stats] = await Promise.all([
    getAllProductSummariesFromD1(),
    getPlatformStatsFromD1(),
  ]);

  const filtered = reviews.filter((r) => {
    if (resolvedCat && r.category !== resolvedCat) return false;
    if (freeTier && !r.hasFreeTier) return false;
    if (openSource && !r.isOpenSource) return false;
    if (q) {
      const hay = `${r.name} ${r.slug} ${r.websiteDomain} ${r.subCategory} ${r.categoryLabel} ${r.summary} ${r.bestFor}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const items = filtered.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    categoryLabel: p.categoryLabel,
    subCategory: p.subCategory,
    websiteDomain: p.websiteDomain,
    editorialScore: p.editorialScore,
    userRating: p.userRating,
    userReviewCount: p.userReviewCount,
    startingPrice: p.startingPrice,
    hasFreeTier: p.hasFreeTier,
    isOpenSource: p.isOpenSource,
    updatedIso: p.updatedIso,
    url: getReviewPublicUrl(p),
  }));

  return NextResponse.json(
    {
      ok: true,
      count: items.length,
      stats,
      profiles: items,
      products: items,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
