import type { Metadata } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_URL } from '@/data/reviews';

const spaceGrotesk = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Verdicta — Independent Reviews for Websites, Services & Verified Profiles',
    template: '%s | Verdicta',
  },
  description:
    'Independent lab-tested reviews, benchmarks, and verified user ratings for companies, websites, services, SaaS tools, AI apps, and verified profiles.',
  applicationName: 'Verdicta',
  authors: [{ name: 'Verdicta Editorial Lab' }],
  creator: 'Verdicta',
  publisher: 'Verdicta',
  alternates: {
    types: {
      'application/rss+xml': `${SITE_URL}/rss.xml`,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Verdicta',
    title: 'Verdicta — Independent Reviews for Websites, Services & Verified Profiles',
    description:
      'Independent lab-tested reviews, benchmarks, and verified user ratings for companies, websites, services, SaaS tools, AI apps, and verified profiles.',
    images: [
      {
        url: `${SITE_URL}/og-default.png`,
        width: 1200,
        height: 630,
        alt: 'Verdicta — Independent Web & Profile Review Index',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Verdicta — Independent Reviews for Websites, Services & Verified Profiles',
    description:
      'Independent lab-tested reviews, benchmarks, and verified user ratings for companies, websites, services, SaaS tools, AI apps, and verified profiles.',
    images: [`${SITE_URL}/og-default.png`],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://lh3.googleusercontent.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col">
        <SiteHeader />
        {children}
        <SiteFooter />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-E9HXBXKHG8"
          strategy="afterInteractive"
        />
        <Script id="google-analytics-ga4" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-E9HXBXKHG8');`}
        </Script>
      </body>
    </html>
  );
}
