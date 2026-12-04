import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { AuthClient } from '@/components/AuthClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sign In or Create Account',
  description:
    'Sign in or create a role-based Verdicta account as a Verified Reviewer or Business Profile Owner.',
  path: '/auth',
});

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; role?: string; redirect?: string }>;
}) {
  const { mode, role, redirect } = await searchParams;
  const initialMode = mode === 'signup' ? 'signup' : 'signin';
  const initialRole = role === 'owner' ? 'owner' : 'user';
  let redirectTo = '/my-reviews';
  if (typeof redirect === 'string') {
    if (redirect.startsWith('/') && !redirect.startsWith('//')) {
      redirectTo = redirect;
    } else {
      try {
        const parsed = new URL(redirect);
        const h = parsed.hostname.toLowerCase();
        if (
          (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
          (h === 'verdicta.org' || h.endsWith('.verdicta.org'))
        ) {
          redirectTo = parsed.toString();
        }
      } catch {
        // fallback to /my-reviews
      }
    }
  }

  const jsonLd = buildEditorialPageJsonLd({
    name: 'Verdicta Account & Role-Based Sign In',
    description:
      'Role-based sign in and registration for Verdicta reviewers, claimed business owners, and editors.',
    path: '/auth',
    breadcrumbName: 'Account',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Sign In / Sign Up
            </span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Verdicta Account &amp; Access
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Sign in as a reviewer to manage your published feedback across devices, or register as a business owner to claim and respond on your profile.
          </p>
        </div>

        <AuthClient
          initialMode={initialMode}
          initialRole={initialRole}
          redirectTo={redirectTo}
        />
      </main>
    </>
  );
}
