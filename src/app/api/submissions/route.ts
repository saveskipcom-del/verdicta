import { NextResponse } from 'next/server';
import { insertProductSubmissionInD1, insertUserReviewInD1 } from '@/lib/d1';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const mode = body?.mode === 'product' ? 'product' : 'review';

    if (mode === 'review') {
      const productSlug = String(body.productSlug || '').trim();
      const authorName = String(body.authorName || '').trim();
      const authorRole = String(body.authorRole || '').trim();
      const comment = String(body.comment || '').trim();
      const rating = Number(body.rating ?? 5);

      if (!productSlug || !authorName || !comment) {
        return NextResponse.json(
          { error: 'Product, author name, and review comment are required.' },
          { status: 400 }
        );
      }

      const { review, persisted } = await insertUserReviewInD1({
        productSlug,
        author: authorName,
        role: authorRole || 'Verified User',
        rating: Number.isFinite(rating) ? rating : 5,
        comment,
      });

      return NextResponse.json(
        {
          ok: true,
          id: review.id,
          review,
          persisted,
          message: persisted
            ? 'Your review has been saved to Cloudflare D1.'
            : 'Your community review has been recorded.',
        },
        { status: 201 }
      );
    }

    const productName = String(body.productName || '').trim();
    const websiteUrl = String(body.websiteUrl || '').trim();
    const category = String(body.category || '').trim();
    const notes = String(body.notes || '').trim();

    if (!productName || !websiteUrl || !category) {
      return NextResponse.json(
        { error: 'Product name, website URL, and category are required.' },
        { status: 400 }
      );
    }

    const { id, persisted } = await insertProductSubmissionInD1({
      productName,
      websiteUrl,
      category,
      notes,
    });

    return NextResponse.json(
      {
        ok: true,
        id,
        persisted,
        message: persisted
          ? `${productName} has been saved to Cloudflare D1 and queued for Verdicta Lab evaluation.`
          : `${productName} has been queued for Verdicta Lab evaluation.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'POST /api/submissions error',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Unable to save submission.' }, { status: 500 });
  }
}
