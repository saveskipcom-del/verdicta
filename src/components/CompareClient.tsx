'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getProductVisitUrl, getReviewPublicUrl, type ProductReview } from '@/data/reviews';

interface CompareClientProps {
  allReviews: ProductReview[];
  initialSlugs: string[];
}

export function CompareClient({ allReviews, initialSlugs }: CompareClientProps) {
  const router = useRouter();
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => {
    const valid = initialSlugs.filter((s) => allReviews.some((r) => r.slug === s));
    if (valid.length >= 2) return valid.slice(0, 3);
    return ['linear', 'jira', 'notion'];
  });

  const selectedProducts = useMemo(
    () =>
      selectedSlugs
        .map((slug) => allReviews.find((r) => r.slug === slug))
        .filter((r): r is ProductReview => Boolean(r)),
    [allReviews, selectedSlugs]
  );

  const highestEditorial = selectedProducts.length
    ? Math.max(...selectedProducts.map((p) => p.editorialScore))
    : 0;
  const highestUser = selectedProducts.length
    ? Math.max(...selectedProducts.map((p) => p.userRating))
    : 0;

  function updateSlot(index: number, newSlug: string) {
    const updated = [...selectedSlugs];
    updated[index] = newSlug;
    setSelectedSlugs(updated);
    router.replace(`/compare?tools=${updated.join(',')}`, { scroll: false });
  }

  function addThirdSlot() {
    if (selectedSlugs.length >= 3) return;
    const candidate = allReviews.find((r) => !selectedSlugs.includes(r.slug));
    if (!candidate) return;
    const updated = [...selectedSlugs, candidate.slug];
    setSelectedSlugs(updated);
    router.replace(`/compare?tools=${updated.join(',')}`, { scroll: false });
  }

  function removeSlot(index: number) {
    if (selectedSlugs.length <= 2) return;
    const updated = selectedSlugs.filter((_, i) => i !== index);
    setSelectedSlugs(updated);
    router.replace(`/compare?tools=${updated.join(',')}`, { scroll: false });
  }

  const presetPairs = [
    { label: 'Linear vs Jira vs Notion', slugs: ['linear', 'jira', 'notion'] },
    { label: 'Cloudflare Pages vs Vercel', slugs: ['cloudflare-pages', 'vercel'] },
    { label: 'Framer vs Webflow', slugs: ['framer-sites', 'webflow'] },
    { label: 'Perplexity Pro vs Cursor', slugs: ['perplexity-pro', 'cursor'] },
  ];

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <span className="font-label text-label-md text-light-on-surface-variant">Popular matchups:</span>
        {presetPairs.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setSelectedSlugs(preset.slugs);
              router.replace(`/compare?tools=${preset.slugs.join(',')}`, { scroll: false });
            }}
            className="px-3 py-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Product Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {selectedSlugs.map((slug, idx) => (
          <div
            key={`${idx}-${slug}`}
            className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-xs"
          >
            <div className="flex items-center justify-between">
              <label htmlFor={`slot-${idx}`} className="font-label text-label-sm text-light-on-surface-variant">
                Tool {idx + 1}
              </label>
              {selectedSlugs.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeSlot(idx)}
                  className="font-label text-label-sm text-light-tertiary hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
            <select
              id={`slot-${idx}`}
              value={slug}
              onChange={(e) => updateSlot(idx, e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm font-label text-light-on-surface focus:border-light-primary focus:outline-none"
            >
              {allReviews.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.name} ({r.editorialScore.toFixed(1)}/10 · {r.subCategory})
                </option>
              ))}
            </select>
          </div>
        ))}

        {selectedSlugs.length < 3 && (
          <button
            type="button"
            onClick={addThirdSlot}
            className="p-gutter-md rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low/50 hover:border-light-primary text-light-primary flex items-center justify-center gap-gutter-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Add 3rd tool to compare</span>
          </button>
        )}
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
        <table className="w-full min-w-[640px] text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-3.5 w-48 font-label text-label-md text-light-on-surface-variant">
                Attribute
              </th>
              {selectedProducts.map((p) => (
                <th key={p.slug} scope="col" className="px-4 py-3.5">
                  <div className="flex flex-col gap-0.5">
                    <Link href={getReviewPublicUrl(p)} className="font-headline text-headline-sm text-light-primary hover:underline">
                      {p.name}
                    </Link>
                    <span className="font-body text-body-sm text-light-on-surface-variant font-normal">
                      {p.subCategory}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Editorial Score
              </th>
              {selectedProducts.map((p) => {
                const isWinner = p.editorialScore === highestEditorial;
                return (
                  <td key={p.slug} className="px-4 py-3.5">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                        {p.editorialScore.toFixed(1)}
                      </span>
                      {isWinner && (
                        <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                          Highest
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                User Rating
              </th>
              {selectedProducts.map((p) => {
                const isWinner = p.userRating === highestUser;
                return (
                  <td key={p.slug} className="px-4 py-3.5">
                    <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                      {p.userRating.toFixed(1)} ★ ({p.userReviewCount.toLocaleString()})
                    </span>
                    {isWinner && (
                      <span className="ml-2 font-label text-label-sm text-light-secondary">· Top rated</span>
                    )}
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Starting Price
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 font-mono text-mono-md tabular-nums">
                  {p.startingPrice}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Free Tier / Open Source
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 font-body text-body-sm text-light-on-surface-variant">
                  {p.hasFreeTier ? 'Free tier yes' : 'Paid only'} · {p.isOpenSource ? 'Open source' : 'Proprietary'}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Best For
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 font-body text-body-sm text-light-on-surface">
                  {p.bestFor}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Platforms
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 font-body text-body-sm text-light-on-surface-variant">
                  {p.platforms}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface align-top">
                Key Strengths
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 align-top">
                  <ul className="flex flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
                    {p.pros.map((pro) => (
                      <li key={pro}>• {pro}</li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface align-top">
                Trade-offs
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 align-top">
                  <ul className="flex flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
                    {p.cons.map((con) => (
                      <li key={con}>• {con}</li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface">
                Lab Benchmarks
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5 align-top">
                  <div className="flex flex-col gap-1.5">
                    {p.benchmarks.map((b) => (
                      <div key={b.criterion} className="flex items-center justify-between gap-2 text-body-sm">
                        <span className="text-light-on-surface-variant">{b.criterion}</span>
                        <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                          {b.score.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Full Review &amp; Visit
              </th>
              {selectedProducts.map((p) => (
                <td key={p.slug} className="px-4 py-3.5">
                  <div className="flex flex-col gap-1.5">
                    <Link
                      href={getReviewPublicUrl(p)}
                      className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Read {p.name} review
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </Link>
                    <a
                      href={getProductVisitUrl(p)}
                      target="_blank"
                      rel={
                        p.affiliateUrl
                          ? 'noopener noreferrer nofollow sponsored'
                          : 'noopener noreferrer nofollow'
                      }
                      className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                    >
                      Visit {p.websiteDomain}
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        open_in_new
                      </span>
                    </a>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
