import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: data: blob:",
  "frame-src 'self' https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://cloudflareinsights.com https://www.google.com/recaptcha/",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const PASSTHROUGH_EXACT = new Set([
  '/icon.svg',
  '/icon-512.png',
  '/og-default.png',
  '/manifest.webmanifest',
  '/robots.txt',
  '/sitemap.xml',
  '/rss.xml',
  '/llms.txt',
]);

function isTrustedOrigin(originHeader: string): boolean {
  try {
    const parsed = new URL(originHeader);
    const host = parsed.hostname.toLowerCase();
    if (host === 'verdicta.org' || /^([a-z0-9-]+\.)?verdicta\.org$/.test(host)) {
      return parsed.protocol === 'https:';
    }
    if (host === 'localhost' || host === '127.0.0.1') {
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    }
    return false;
  } catch {
    return false;
  }
}

function applySecurityHeaders(response: NextResponse, pathname: string) {
  response.headers.set(
    'Content-Security-Policy',
    pathname.startsWith('/api/widget/')
      ? "default-src 'none'; style-src 'unsafe-inline'; sandbox"
      : CSP_HEADER
  );
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  response.headers.set(
    'Cross-Origin-Resource-Policy',
    pathname.startsWith('/api/widget/') ? 'cross-origin' : 'same-site'
  );
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'
  );
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('X-DNS-Prefetch-Control', 'off');

  if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

export function middleware(request: NextRequest) {
  const hostHeader = request.headers.get('host') || '';
  const hostname = hostHeader.split(':')[0].toLowerCase();
  const { pathname, search } = request.nextUrl;

  // CSRF Defense: Reject cross-origin state-changing API calls in browsers
  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(request.method.toUpperCase())) {
    const originHeader = request.headers.get('origin');
    const secFetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase();
    if ((originHeader && !isTrustedOrigin(originHeader)) || secFetchSite === 'cross-site') {
      return applySecurityHeaders(
        NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 }),
        pathname
      );
    }
  }

  if (hostname === 'www.verdicta.org') {
    const redirectUrl = new URL(`https://verdicta.org${pathname}${search}`);
    return applySecurityHeaders(NextResponse.redirect(redirectUrl, 308), pathname);
  }

  // Handle profile domain subdomains via wildcard *.verdicta.org: e.g. linear-app.verdicta.org -> /domain-review/linear-app
  if (hostname.endsWith('.verdicta.org')) {
    const subdomain = hostname.slice(0, -'.verdicta.org'.length);
    const validSubdomain = /^[a-z0-9][a-z0-9-]{0,78}$/.test(subdomain);

    if (!validSubdomain && !subdomain.startsWith('_')) {
      return applySecurityHeaders(
        NextResponse.redirect(new URL('https://verdicta.org/', request.url), 308),
        pathname
      );
    }

    if (
      validSubdomain &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith('/_next/') &&
      !PASSTHROUGH_EXACT.has(pathname)
    ) {
      if (pathname === '/' || pathname === '') {
        const rewriteUrl = request.nextUrl.clone();
        rewriteUrl.pathname = `/domain-review/${encodeURIComponent(subdomain)}`;
        return applySecurityHeaders(NextResponse.rewrite(rewriteUrl), pathname);
      }

      // Navigation from a subdomain back to main portal pages redirects cleanly to verdicta.org
      const targetUrl = new URL(`https://verdicta.org${pathname}${search}`);
      return applySecurityHeaders(NextResponse.redirect(targetUrl, 308), pathname);
    }
  }

  return applySecurityHeaders(NextResponse.next(), pathname);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|fonts/|favicon\\.ico|icon\\.svg|icon-512\\.png|og-default\\.png|robots\\.txt|manifest\\.webmanifest).*)',
  ],
};
