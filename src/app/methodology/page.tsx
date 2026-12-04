import Link from 'next/link';
import type { Metadata } from 'next';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const metadata: Metadata = buildPageMetadata({
  title: 'Review Methodology & First Verdict Rubric v5.0',
  description:
    'How Verdicta generates its First Verdict using live edge telemetry (latency, HTTPS headers, legal & pricing disclosures) and a weighted 5-pillar scoring rubric across 22 sectors.',
  path: '/methodology',
  keywords: [
    'Verdicta methodology',
    'First Verdict rubric',
    'website trust scoring',
    'independent software benchmarks',
  ],
});

const FIRST_VERDICT_PILLARS = [
  {
    weight: '25%',
    title: 'Trust, Legal & Transparency',
    blend: '40% Live Disclosure Probe + 60% Claims Audit',
    details:
      'Verifies HTTPS transport, accessible Privacy Policy, Terms of Service, company/contact ownership disclosures, and flags exaggerated claims or hidden billing traps.',
    tone: 'text-light-primary',
  },
  {
    weight: '20%',
    title: 'Security & Technical Performance',
    blend: '40% Edge Telemetry Probe + 60% Stability Review',
    details:
      'Measures real HTTP TTFB response latency, status reliability, and modern security headers (HSTS, CSP, frame protection) alongside UX responsiveness.',
    tone: 'text-light-secondary',
  },
  {
    weight: '20%',
    title: 'Pricing Clarity & Value Economics',
    blend: 'Public Plan & Refund Audit',
    details:
      'Evaluates whether starter/paid tiers, free plans, usage caps, and cancellation terms are clearly published or obscured behind opaque sales funnels.',
    tone: 'text-light-primary',
  },
  {
    weight: '20%',
    title: 'Core Utility & Feature Depth',
    blend: 'Product & Workflow Analysis',
    details:
      'Assesses how effectively the website or software solves its stated problem, cross-platform coverage, onboarding ergonomics, and practical limits.',
    tone: 'text-light-secondary',
  },
  {
    weight: '15%',
    title: 'Legitimacy & Market Reputation',
    blend: 'Differentiation & Support Check',
    details:
      'Examines customer documentation depth, support accessibility, category differentiation, and whether real-world positioning matches product reality.',
    tone: 'text-light-primary',
  },
];

const SCORE_BANDS = [
  {
    range: '8.8 – 9.6',
    label: 'Top Rated / Leader',
    color: 'bg-[#00B67A]/12 text-[#008A5C] border-[#00B67A]/30',
    criteria:
      'Verified legal disclosures, public transparent pricing, fast HTTPS response, strong security headers, high utility, and zero hype red flags.',
  },
  {
    range: '7.4 – 8.7',
    label: 'Credible / Recommended',
    color: 'bg-light-primary/10 text-light-primary border-light-primary/30',
    criteria:
      'Reliable product or business with clear value and balanced trade-offs such as higher pricing, learning curve, or narrower free-tier scope.',
  },
  {
    range: '5.5 – 7.3',
    label: 'Mixed / Developing',
    color: 'bg-light-surface-container-high text-light-on-surface border-light-outline-variant',
    criteria:
      'Partial disclosure gaps, custom/unclear pricing, early-stage stability limits, or mixed user-facing transparency.',
  },
  {
    range: '1.0 – 5.4',
    label: 'High Caution',
    color: 'bg-light-error-container text-light-on-error-container border-light-error/30',
    criteria:
      'Missing privacy/terms disclosures, unrealistic guarantees or aggressive VSL funnels, severe reachability issues, or billing red flags.',
  },
];

const METHODOLOGY_FAQS = [
  {
    question: 'How does Verdicta calculate its First Verdict when adding a new website profile?',
    answer:
      'When a new profile is added, Verdicta runs a two-stage First Verdict pipeline: (1) an automated edge telemetry probe measuring live response latency (TTFB), HTTPS security headers (HSTS, CSP, frame protection), and verifiable legal/pricing page disclosures, followed by (2) a weighted 5-pillar evaluation scored deterministically from 0.25*Trust + 0.20*Security + 0.20*Pricing + 0.20*Utility + 0.15*Reputation.',
  },
  {
    question: 'Do new profiles start with fake user ratings or premature Verified badges?',
    answer:
      'No. Every newly added profile begins with 0 community reviews ("First Verdict" state) until genuine users submit reviews. New reviewer accounts publish as Community Member by default, and Verified shields are awarded only after moderation or verification.',
  },
  {
    question: 'Can companies pay to boost their First Verdict or remove critical reviews?',
    answer:
      'Never. Verdicta runs 100% ad-free with zero pay-to-remove or pay-to-boost arrangements. Claimed business owners may post public official replies, but cannot alter the scoring formula or suppress authentic community feedback.',
  },
  {
    question: 'What happens if a website blocks automated telemetry probes (HTTP 403 / WAF)?',
    answer:
      'If a website blocks direct automated requests via a strict firewall, Verdicta records the probe as inconclusive rather than falsely penalizing its legal disclosures, and calculates the First Verdict across the remaining verifiable analyst rubric criteria until human audits or community reviews accumulate.',
  },
];

export default function MethodologyPage() {
  const jsonLd = buildEditorialPageJsonLd({
    name: 'How Verdicta Calculates First Verdicts & Scores Profiles (Rubric v5.0)',
    description:
      'Open scoring rubric v5.0 combining live edge telemetry, transparent 5-pillar First Verdict weighting, and community review calibration.',
    path: '/methodology',
    breadcrumbName: 'Methodology',
    pageType: 'AboutPage',
    faqs: METHODOLOGY_FAQS,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Header */}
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
              Open Rubric v5.0
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              First Verdict Pipeline · Zero Paid Boosts · Full Transparency
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
            How Verdicta builds every First Verdict &amp; TrustScore
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-3xl">
            When a new website profile joins Verdicta, its First Verdict (0–10) is computed deterministically from live automated edge probes and a weighted 5-pillar analyst rubric—never guessed arbitrarily or distorted by affiliate payouts.
          </p>
        </div>

        {/* Two-Stage Overview */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div className="p-gutter-lg rounded-md border border-light-primary/30 bg-light-surface-container-lowest flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
              Stage 1 · Automated Edge Probe
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Live Telemetry &amp; Disclosure Scan
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Before drafting a First Verdict, Verdicta inspects the live homepage and <code className="font-mono text-mono-sm">/pricing</code> route to capture objective signals:
            </p>
            <ul className="flex flex-col gap-1.5 font-body text-body-sm text-light-on-surface-variant pt-1">
              <li>• <strong>Latency &amp; Availability:</strong> Live TTFB (ms), HTTP status, and HTTPS redirects.</li>
              <li>• <strong>Security Headers:</strong> HSTS, Content-Security-Policy, and clickjacking protection.</li>
              <li>• <strong>Legal &amp; Identity Signals:</strong> Privacy Policy, Terms of Service, Contact/About links.</li>
              <li>• <strong>Pricing &amp; SEO Hygiene:</strong> Public plan disclosures, canonical URL, and structured data.</li>
            </ul>
          </div>

          <div className="p-gutter-lg rounded-md border border-light-secondary/35 bg-light-surface-container-lowest flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-secondary">
              Stage 2 · Weighted 5-Pillar First Verdict
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Deterministic Score + Community Separation
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Live probe metrics blend directly with 5 standardized pillar evaluations via fixed weights so every score matches verifiable evidence:
            </p>
            <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface">
              First Verdict = 0.25·Trust + 0.20·Security + 0.20·Pricing + 0.20·Utility + 0.15·Reputation
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Community TrustScore (1–5★) remains cleanly separated at <strong>0 reviews</strong> until real users contribute verified feedback.
            </p>
          </div>
        </section>

        {/* 5 Weighted Pillars */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              The 5 First Verdict Scoring Pillars (100% Weight)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Every profile&apos;s benchmark scorecard displays the exact weighted result for each pillar below.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {FIRST_VERDICT_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display text-headline-lg tabular-nums ${pillar.tone}`}>
                    {pillar.weight}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-light-surface-container-low text-light-on-surface-variant">
                    {pillar.blend}
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  {pillar.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {pillar.details}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Score Calibration Bands */}
        <section className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              First Verdict Calibration Bands
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Unlike inflated directories where every listing starts above 8.0, Verdicta calibrates profiles across full trust tiers—including explicit <strong>High Caution</strong> flags below 5.5.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {SCORE_BANDS.map((band) => (
              <div
                key={band.range}
                className={`p-gutter-md rounded border flex flex-col gap-1.5 ${band.color}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-title-md">{band.label}</span>
                  <span className="font-mono text-mono-md font-semibold tabular-nums">
                    {band.range} / 10
                  </span>
                </div>
                <p className="font-body text-body-sm opacity-90">{band.criteria}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sector Criteria Table */}
        <section className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Primary Inspection Signals by Sector
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Sector</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Primary Verification Focus</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Cadence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">Electronics, AI &amp; SaaS</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                    Live TTFB, security headers, API/docs depth, free-tier vs seat economics
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">First Verdict + Quarterly</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">Money, Banking &amp; Insurance</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                    Fee &amp; FX spread transparency, HSTS/CSP posture, regulatory/legal disclosures
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">First Verdict + Monthly</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">E-Commerce, Health &amp; Direct Stores</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                    Refund/return policies, subscription cancellation clarity, verifiable claims vs VSL hype
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">First Verdict + Flagged</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-label text-label-md">Services, Legal, Travel &amp; Local</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                    Company identity/contact reachability, pricing clarity, real user review moderation
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-right">Continuous Community</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQs */}
        <section aria-labelledby="meth-faq-heading" className="flex flex-col gap-gutter-md">
          <h2 id="meth-faq-heading" className="font-headline text-headline-md text-light-on-surface">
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
            Browse 22 Categories
          </Link>
          <Link
            href="/editorial-policy"
            className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg hover:border-light-primary"
          >
            Read Editorial Policy
          </Link>
          <Link
            href="/reviewer-guidelines"
            className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg hover:border-light-primary"
          >
            Reviewer Guidelines
          </Link>
        </div>
      </main>
    </>
  );
}
