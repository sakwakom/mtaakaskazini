/**
 * layout.tsx
 * The root layout of the public site: fonts, dark mode by default (a small script applies the
 * reader's saved choice before the page paints), header, scrolling ticker (when live), offer
 * drop-down, page content, the paid event banner and the ad banner just above the footer, the
 * footer, the built-in page tracker, and Google Analytics, Plausible, Clarity and Meta Pixel
 * (after consent) using the IDs from Admin > Data > Analytics settings.
 */
import React from 'react'
import type { Metadata } from 'next'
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
import Script from 'next/script'
import { SITE_NAME } from '@/lib/site'

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })
const mono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-spacemono',
})

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: ${TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: 'Sports, tech and the people behind the stories.',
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
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <Header />
        <TickerTape />
        <OfferTicker />
        <main className="mx-auto max-w-[1400px] px-4 md:px-8">{children}</main>
        <div className="mx-auto max-w-[1400px] px-4 md:px-8">
          <EventBanner />
          <AdSlot slot="above-footer" />
        </div>
        <Footer />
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
