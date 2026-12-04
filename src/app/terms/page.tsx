import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service (ToS)',
  description:
    'Terms of Service governing user accounts, verified software reviews, claimed business profiles, and TrustBadge widget embeds on Verdicta.',
  path: '/terms',
});

export default function TermsOfServicePage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Terms of Service | Verdicta',
    description:
      'Terms of Service governing Verdicta reviewer accounts, business profile claims, content integrity, and TrustBadge embeds.',
    path: '/terms',
    breadcrumbName: 'Terms of Service',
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
              Terms of Service
            </span>
          </nav>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Terms of Service
          </h1>
          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            Effective Date: December 1, 2026 · Canonical URL: verdicta.org/terms
          </p>
        </header>

        <article className="flex flex-col gap-gutter-lg p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              1. Acceptance of Terms
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              By accessing or using Verdicta (<code className="font-mono text-mono-sm">verdicta.org</code> and all profile subdomains <code className="font-mono text-mono-sm">*.verdicta.org</code>), creating an account, claiming a business profile, or submitting a review, you agree to be bound by these Terms of Service and our{' '}
              <Link href="/privacy" className="text-light-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              2. Accounts &amp; Role-Based Access
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Verdicta provides role-based accounts for individual community reviewers (<code className="font-mono text-mono-sm">user</code>) and verified company representatives (<code className="font-mono text-mono-sm">owner</code>). You are responsible for safeguarding your login credentials and ensuring all registration information is accurate. Accounts created using automated bots, disposable abuse scripts, or impersonated identities may be suspended without notice.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              3. Review Authenticity &amp; Prohibited Conduct
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You represent that any review you publish reflects your genuine, first-hand experience with the reviewed software, website, or service in accordance with our{' '}
              <Link href="/reviewer-guidelines" className="text-light-primary hover:underline">
                Reviewer Guidelines
              </Link>
              . Strictly prohibited activities include: posting paid, coerced, or undisclosed affiliate/employee self-reviews; submitting defamatory falsehoods, doxxing, or malware links; attempting to bypass Google reCAPTCHA or rate limits; and coordinating review bombing campaigns.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              4. Claimed Company Profiles &amp; Official Replies
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Authorized company representatives may claim a profile via domain DNS TXT verification or editorial review on{' '}
              <Link href="/claim" className="text-light-primary hover:underline">
                /claim
              </Link>
              . Claiming a profile grants permission to post official public replies and display live Verdicta TrustBadges. Claiming does not grant permission to alter editorial scores, suppress legitimate critical reviews, or obtain private reviewer identities.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              5. License to User Content &amp; TrustBadge Widgets
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You retain ownership of the reviews you author and grant Verdicta a worldwide, non-exclusive, royalty-free license to display, aggregate, and index your published review content across Verdicta directories and RSS/structured feeds until you edit or delete it via{' '}
              <Link href="/my-reviews" className="text-light-primary hover:underline">
                My Reviews
              </Link>
              . Verified businesses are granted a revocable license to embed un-modified TrustBadge SVG snippets linking back to their Verdicta profile.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              6. Disclaimers &amp; Limitation of Liability
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Verdicta reviews, latency measurements, and pricing snapshots are provided &ldquo;as is&rdquo; for informational purposes only and do not constitute legal, financial, or procurement advice. Software pricing and capabilities change rapidly; verify current terms directly on vendor websites before purchasing. To the maximum extent permitted by law, Verdicta shall not be liable for indirect, incidental, or consequential damages arising from reliance on index data.
            </p>
          </section>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              7. Questions &amp; Notices
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              For legal notices, copyright/DMCA takedowns, or ToS questions, contact us at{' '}
              <Link href="/contact" className="text-light-primary hover:underline">
                verdicta.org/contact
              </Link>{' '}
              or <code className="font-mono text-mono-sm">legal@verdicta.org</code>.
            </p>
          </section>
        </article>
      </main>
    </>
  );
}
