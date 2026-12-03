'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/reviews', label: 'Reviews', matchPrefixes: ['/reviews', '/'] },
  { href: '/categories', label: 'Categories', matchPrefixes: ['/categories'] },
  { href: '/compare', label: 'Comparisons', matchPrefixes: ['/compare'] },
  { href: '/methodology', label: 'Methodology', matchPrefixes: ['/methodology'] },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (link: (typeof NAV_LINKS)[number]) => {
    if (link.href === '/reviews') {
      return pathname === '/' || pathname.startsWith('/reviews');
    }
    return link.matchPrefixes.some((p) => pathname.startsWith(p));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin h-14 md:h-16 flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm text-light-on-surface shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <span className="inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded bg-light-primary text-light-on-primary">
              <span className="material-symbols-outlined text-[18px] md:text-[20px]" aria-hidden="true">
                fact_check
              </span>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface">
              Verdicta
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-gutter-lg">
            {NAV_LINKS.map((link) => {
              const active = isActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'text-light-primary border-b-2 border-light-primary py-5'
                      : 'text-light-on-surface-variant hover:text-light-on-surface py-5 transition-colors duration-state-change'
                  }
                >
                  <span className="font-label text-label-lg">{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-gutter-md shrink-0">
          <Link
            href="/compare"
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label hover:border-light-primary hover:text-light-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="text-label-lg">Compare tools</span>
          </Link>
          <Link
            href="/submit?mode=review"
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded bg-light-primary text-light-on-primary font-label hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span className="text-label-lg">Write a review</span>
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {mobileOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={
                  active
                    ? 'py-1.5 text-light-primary'
                    : 'py-1.5 text-light-on-surface-variant hover:text-light-on-surface'
                }
              >
                <span className="font-label text-label-lg">{link.label}</span>
              </Link>
            );
          })}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <Link
              href="/compare"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg"
            >
              Compare tools
            </Link>
            <Link
              href="/submit?mode=review"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Write a review
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
