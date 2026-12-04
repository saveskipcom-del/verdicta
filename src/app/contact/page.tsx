import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { ContactFormClient } from '@/components/ContactFormClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us — Editorial, Business Support & Trust Inquiries',
  description:
    'Contact Verdicta for editorial benchmark corrections, profile verification help, privacy requests, press inquiries, or security disclosures.',
  path: '/contact',
});

export default function ContactPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'Contact Verdicta',
    description:
      'Contact Verdicta for editorial corrections, business profile verification support, privacy inquiries, or press.',
    path: '/contact',
    breadcrumbName: 'Contact Us',
    pageType: 'ContactPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Contact Us
            </span>
          </nav>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Contact Verdicta
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Reach our independent editorial lab, trust moderation desk, or business verification support team. Typical response window is within 1–2 business days.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-8">
            <ContactFormClient />
          </div>

          <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
            <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Direct Channels
              </h2>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-primary">Editorial &amp; Corrections</span>
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  editorial@verdicta.org
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Report outdated pricing tiers or submit new product telemetry.
                </p>
              </div>

              <div className="flex flex-col gap-1 pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-secondary">Business Profiles &amp; Trust</span>
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  trust@verdicta.org
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Questions on DNS TXT claims, review disputes, or badge embeds.
                </p>
              </div>

              <div className="flex flex-col gap-1 pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  Privacy &amp; Legal
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  legal@verdicta.org
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Data export, deletion requests, or compliance inquiries.
                </p>
              </div>
            </div>

            <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Quick Self-Service Links
              </span>
              <Link href="/claim" className="font-label text-label-sm text-light-primary hover:underline">
                Verify domain ownership via DNS TXT →
              </Link>
              <Link href="/submit?mode=review" className="font-label text-label-sm text-light-primary hover:underline">
                Write a community review →
              </Link>
              <Link href="/reviewer-guidelines" className="font-label text-label-sm text-light-primary hover:underline">
                Read moderation &amp; dispute guidelines →
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
