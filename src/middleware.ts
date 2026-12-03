import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: data: blob:",
  "frame-src 'self' https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
  "connect-src 'self' https://www.google.com/recaptcha/",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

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

function applySecurityHeaders(response: NextResponse, pathname: string) {
  response.headers.set('Content-Security-Policy', CSP_HEADER);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('X-DNS-Prefetch-Control', 'off');

  if (pathname.startsWith('/admin') || pathname.startsWith('/api/') || pathname.startsWith('/domain-review/')) {
    if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
  }
  return response;
}

export function middleware(request: NextRequest) {
  const hostHeader = request.headers.get('host') || '';
  const hostname = hostHeader.split(':')[0].toLowerCase();
  const { pathname, search } = request.nextUrl;

  if (hostname === 'www.verdicta.org') {
    const redirectUrl = new URL(`https://verdicta.org${pathname}${search}`);
    return applySecurityHeaders(NextResponse.redirect(redirectUrl, 308), pathname);
  }

  // Handle product domain subdomains via wildcard *.verdicta.org: e.g. linear-app.verdicta.org -> /domain-review/linear-app
  if (hostname.endsWith('.verdicta.org')) {
    const subdomain = hostname.slice(0, -'.verdicta.org'.length);

    if (
      subdomain &&
      !subdomain.startsWith('_') &&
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
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
