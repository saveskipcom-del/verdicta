import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
          <Link href="/" className="font-headline text-headline-sm text-light-on-surface">
            Verdicta
          </Link>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Independent web &amp; product review index.
          </span>
        </div>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-gutter-md lg:gap-gutter-lg text-light-on-surface-variant"
        >
          <Link href="/editorial-policy" className="hover:text-light-on-surface transition-colors">
            <span className="font-label text-label-md">Editorial Policy</span>
          </Link>
          <Link href="/sitemap.xml" className="hover:text-light-on-surface transition-colors">
            <span className="font-label text-label-md">Sitemap</span>
          </Link>
          <Link href="/submit" className="hover:text-light-on-surface transition-colors">
            <span className="font-label text-label-md">Submit a Product</span>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
