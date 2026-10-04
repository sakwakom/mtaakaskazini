/**
 * layout.tsx
 * The root layout of the public site: loads the fonts, shows the header, offer ticker,
 * page content and footer, runs the built-in page tracker, and loads Google Analytics,
 * Plausible, Clarity and Meta Pixel (after consent) using the IDs from Admin > Data >
 * Analytics settings.
 */
import React from 'react'
import { Anton, Source_Serif_4, Space_Mono } from 'next/font/google'
import './styles.css'
import { Header } from '@/components/Header'
import { OfferTicker } from '@/components/OfferTicker'
import { Footer } from '@/components/Footer'
import { PageTracker } from '@/components/PageTracker'
import { ThirdPartyAnalytics } from '@/components/ThirdPartyAnalytics'
import { getPayloadClient } from '@/lib/articles'
import { CLARITY_RE, DOMAIN_RE, GA4_RE, META_RE, cleanId } from '@/lib/analytics'
import type { Metadata } from 'next'

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })
const mono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-spacemono',
})

export const metadata: Metadata = {
  title: 'MtaaKaskazini',
  description: 'Sports, tech and the real people stories.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  // the .catch keeps the site working before the settings table exists
  const s = await payload
    .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
    .catch(() => null)

  return (
    <html lang="en" className={`${anton.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <Header />
        <OfferTicker />
        <main className="mx-auto max-w-[1400px] px-4 md:px-8">{children}</main>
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
