import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'Verdicta Privacy Policy: how we store account credentials, community reviews, HttpOnly cookies, anti-spam hashes, and your data deletion rights.',
  path: '/privacy',
});

export default function PrivacyPolicyPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Privacy Policy | Verdicta',
    description:
      'Verdicta Privacy Policy covering account security, PBKDF2 password hashing, Google reCAPTCHA v2, HttpOnly cookies, and data deletion controls.',
    path: '/privacy',
    breadcrumbName: 'Privacy Policy',
    pageType: 'WebPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Privacy Policy
            </span>
          </nav>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Privacy Policy
          </h1>
          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            Effective Date: December 1, 2026 · Canonical URL: verdicta.org/privacy
          </p>
        </header>

        <article className="flex flex-col gap-gutter-lg p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              1. Information We Collect
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              When you register for a Verdicta account or interact with our directory, we collect only what is necessary to operate a trusted review service:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-body-md text-light-on-surface-variant">
              <li>
                <strong>Account &amp; Profile Details:</strong> Full name, email address, account role (<code className="font-mono text-mono-sm">user</code> or <code className="font-mono text-mono-sm">owner</code>), optional job title, and PBKDF2-SHA256 salted password hashes (plaintext passwords are never stored).
              </li>
              <li>
                <strong>Published Reviews &amp; Claims:</strong> Star ratings, review text, pros/cons, experience month, official company replies, and work emails submitted when claiming a business profile via{' '}
                <Link href="/claim" className="text-light-primary hover:underline">
                  /claim
                </Link>
                .
              </li>
              <li>
                <strong>Anti-Abuse Telemetry:</strong> One-way SHA-256 IP hashes used strictly for rate-limiting, deduplicating helpful votes/flags, and audit logging.
              </li>
              <li>
                <strong>Contact &amp; Newsletter Submissions:</strong> Inquiries sent through{' '}
                <Link href="/contact" className="text-light-primary hover:underline">
                  /contact
                </Link>{' '}
                or email addresses entered in our footer digest opt-in.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              2. Cookies &amp; Session Security
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              We use essential <code className="font-mono text-mono-sm">HttpOnly</code>, <code className="font-mono text-mono-sm">Secure</code>, <code className="font-mono text-mono-sm">SameSite=Lax</code> HMAC-signed cookies (<code className="font-mono text-mono-sm">verdicta_user_session</code> and <code className="font-mono text-mono-sm">verdicta_reviewer</code>) across <code className="font-mono text-mono-sm">.verdicta.org</code> solely to maintain authenticated sessions and prevent duplicate voting. We do not use third-party advertising trackers or cross-site behavioral ad networks.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              3. Google reCAPTCHA v2 Protection
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Community review submission forms use Google reCAPTCHA v2 to block automated spam and coordinated review manipulation. Your interaction with the reCAPTCHA widget is subject to the Google Privacy Policy and Terms of Service.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              4. Zero Sale of Personal Data
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Verdicta does not sell, rent, or trade reviewer email addresses or private account data to third parties or reviewed vendors. Claimed businesses see only publicly displayed review fields and never receive your account email address.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              5. Your Privacy Rights &amp; Deletion Controls
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You can edit or delete any review you published directly at any time inside{' '}
              <Link href="/my-reviews" className="text-light-primary hover:underline">
                My Reviews
              </Link>
              . To request complete account deletion, newsletter unsubscription, or a copy of stored personal records under GDPR or CCPA, submit a &ldquo;Privacy or Data Request&rdquo; via{' '}
              <Link href="/contact" className="text-light-primary hover:underline">
                verdicta.org/contact
              </Link>{' '}
              or email <code className="font-mono text-mono-sm">legal@verdicta.org</code>.
            </p>
          </section>
        </article>
      </main>
    </>
  );
}
