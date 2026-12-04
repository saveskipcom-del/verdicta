import { NextResponse } from 'next/server';
import { getD1Database } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  isValidEmail,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  validateSafeHttpUrl,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const ALLOWED_TOPICS = new Set([
  'General Inquiry',
  'Editorial Correction or Re-Test',
  'Business Profile Verification',
  'Privacy or Data Request',
  'Security Disclosure',
  'Press & Media',
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Silent honeypot drop for bots
    if (typeof body?.company_fax === 'string' && body.company_fax.trim().length > 0) {
      return NextResponse.json(
        { ok: true, message: 'Thank you. Your inquiry has been received.' },
        { status: 201 }
      );
    }

    const db = await getD1Database();
    const clientIp = getClientIp(request);
    const ipHash = await sha256Hex(clientIp);
    const rate = await checkD1RateLimit(db, 'contact_form', ipHash, 6, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many messages sent recently. Please try again in a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const name = sanitizeText(body.name, 80);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const rawTopic = sanitizeText(body.topic, 60);
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'General Inquiry';
    const rawWebsite = sanitizeText(body.websiteUrl, 240);
    const message = sanitizeText(body.message, 3000);

    if (name.length < 2) {
      return NextResponse.json({ error: 'Please enter your name (at least 2 characters).' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (message.length < 15) {
      return NextResponse.json(
        { error: 'Please include at least 15 characters in your message.' },
        { status: 400 }
      );
    }

    let safeWebsite: string | null = null;
    if (rawWebsite) {
      const normalized = /^https?:\/\//i.test(rawWebsite) ? rawWebsite : `https://${rawWebsite}`;
      const urlCheck = validateSafeHttpUrl(normalized);
      if (!urlCheck.ok) {
        return NextResponse.json({ error: urlCheck.error }, { status: 400 });
      }
      safeWebsite = urlCheck.url;
    }

    const id = `msg-${crypto.randomUUID()}`;
    let persisted = false;

    if (db) {
      try {
        await db
          .prepare(
            `INSERT INTO contact_messages (id, name, email, topic, website_url, message, ip_hash, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`
          )
          .bind(id, name, email, topic, safeWebsite, message, ipHash)
          .run();
        persisted = true;
      } catch (err) {
        console.error(
          JSON.stringify({
            message: 'Failed to insert contact_messages in D1',
            error: err instanceof Error ? err.message : String(err),
          })
        );
      }
    }

    await recordAuditLog(db, {
      action: 'contact.submit',
      targetId: id,
      actor: email,
      ipHash,
      details: { topic, persisted },
    });

    return NextResponse.json(
      {
        ok: true,
        id,
        persisted,
        message: 'Thank you for contacting Verdicta. Our editorial and support team has logged your inquiry.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'POST /api/contact error',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Unable to submit message right now.' }, { status: 500 });
  }
}
