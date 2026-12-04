import Link from 'next/link';
import { NewsletterBox } from '@/components/NewsletterBox';

export function SiteFooter() {
  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs max-w-md">
            <div className="flex items-center gap-gutter-sm">
              <a href="https://verdicta.org/" className="inline-flex items-center gap-2 font-headline text-headline-sm font-bold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-light-primary text-white">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    verified_user
                  </span>
                </span>
                Verdicta
              </a>
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-[11px] font-semibold">
                Real-Time Trust Index
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Independent web &amp; product review index powered by reproducible edge benchmarks and verified practitioner ratings.
            </p>
          </div>

          <NewsletterBox />
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md">
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            © 2026 Verdicta Index · verdicta.org · Zero sponsored placements
          </span>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-gutter-md lg:gap-gutter-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <Link href="/editorial-policy" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Editorial Policy</span>
            </Link>
            <Link href="/sitemap.xml" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Sitemap</span>
            </Link>
            <Link href="/rss.xml" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">RSS</span>
            </Link>
            <Link href="/llms.txt" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">llms.txt</span>
            </Link>
            <Link href="/claim" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Claim Profile</span>
            </Link>
            <Link href="/auth" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Sign In</span>
            </Link>
            <Link href="/my-reviews" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">My Reviews</span>
            </Link>
            <Link href="/submit" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Submit a Product</span>
            </Link>
            <Link href="/admin" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              <span className="font-label text-label-md">Editorial Admin</span>
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
