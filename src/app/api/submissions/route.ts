import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mode = body?.mode === 'product' ? 'product' : 'review';

    if (mode === 'review') {
      if (!body.productSlug || !body.authorName || !body.comment) {
        return NextResponse.json(
          { error: 'Product, author name, and review comment are required.' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          ok: true,
          id: `rev-${Date.now()}`,
          message: 'Your community review has been recorded for verification.',
        },
        { status: 201 }
      );
    }

    if (!body.productName || !body.websiteUrl || !body.category) {
      return NextResponse.json(
        { error: 'Product name, website URL, and category are required.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: `sub-${Date.now()}`,
        message: `${body.productName} has been queued for Verdicta Lab evaluation.`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
