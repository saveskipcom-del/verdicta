import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col items-start justify-center gap-gutter-md">
      <span className="font-mono text-mono-md text-light-primary">404 — Not Found</span>
      <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface">
        This verdict page could not be found.
      </h1>
      <p className="font-body text-body-md text-light-on-surface-variant">
        The product review or category may have moved. Browse our full directory or search the index.
      </p>
      <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm">
        <Link
          href="/"
          className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
        >
          Back to homepage
        </Link>
        <Link
          href="/categories"
          className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg hover:border-light-primary"
        >
          Browse directory
        </Link>
      </div>
    </main>
  );
}
