import Link from 'next/link';
import { NewsletterBox } from '@/components/NewsletterBox';

export function SiteFooter() {
  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs max-w-md">
            <div className="flex items-center gap-gutter-sm">
              <a
                href="https://verdicta.org/"
                className="inline-flex items-center gap-2 font-headline text-headline-sm font-bold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary"
              >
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
              Independent software &amp; website trust index powered by reproducible edge benchmarks and verified practitioner ratings.
            </p>
          </div>

          <NewsletterBox />
        </div>

        {/* Organized 4-Column Portal Directory */}
        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 md:grid-cols-4 gap-gutter-lg pb-gutter-md border-b border-light-outline-variant/70 dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Explore
            </span>
            <Link href="/reviews" className="font-label text-label-md hover:text-light-primary transition-colors">
              Trust Index
            </Link>
            <Link href="/categories" className="font-label text-label-md hover:text-light-primary transition-colors">
              Categories
            </Link>
            <Link href="/search" className="font-label text-label-md hover:text-light-primary transition-colors">
              Search Profiles
            </Link>
            <Link href="/methodology" className="font-label text-label-md hover:text-light-primary transition-colors">
              Scoring Methodology
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Community &amp; Business
            </span>
            <Link href="/submit?mode=review" className="font-label text-label-md hover:text-light-primary transition-colors">
              Write a Review
            </Link>
            <Link href="/submit" className="font-label text-label-md hover:text-light-primary transition-colors">
              Submit a Profile
            </Link>
            <Link href="/for-businesses" className="font-label text-label-md hover:text-light-primary transition-colors">
              For Businesses
            </Link>
            <Link href="/claim" className="font-label text-label-md hover:text-light-primary transition-colors">
              Claim Profile
            </Link>
            <Link href="/auth" className="font-label text-label-md hover:text-light-primary transition-colors">
              Sign In
            </Link>
            <Link href="/my-reviews" className="font-label text-label-md hover:text-light-primary transition-colors">
              My Reviews
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Company &amp; Trust
            </span>
            <Link href="/about" className="font-label text-label-md hover:text-light-primary transition-colors">
              About Us
            </Link>
            <Link href="/editorial-policy" className="font-label text-label-md hover:text-light-primary transition-colors">
              Editorial Policy
            </Link>
            <Link href="/reviewer-guidelines" className="font-label text-label-md hover:text-light-primary transition-colors">
              Reviewer Guidelines
            </Link>
            <Link href="/contact" className="font-label text-label-md hover:text-light-primary transition-colors">
              Contact Us
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Legal &amp; Feeds
            </span>
            <Link href="/terms" className="font-label text-label-md hover:text-light-primary transition-colors">
              Terms of Service
            </Link>
            <Link href="/privacy" className="font-label text-label-md hover:text-light-primary transition-colors">
              Privacy Policy
            </Link>
            <Link href="/sitemap.xml" className="font-label text-label-md hover:text-light-primary transition-colors">
              Sitemap
            </Link>
            <Link href="/rss.xml" className="font-label text-label-md hover:text-light-primary transition-colors">
              RSS Feed
            </Link>
            <Link href="/llms.txt" className="font-label text-label-md hover:text-light-primary transition-colors">
              llms.txt
            </Link>
          </div>
        </nav>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            © 2026 Verdicta Index · verdicta.org · Zero sponsored placements
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Link href="/terms" className="hover:text-light-primary">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-light-primary">
              Privacy
            </Link>
            <Link href="/contact" className="hover:text-light-primary">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
