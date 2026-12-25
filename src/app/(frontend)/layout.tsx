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
import { getCurrentUser } from '@/lib/auth'
import PreferenceCenter from '@/components/PreferenceCenter'
import { isDemoOnlyMode } from '@/lib/demoOnly'
import { getSiteControls } from '@/lib/siteControlsServer'
import { isSectionEnabled } from '@/lib/siteControls'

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

const THEME_SCRIPT = `try{if(localStorage.getItem('mk_theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  if (isDemoOnlyMode()) {
    return (
      <html
        lang="en"
        className={`dark ${anton.variable} ${serif.variable} ${mono.variable}`}
        suppressHydrationWarning
      >
        <body suppressHydrationWarning className="flex min-h-screen flex-col bg-[#060a08] text-white">
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-2 py-2 outline-none sm:px-4"
          >
            {children}
          </main>
        </body>
      </html>
    )
  }

  const payload = await getPayloadClient()
  
  const [s, controls] = await Promise.all([
    payload
      .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
      .catch(() => null),
    getSiteControls(),
  ])

  // --- New: Fetch Preference Center data ---
  const user = await getCurrentUser()
  let prefs = null
  let isSubbed = false
  if (user) {
    const pRes = await payload.find({ collection: 'notification-prefs', where: { user: { equals: user.id } }, limit: 1, overrideAccess: true })
    prefs = pRes.docs[0]
    if (user.email) {
      const sRes = await payload.find({ collection: 'subscribers', where: { email: { equals: user.email } }, limit: 1, overrideAccess: true })
      isSubbed = sRes.docs[0]?.status === 'active'
    }
  }
  // ----------------------------------------

  return (
    <html
      lang="en"
      className={`dark ${anton.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="flex min-h-screen flex-col">
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <a
          href="#main"
          className="kicker sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-brand focus:px-4 focus:py-3 focus:text-white"
        >
          Skip to content
        </a>

        <Header controls={controls} />
        {controls.maintenanceBannerEnabled && controls.maintenanceBannerText && (
          <div
            role="status"
            className="border-b border-dotted border-[#83c68e]/40 bg-[#1a2e22] px-4 py-2 text-center font-mono text-xs text-[#83c68e]"
          >
            {controls.maintenanceBannerText}
          </div>
        )}
        {isSectionEnabled(controls, 'tickerTape') && <TickerTape />}
        {isSectionEnabled(controls, 'offerTicker') && <OfferTicker />}

        {/* Rule #8: Group with Spacing. Added py to push content away from header/footer */}
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 py-6 outline-none sm:py-8 md:px-8 md:py-12"
        >
          {children}
        </main>

        <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 md:px-8 mt-auto">
          {isSectionEnabled(controls, 'eventBanner') && <EventBanner />}
          {isSectionEnabled(controls, 'adAboveFooter') && <AdSlot slot="above-footer" />}
        </div>
        <Footer controls={controls} />
        <BackToTop />

        {/* --- New: Global Preference Center Popup --- */}
        {user && isSectionEnabled(controls, 'preferenceCenter') && (
          <PreferenceCenter
            initialPrefs={prefs || {}}
            isSubscribedToNewsletter={isSubbed}
          />
        )}
        {/* ------------------------------------------- */}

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