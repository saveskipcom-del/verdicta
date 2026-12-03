import Link from 'next/link';
import type { Metadata } from 'next';
import { AdminConsoleClient } from '@/components/AdminConsoleClient';

export const metadata: Metadata = {
  title: 'Editorial Admin & Moderation Console',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-sm">
        <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
          <Link href="/" className="hover:text-light-primary">
            <span className="font-label text-label-md">Home</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-label text-label-md text-light-on-surface">Editorial Admin</span>
        </nav>

        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Verdicta Editorial &amp; Security Console
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Moderate verified user reviews, triage submitted tools, and review D1 security audit events.
        </p>
      </div>

      <AdminConsoleClient />
    </main>
  );
}
