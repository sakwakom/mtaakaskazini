/**
 * layout.tsx
 * The root layout of the public site: fonts, site-wide metadata (name, tagline, canonical base,
 * default link preview, RSS link), dark mode by default (a small script applies the reader's
 * saved choice before the page paints), a "skip to content" link, header, scrolling ticker,
 * offer drop-down, the main content area, the paid event banner and ad banner above the footer,
 * the footer, the built-in page tracker, and Google Analytics, Plausible, Clarity and Meta
 * Pixel (after consent) using the IDs from Admin > Data > Analytics settings.
 */
import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { Anton, Source_Serif_4, Space_Mono } from 'next/font/google'
import './styles.css'
import { Header } from '@/components/Header'
import { TickerTape } from '@/components/TickerTape'
import { OfferTicker } from '@/components/OfferTicker'
import { AdSlot } from '@/components/AdSlot'
import { EventBanner } from '@/components/EventBanner'
import { Footer } from '@/components/Footer'
import { PageTracker } from '@/components/PageTracker'
import { ThirdPartyAnalytics } from '@/components/ThirdPartyAnalytics'
import { getPayloadClient } from '@/lib/articles'
import { CLARITY_RE, DOMAIN_RE, GA4_RE, META_RE, cleanId } from '@/lib/analytics'
import { SITE_NAME, SITE_URL, TAGLINE } from '@/lib/site'
import { OG_IMAGES } from '@/lib/ogImages'
import { BackToTop } from '@/components/BackToTop'

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })
const mono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-spacemono',
})

const DESCRIPTION = 'Sports, tech and the people behind the stories.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: ${TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
  openGraph: {
    siteName: SITE_NAME,
    type: 'website',
    title: `${SITE_NAME}: ${TAGLINE}`,
    description: DESCRIPTION,
    images: [OG_IMAGES['/'] ?? '/og'],
  },
  twitter: { card: 'summary_large_image' },
}

// runs before the page paints: dark is the default, light only if the reader chose it
const THEME_SCRIPT = `try{if(localStorage.getItem('mk_theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  // the .catch keeps the site working before the settings table exists
  const s = await payload
    .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
    .catch(() => null)

  return (
    <html
      lang="en"
      className={`dark ${anton.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <a
          href="#main"
          className="kicker sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-brand focus:px-4 focus:py-3 focus:text-white"
        >
          Skip to content
        </a>
        <Header />
        <TickerTape />
        <OfferTicker />
        <main id="main" tabIndex={-1} className="mx-auto max-w-[1400px] px-4 outline-none md:px-8">
          {children}
        </main>
        <div className="mx-auto max-w-[1400px] px-4 md:px-8">
          <EventBanner />
          <AdSlot slot="above-footer" />
        </div>
        <Footer />
        <BackToTop />

        <PageTracker enabled={s?.firstPartyEnabled !== false} />
        <ThirdPartyAnalytics
          ga4={cleanId(s?.ga4Id, GA4_RE)}
          plausible={cleanId(s?.plausibleDomain, DOMAIN_RE)}
          clarity={cleanId(s?.clarityId, CLARITY_RE)}
          metaPixel={cleanId(s?.metaPixelId, META_RE)}
          requireConsent={s?.requireConsent !== false}
        />
      </body>
    </html>
  )
}
