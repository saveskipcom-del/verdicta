'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SITE_URL } from '@/data/reviews';
import type { PublicUser } from '@/lib/d1';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SearchBar } from '@/components/SearchBar';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: 'home', matchPrefixes: ['/'] },
  { href: '/reviews', label: 'Reviews', matchPrefixes: ['/reviews'] },
  { href: '/categories', label: 'Categories', matchPrefixes: ['/categories'] },
  { href: '/claim', label: 'Claim Profile', matchPrefixes: ['/claim'] },
  { href: '/methodology', label: 'Methodology', matchPrefixes: ['/methodology'] },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isSubdomain, setIsSubdomain] = useState(false);
  const [authUser, setAuthUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      setIsSubdomain(host.endsWith('.verdicta.org') && host !== 'verdicta.org');
    }

    function refreshAuth() {
      fetch('/api/auth/me', { cache: 'no-store' })
        .then(
          (res) =>
            (res.ok ? res.json() : null) as Promise<{
              authenticated?: boolean;
              user?: PublicUser | null;
            } | null>
        )
        .then((data) => {
          setAuthUser(data?.authenticated && data.user ? data.user : null);
        })
        .catch(() => {});
    }

    refreshAuth();
    window.addEventListener('verdicta-auth-changed', refreshAuth);
    return () => {
      window.removeEventListener('verdicta-auth-changed', refreshAuth);
    };
  }, []);

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthUser(null);
    setAccountMenuOpen(false);
    setMobileOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('verdicta-auth-changed'));
    }
  }

  const isActive = (link: (typeof NAV_LINKS)[number]) => {
    if (link.href === '/') {
      return !isSubdomain && pathname === '/';
    }
    if (link.href === '/reviews') {
      return isSubdomain || pathname.startsWith('/reviews') || pathname.startsWith('/domain-review');
    }
    return link.matchPrefixes.some((p) => pathname.startsWith(p));
  };

  function resolveHref(path: string): string {
    return isSubdomain ? `${SITE_URL}${path}` : path;
  }

  function renderNavLink(
    href: string,
    className: string,
    children: React.ReactNode,
    ariaCurrent?: 'page',
    onClick?: () => void
  ) {
    if (isSubdomain) {
      return (
        <a href={resolveHref(href)} aria-current={ariaCurrent} onClick={onClick} className={className}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} aria-current={ariaCurrent} onClick={onClick} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin h-14 md:h-16 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md lg:gap-gutter-lg min-w-0">
          {renderNavLink(
            '/',
            'flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface shrink-0',
            <>
              <span className="inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
                <span className="material-symbols-outlined text-[18px] md:text-[20px]" aria-hidden="true">
                  fact_check
                </span>
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Verdicta
              </span>
            </>,
            undefined,
            () => setMobileOpen(false)
          )}

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-gutter-md">
            {NAV_LINKS.map((link) => {
              const active = isActive(link);
              return (
                <span key={link.href}>
                  {renderNavLink(
                    link.href,
                    active
                      ? 'inline-flex items-center gap-1 text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary py-5 whitespace-nowrap'
                      : 'inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface py-5 transition-colors duration-state-change whitespace-nowrap',
                    <>
                      {link.icon && (
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          {link.icon}
                        </span>
                      )}
                      <span className="font-label text-label-md">{link.label}</span>
                    </>,
                    active ? 'page' : undefined
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        {/* Desktop Top Bar Search + Actions */}
        <div className="hidden md:flex items-center gap-gutter-sm flex-1 justify-end max-w-xl min-w-0">
          <div className="w-full max-w-[260px] lg:max-w-[300px]">
            <SearchBar
              compact
              showTrending={false}
              placeholder="Search tools, domains..."
            />
          </div>

          <ThemeToggle />

          {authUser ? (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary font-label text-label-md whitespace-nowrap"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-light-primary text-light-on-primary text-[11px] font-bold uppercase">
                  {authUser.name.slice(0, 1)}
                </span>
                <span className="max-w-[96px] truncate text-light-on-surface dark:text-dark-on-surface">
                  {authUser.name}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-light-primary/12 text-light-primary font-mono text-[10px] uppercase">
                  {authUser.role}
                </span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  expand_more
                </span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container shadow-lg py-1.5 z-50 flex flex-col">
                  <div className="px-3 py-1.5 border-b border-light-outline-variant/60 text-body-sm">
                    <div className="font-label text-label-sm truncate">{authUser.email}</div>
                    <div className="font-mono text-[11px] text-light-on-surface-variant capitalize">
                      Role: {authUser.role}
                    </div>
                  </div>
                  {renderNavLink(
                    '/my-reviews',
                    'px-3 py-2 text-body-sm hover:bg-light-surface-container-low text-light-on-surface dark:text-dark-on-surface',
                    'My Reviews & Claims',
                    undefined,
                    () => setAccountMenuOpen(false)
                  )}
                  {renderNavLink(
                    '/claim',
                    'px-3 py-2 text-body-sm hover:bg-light-surface-container-low text-light-on-surface dark:text-dark-on-surface',
                    'Claim / Verify Profile',
                    undefined,
                    () => setAccountMenuOpen(false)
                  )}
                  {authUser.role === 'admin' &&
                    renderNavLink(
                      '/admin',
                      'px-3 py-2 text-body-sm hover:bg-light-surface-container-low text-light-secondary font-medium',
                      'Editorial Admin Console',
                      undefined,
                      () => setAccountMenuOpen(false)
                    )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-3 py-2 text-left text-body-sm text-light-error hover:bg-light-error/10 border-t border-light-outline-variant/60 mt-1"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            renderNavLink(
              '/auth',
              'inline-flex items-center justify-center px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-md shrink-0 whitespace-nowrap',
              'Sign in'
            )
          )}

          {renderNavLink(
            '/submit?mode=review',
            'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label hover:bg-light-primary-container transition-colors duration-state-change ease-state-change shrink-0 whitespace-nowrap',
            <span className="text-label-md">Write a review</span>
          )}
        </div>

        {/* Mobile Quick Controls: Search Toggle, ThemeToggle, Menu */}
        <div className="flex md:hidden items-center gap-gutter-xs shrink-0">
          {renderNavLink(
            '/',
            'inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface',
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              home
            </span>,
            undefined,
            () => {
              setMobileOpen(false);
              setMobileSearchOpen(false);
            }
          )}
          <button
            type="button"
            aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
            aria-expanded={mobileSearchOpen}
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileOpen(false);
            }}
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {mobileSearchOpen ? 'close' : 'search'}
            </span>
          </button>
          <ThemeToggle />
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => {
              setMobileOpen((prev) => !prev);
              setMobileSearchOpen(false);
            }}
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Tablet Nav Row (md only, between 768px and 1024px) */}
      <div className="hidden md:flex lg:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 items-center gap-gutter-md overflow-x-auto">
        {NAV_LINKS.map((link) => {
          const active = isActive(link);
          return (
            <span key={link.href}>
              {renderNavLink(
                link.href,
                active
                  ? 'inline-flex items-center gap-1 text-light-primary dark:text-dark-primary font-label text-label-md whitespace-nowrap'
                  : 'inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface font-label text-label-md whitespace-nowrap',
                <>
                  {link.icon && (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {link.icon}
                    </span>
                  )}
                  <span>{link.label}</span>
                </>,
                active ? 'page' : undefined
              )}
            </span>
          );
        })}
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md py-gutter-sm">
          <SearchBar
            compact
            showTrending={false}
            placeholder="Search tools, domains..."
            onNavigate={() => setMobileSearchOpen(false)}
          />
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link);
            return (
              <span key={link.href}>
                {renderNavLink(
                  link.href,
                  active
                    ? 'py-1.5 inline-flex items-center gap-1.5 text-light-primary dark:text-dark-primary'
                    : 'py-1.5 inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface',
                  <>
                    {link.icon && (
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {link.icon}
                      </span>
                    )}
                    <span className="font-label text-label-lg">{link.label}</span>
                  </>,
                  active ? 'page' : undefined,
                  () => setMobileOpen(false)
                )}
              </span>
            );
          })}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            {renderNavLink(
              '/my-reviews',
              'w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-outline-variant font-label text-label-md',
              'My Reviews & Claims',
              undefined,
              () => setMobileOpen(false)
            )}
            {authUser ? (
              <>
                {authUser.role === 'admin' &&
                  renderNavLink(
                    '/admin',
                    'w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-secondary text-light-secondary font-label text-label-md',
                    'Editorial Admin Console',
                    undefined,
                    () => setMobileOpen(false)
                  )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-error/50 text-light-error font-label text-label-md"
                >
                  Sign Out ({authUser.name} · {authUser.role})
                </button>
              </>
            ) : (
              renderNavLink(
                '/auth',
                'w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-outline-variant font-label text-label-lg',
                'Sign In / Create Account',
                undefined,
                () => setMobileOpen(false)
              )
            )}
            {renderNavLink(
              '/submit?mode=review',
              'w-full inline-flex items-center justify-center px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg',
              'Write a review',
              undefined,
              () => setMobileOpen(false)
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
