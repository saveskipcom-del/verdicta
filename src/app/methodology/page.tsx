import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Review Methodology & Open Rubric v4.2',
  description:
    'How Verdicta scores websites, SaaS platforms, AI apps, and hosting providers using 60% reproducible lab benchmarks and 40% verified user longevity.',
  path: '/methodology',
  keywords: ['Verdicta methodology', 'software review rubric', 'independent benchmarks'],
});

const METHODOLOGY_FAQS = [
  {
    question: 'How is the Verdicta editorial score weighted?',
    answer:
      'Every Verdicta editorial score combines 60% reproducible lab benchmarks (latency, Core Web Vitals, citation accuracy, pricing economics) and 40% verified practitioner longevity ratings.',
  },
  {
    question: 'Can software vendors pay to improve their Verdicta score?',
    answer:
      'No. Verdicta runs 100% ad-free with zero sponsored placements, and every subscription tested in our lab is purchased anonymously at retail rates.',
  },
];

export default function MethodologyPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'How Verdicta Scores Websites & Tools (Rubric v4.2)',
    description:
      'Open scoring rubric combining 60% empirical lab benchmarks with 40% verified community longevity ratings.',
    path: '/methodology',
    breadcrumbName: 'Methodology',
    pageType: 'AboutPage',
    faqs: METHODOLOGY_FAQS,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">Methodology</span>
          </nav>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              Open Rubric v4.2
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              100% Ad-free · Zero sponsored placements
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            How Verdicta scores websites &amp; tools
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Every Verdicta score blends 60% reproducible lab benchmarks with 40% verified user longevity ratings—without affiliate bias or paid tier boosts.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">60%</span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Empirical Lab Benchmarks
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Automated latency probes across 18 global PoPs, Core Web Vitals telemetry, API throughput, citation verification, and cold-start profiling.
            </p>
          </div>
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-lg text-light-secondary tabular-nums">40%</span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Verified User Longevity
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Weighted ratings from practitioners who have used the tool in production for 90+ days, audited against spam and vendor brigading.
            </p>
          </div>
        </section>

        <section className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Scoring Criteria by Category
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Category</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Primary Lab Probe</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Test Window</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">SaaS &amp; Productivity</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">Action latency, offline sync, API depth, seat economics</td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">45–90 days</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">AI &amp; Search</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">200-query primary citation audit, hallucination rate</td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">30 days</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">Web Hosting &amp; Cloud</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">18-region P50/P95 TTFB, cold starts, egress cost modeling</td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">60 days</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">Website Builders</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">Mobile LCP/CLS, semantic HTML, CMS scaling limits</td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">14-site audit</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="meth-faq-heading" className="flex flex-col gap-gutter-md">
          <h2 id="meth-faq-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Methodology FAQs
          </h2>
          {METHODOLOGY_FAQS.map((faq) => (
            <div
              key={faq.question}
              className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1"
            >
              <h3 className="font-headline text-headline-sm">{faq.question}</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">{faq.answer}</p>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap gap-gutter-md">
          <Link
            href="/categories"
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            Browse directory
          </Link>
          <Link
            href="/editorial-policy"
            className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg hover:border-light-primary"
          >
            Read Editorial Policy
          </Link>
        </div>
      </main>
    </>
  );
}
