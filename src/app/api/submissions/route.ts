import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  getD1Database,
  insertProductSubmissionInD1,
  insertUserReviewInD1,
} from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  recordAuditLog,
  resolveOrCreateReviewerSession,
  sanitizeText,
  sha256Hex,
  validateSafeHttpUrl,
  verifyRecaptchaV2Token,
} from '@/lib/security';
import { CATEGORIES } from '@/data/reviews';
import { evaluateSiteSafetyInput, formatSafetyRejectionMessage } from '@/lib/site-safety';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Honeypot anti-bot field: bots automatically fill hidden `website_confirm`
    if (typeof body?.website_confirm === 'string' && body.website_confirm.trim().length > 0) {
      return NextResponse.json({ ok: true, message: 'Submission received.' }, { status: 201 });
    }

    const db = await getD1Database();
    const clientIp = getClientIp(request);
    const ipHash = await sha256Hex(clientIp);
    const rate = await checkD1RateLimit(db, 'submissions', ipHash, 8, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a few minutes and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const mode = body?.mode === 'product' || body?.mode === 'profile' ? 'product' : 'review';

    if (mode === 'review') {
      const authUser = await getAuthenticatedUser(request);
      if (!authUser) {
        return NextResponse.json(
          { error: 'Please sign in or create a Verdicta account before submitting a review.' },
          { status: 401 }
        );
      }

      const productSlug = sanitizeText(body.profileSlug ?? body.productSlug, 80).toLowerCase();
      const title = sanitizeText(body.title, 120);
      const authorName = sanitizeText(body.authorName, 80) || authUser.name;
      const rawRole = sanitizeText(body.authorRole, 80) || authUser.roleTitle || 'Community Member';
      const authorRole =
        authUser.role !== 'admin' && /^(verified\s+reviewer|verified\s+user)$/i.test(rawRole)
          ? 'Community Member'
          : rawRole;
      const experienceDate = sanitizeText(body.experienceDate, 32);
      const pros = sanitizeText(body.pros, 300);
      const cons = sanitizeText(body.cons, 300);
      const recommended: boolean | null =
        body.recommended === true ? true : body.recommended === false ? false : null;
      const isVerifiedReview = authUser.role === 'admin';
      const comment = sanitizeText(body.comment, 2000);
      const rating = Number(body.rating ?? 5);

      if (!productSlug || authorName.length < 2 || comment.length < 10) {
        return NextResponse.json(
          {
            error:
              'Please provide your name (at least 2 characters) and a review comment (at least 10 characters).',
          },
          { status: 400 }
        );
      }

      if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
        return NextResponse.json({ error: 'Rating must be between 1 and 5.' }, { status: 400 });
      }

      const captchaResult = await verifyRecaptchaV2Token(
        String(body.recaptchaToken || ''),
        clientIp
      );
      if (!captchaResult.ok) {
        return NextResponse.json(
          { error: captchaResult.error || 'Please complete the security verification check.' },
          { status: 400 }
        );
      }

      const session = await resolveOrCreateReviewerSession(request);

      const { review, persisted } = await insertUserReviewInD1({
        productSlug,
        title: title || undefined,
        author: authorName,
        role: authorRole,
        rating,
        experienceDate: experienceDate || undefined,
        pros: pros || undefined,
        cons: cons || undefined,
        recommended,
        verified: isVerifiedReview,
        reviewerHash: session.reviewerHash || undefined,
        userId: authUser.id,
        comment,
      });

      await recordAuditLog(db, {
        action: 'user_review.create',
        targetId: review.id,
        actor: authorName,
        ipHash,
        details: {
          productSlug,
          rating: review.rating,
          recommended,
          persisted,
          recaptchaVerified: true,
          recaptchaHostname: captchaResult.hostname || null,
        },
      });

      const response = NextResponse.json(
        {
          ok: true,
          id: review.id,
          review,
          persisted,
          message: persisted
            ? 'Thank you! Your review has been published.'
            : 'Thank you! Your review has been recorded.',
        },
        { status: 201 }
      );
      if (session.setCookieHeader) {
        response.headers.set('Set-Cookie', session.setCookieHeader);
      }
      return response;
    }

    const productName = sanitizeText(body.profileName ?? body.productName, 100);
    const rawUrl = sanitizeText(body.websiteUrl, 512);
    const normalizedSubmissionUrl =
      rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
    const category = sanitizeText(body.category, 48).toLowerCase();
    const notes = sanitizeText(body.notes, 1500);

    if (productName.length < 2) {
      return NextResponse.json({ error: 'Profile name must be at least 2 characters.' }, { status: 400 });
    }

    const urlCheck = validateSafeHttpUrl(normalizedSubmissionUrl);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: urlCheck.error }, { status: 400 });
    }

    const safetyCheck = evaluateSiteSafetyInput({
      urlOrDomain: urlCheck.url,
      name: productName,
      notes,
    });
    if (!safetyCheck.safe) {
      await recordAuditLog(db, {
        action: 'product_submission.blocked_unsafe',
        targetId: urlCheck.url.slice(0, 120),
        actor: 'public',
        ipHash,
        details: {
          productName,
          websiteUrl: urlCheck.url,
          riskCategory: safetyCheck.riskCategory || 'restricted',
          matchedSignals: safetyCheck.matchedSignals,
        },
      });
      return NextResponse.json(
        { error: formatSafetyRejectionMessage(safetyCheck) },
        { status: 422 }
      );
    }

    if (!CATEGORIES.some((c) => c.slug === category)) {
      return NextResponse.json({ error: 'Invalid profile category.' }, { status: 400 });
    }

    const { id, persisted } = await insertProductSubmissionInD1({
      productName,
      websiteUrl: urlCheck.url,
      category,
      notes,
    });

    await recordAuditLog(db, {
      action: 'product_submission.create',
      targetId: id,
      actor: 'public',
      ipHash,
      details: { productName, websiteUrl: urlCheck.url, category, persisted },
    });

    return NextResponse.json(
      {
        ok: true,
        id,
        persisted,
        message: persisted
          ? `${productName} has been submitted and queued for Verdicta Lab evaluation.`
          : `${productName} has been queued for Verdicta Lab evaluation.`,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save submission.';
    if (msg.includes('not found')) {
      return NextResponse.json({ error: msg }, { status: 404 });
    }
    console.error(
      JSON.stringify({
        message: 'POST /api/submissions error',
        error: msg,
      })
    );
    return NextResponse.json({ error: 'Unable to save submission.' }, { status: 500 });
  }
}
