import { getCloudflareContext } from '@opennextjs/cloudflare';

export const ADMIN_COOKIE_NAME = 'verdicta_admin_session';
export const REVIEWER_COOKIE_NAME = 'verdicta_reviewer';
export const USER_COOKIE_NAME = 'verdicta_user_session';

export type UserRole = 'user' | 'owner' | 'admin';

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return '127.0.0.1';
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function isPrivateOrReservedHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  // Reject pure integer, hex (0x7f000001), or octal IP obfuscations
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || /^0[0-7]+\./.test(host)) {
    return true;
  }

  // IPv4 dotted quad check including CGNAT (100.64.0.0/10) and multicast/reserved (224+)
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b, c, d] = ipv4Match.map(Number);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    ) {
      return true;
    }
  }

  // IPv6 ULA (fc00::/7), link-local (fe80::/10), and IPv4-mapped (::ffff:...)
  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.includes('::ffff:') ||
      /^::1$/.test(host)
    ) {
      return true;
    }
  }

  return false;
}

export function validateSafeHttpUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const cleaned = sanitizeText(raw, 512);
  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return { ok: false, error: 'Please enter a valid URL including https://.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only HTTP/HTTPS URLs are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Embedded URL credentials are not allowed.' };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { ok: false, error: 'Only standard web ports (80/443) are permitted.' };
  }

  if (isPrivateOrReservedHost(parsed.hostname)) {
    return { ok: false, error: 'Private or loopback network URLs are not allowed.' };
  }

  return { ok: true, url: parsed.toString() };
}

export function isValidEmail(raw: string): boolean {
  if (!raw || raw.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw);
}

export async function checkD1RateLimit(
  db: D1Database | null,
  bucket: string,
  ipHash: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  if (!db) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  const now = Math.floor(Date.now() / 1000);
  const key = `${bucket}:${ipHash}`;

  try {
    const existing = await db
      .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1')
      .bind(key)
      .first<{ count: number; reset_at: number }>();

    if (!existing || existing.reset_at <= now) {
      const nextReset = now + windowSeconds;
      await db.batch([
        db.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(now),
        db
          .prepare(
            'INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = ?'
          )
          .bind(key, nextReset, nextReset),
      ]);
      return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
    }

    if (existing.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, existing.reset_at - now),
      };
    }

    await db
      .prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?')
      .bind(key)
      .run();

    return {
      allowed: true,
      remaining: Math.max(0, limit - (existing.count + 1)),
      retryAfterSeconds: 0,
    };
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'Rate limit D1 error',
        bucket,
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return { allowed: true, remaining: 1, retryAfterSeconds: 0 };
  }
}

export async function recordAuditLog(
  db: D1Database | null,
  params: {
    action: string;
    targetId?: string;
    actor?: string;
    ipHash?: string;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  if (!db) return;
  try {
    await db
      .prepare(
        'INSERT INTO audit_logs (id, action, target_id, actor, ip_hash, details_json) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(
        `aud-${crypto.randomUUID()}`,
        params.action,
        params.targetId ?? null,
        params.actor ?? 'public',
        params.ipHash ?? null,
        params.details ? JSON.stringify(params.details) : null
      )
      .run();
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'Audit log insert failed',
        action: params.action,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
}

export async function getAdminSecret(): Promise<string | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfEnv = env as unknown as Record<string, unknown>;
    if (typeof cfEnv?.ADMIN_SECRET === 'string' && cfEnv.ADMIN_SECRET.length >= 12) {
      return cfEnv.ADMIN_SECRET;
    }
  } catch {
    // Fallback to process.env outside Cloudflare runtime
  }
  const envSecret = process.env.ADMIN_SECRET;
  if (typeof envSecret === 'string' && envSecret.length >= 12) {
    return envSecret;
  }
  return null;
}

export async function getGeminiApiKey(): Promise<string | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfEnv = env as unknown as Record<string, unknown>;
    if (typeof cfEnv?.GEMINI_API_KEY === 'string' && cfEnv.GEMINI_API_KEY.trim().length > 10) {
      return cfEnv.GEMINI_API_KEY.trim();
    }
  } catch {
    // Fallback to process.env outside Cloudflare runtime
  }
  const envKey = process.env.GEMINI_API_KEY;
  if (typeof envKey === 'string' && envKey.trim().length > 10) {
    return envKey.trim();
  }
  return null;
}

export async function getRecaptchaSecretKey(): Promise<string | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfEnv = env as unknown as Record<string, unknown>;
    if (
      typeof cfEnv?.RECAPTCHA_SECRET_KEY === 'string' &&
      cfEnv.RECAPTCHA_SECRET_KEY.trim().length > 10
    ) {
      return cfEnv.RECAPTCHA_SECRET_KEY.trim();
    }
  } catch {
    // Fallback to process.env outside Cloudflare runtime
  }
  const envKey = process.env.RECAPTCHA_SECRET_KEY;
  if (typeof envKey === 'string' && envKey.trim().length > 10) {
    return envKey.trim();
  }
  return null;
}

export async function verifyRecaptchaV2Token(
  token: string,
  remoteIp?: string
): Promise<{ ok: boolean; error?: string; hostname?: string }> {
  const secret = await getRecaptchaSecretKey();
  if (!secret) {
    return {
      ok: false,
      error: 'Human verification service is temporarily unavailable.',
    };
  }

  const cleanedToken = typeof token === 'string' ? token.trim() : '';
  if (!cleanedToken || cleanedToken.length > 4096) {
    return {
      ok: false,
      error: 'Please complete the human verification check before submitting.',
    };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: cleanedToken,
    });
    if (remoteIp && remoteIp !== '127.0.0.1') {
      body.set('remoteip', remoteIp);
    }

    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!res.ok) {
      return { ok: false, error: 'Verification service temporarily unavailable. Please try again.' };
    }

    const data = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      'error-codes'?: string[];
    };

    if (!data.success) {
      return {
        ok: false,
        error: 'Security verification failed. Please complete the check and try again.',
      };
    }

    if (data.hostname) {
      const h = data.hostname.toLowerCase();
      const allowedHost =
        h === 'verdicta.org' ||
        h.endsWith('.verdicta.org') ||
        h === 'localhost' ||
        h === '127.0.0.1';
      if (!allowedHost) {
        return { ok: false, error: 'Security verification check could not be validated. Please refresh and try again.' };
      }
    }

    return { ok: true, hostname: data.hostname };
  } catch {
    return {
      ok: false,
      error: 'Security verification timed out. Please try again.',
    };
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAdminSession(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 8; // 8 hours
  const payload = `admin.${exp}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sigHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${payload}.${sigHex}`;
}

export async function verifyAdminSession(token: string | undefined, secret: string | null): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'admin') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;

  const payload = `${parts[0]}.${parts[1]}`;
  const key = await importHmacKey(secret);
  const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const expectedHex = Array.from(new Uint8Array(expectedSig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return constantTimeEqual(parts[2], expectedHex);
}

export function getCookieFromRequest(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

async function getReviewerSigningSecret(): Promise<string | null> {
  return getAdminSecret();
}

export async function signReviewerSession(reviewerId: string, secret: string): Promise<string> {
  const cleanId = sanitizeText(reviewerId, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365;
  const payload = `rev.${cleanId}.${exp}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sigHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${payload}.${sigHex}`;
}

export async function verifyReviewerSession(
  token: string | undefined,
  secret: string | null
): Promise<string | null> {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'rev') return null;
  const [, reviewerId, expRaw, sigHex] = parts;
  if (!reviewerId || !/^[a-zA-Z0-9_-]{8,64}$/.test(reviewerId)) return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return null;

  const payload = `rev.${reviewerId}.${expRaw}`;
  const key = await importHmacKey(secret);
  const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const expectedHex = Array.from(new Uint8Array(expectedSig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const valid = await constantTimeEqual(sigHex, expectedHex);
  return valid ? reviewerId : null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function hashPassword(password: string): Promise<string> {
  const iterations = 100000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10000 || !salt || !expectedHex) return false;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return constantTimeEqual(bytesToHex(new Uint8Array(bits)), expectedHex);
}

function buildSessionSetCookieHeader(
  request: Request,
  name: string,
  value: string,
  maxAgeSeconds: number
): string {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  const isProdVerdicta = host === 'verdicta.org' || host.endsWith('.verdicta.org');
  const proto =
    request.headers.get('x-forwarded-proto') ||
    (request.url.startsWith('https://') ? 'https' : 'http');
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProdVerdicta && !host.startsWith('127.') && host !== 'localhost') {
    attrs.push('Domain=.verdicta.org');
  }
  if (proto === 'https') {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export function buildReviewerSetCookieHeader(request: Request, token: string): string {
  return buildSessionSetCookieHeader(request, REVIEWER_COOKIE_NAME, token, 60 * 60 * 24 * 365);
}

export function buildUserSetCookieHeader(request: Request, token: string): string {
  return buildSessionSetCookieHeader(request, USER_COOKIE_NAME, token, 60 * 60 * 24 * 7);
}

export function buildClearUserCookieHeader(request: Request): string {
  return buildSessionSetCookieHeader(request, USER_COOKIE_NAME, '', 0);
}

export async function signUserSession(
  userId: string,
  role: UserRole,
  secret: string
): Promise<string> {
  const cleanId = sanitizeText(userId, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
  const payload = `usr.${cleanId}.${role}.${exp}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${bytesToHex(new Uint8Array(sig))}`;
}

export async function verifyUserSession(
  token: string | undefined,
  secret: string | null
): Promise<{ userId: string; role: UserRole } | null> {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 5 || parts[0] !== 'usr') return null;
  const [, userId, roleRaw, expRaw, sigHex] = parts;
  if (!userId || !/^[a-zA-Z0-9_-]{8,64}$/.test(userId)) return null;
  if (roleRaw !== 'user' && roleRaw !== 'owner' && roleRaw !== 'admin') return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return null;

  const payload = `usr.${userId}.${roleRaw}.${expRaw}`;
  const key = await importHmacKey(secret);
  const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const valid = await constantTimeEqual(sigHex, bytesToHex(new Uint8Array(expectedSig)));
  return valid ? { userId, role: roleRaw } : null;
}

export async function getUserSessionFromRequest(
  request: Request
): Promise<{ userId: string; role: UserRole } | null> {
  const secret = await getReviewerSigningSecret();
  if (!secret) return null;
  const token = getCookieFromRequest(request, USER_COOKIE_NAME);
  return verifyUserSession(token, secret);
}

export async function getExistingReviewerSession(
  request: Request
): Promise<{ reviewerId: string; reviewerHash: string } | null> {
  const secret = await getReviewerSigningSecret();
  if (!secret) return null;
  const token = getCookieFromRequest(request, REVIEWER_COOKIE_NAME);
  const reviewerId = await verifyReviewerSession(token, secret);
  if (!reviewerId) return null;
  const reviewerHash = await sha256Hex(reviewerId);
  return { reviewerId, reviewerHash };
}

export async function resolveOrCreateReviewerSession(request: Request): Promise<{
  reviewerId: string | null;
  reviewerHash: string | null;
  setCookieHeader?: string;
}> {
  const existing = await getExistingReviewerSession(request);
  if (existing) {
    return existing;
  }
  const secret = await getReviewerSigningSecret();
  if (!secret) {
    return { reviewerId: null, reviewerHash: null };
  }
  const reviewerId = crypto.randomUUID();
  const token = await signReviewerSession(reviewerId, secret);
  const reviewerHash = await sha256Hex(reviewerId);
  return {
    reviewerId,
    reviewerHash,
    setCookieHeader: buildReviewerSetCookieHeader(request, token),
  };
}
