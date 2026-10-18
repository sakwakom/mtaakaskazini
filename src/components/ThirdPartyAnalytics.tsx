/**
 * ThirdPartyAnalytics.tsx (client component)
 * Loads Google Analytics 4, Plausible, Microsoft Clarity and Meta Pixel using the IDs
 * from Admin > Data > Analytics settings. When consent is required, nothing loads until
 * the reader clicks Accept. Meta Pixel also gets a PageView on every in-site page change
 * (the other tools detect that themselves). Nothing loads on staff and account pages.
 * Shows a consent banner, and listens for the footer's "Cookie settings" button so
 * readers can change their choice. Also exports that button.
 */
'use client'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const KEY = 'mk_consent'
const SKIP = [
  '/stats',
  '/gate-report',
  '/import-fixtures',
  '/login',
  '/signup',
  '/verify-email',
  '/unsubscribe',
  'gate-analysis',
]

type Choice = 'yes' | 'no' | 'unset' | null // null = not read yet

type Props = {
  ga4?: string | null
  plausible?: string | null
  clarity?: string | null
  metaPixel?: string | null
  requireConsent: boolean
}

export function CookieSettingsButton() {
  return (
    <button
      className="kicker underline"
      onClick={() => window.dispatchEvent(new Event('mk-consent-open'))}
    >
      Cookie settings
    </button>
  )
}

export function ThirdPartyAnalytics({ ga4, plausible, clarity, metaPixel, requireConsent }: Props) {
  const pathname = usePathname()
  const [choice, setChoice] = useState<Choice>(null)
  const lastPath = useRef<string | null>(null)

  const blocked = SKIP.some((p) => pathname === p || pathname?.startsWith(`${p}/`))
  const allowed = !blocked && (!requireConsent || choice === 'yes')

  // read the saved choice, and listen for "Cookie settings"
  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY)
      setChoice(v === 'yes' || v === 'no' ? v : 'unset')
    } catch {
      setChoice('unset')
    }
    const open = () => {
      try {
        localStorage.removeItem(KEY)
      } catch {}
      setChoice('unset')
    }
    window.addEventListener('mk-consent-open', open)
    return () => window.removeEventListener('mk-consent-open', open)
  }, [])

  // Meta Pixel counts the first page itself; later in-site page changes need a manual PageView
  useEffect(() => {
    if (lastPath.current === null) {
      lastPath.current = pathname
      return
    }
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    if (!allowed || !metaPixel) return
    const w = window as unknown as { fbq?: (...args: unknown[]) => void }
    w.fbq?.('track', 'PageView')
  }, [pathname, allowed, metaPixel])

  if (!ga4 && !plausible && !clarity && !metaPixel) return null

  const decide = (v: 'yes' | 'no') => {
    try {
      localStorage.setItem(KEY, v)
    } catch {}
    setChoice(v)
  }

  return (
    <>
      {allowed && ga4 && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4}');`}
          </Script>
        </>
      )}

      {allowed && plausible && (
        <Script
          defer
          data-domain={plausible}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      )}

      {allowed && clarity && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarity}");`}
        </Script>
      )}

      {allowed && metaPixel && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixel}');fbq('track','PageView');`}
        </Script>
      )}

      {requireConsent && choice === 'unset' && !blocked && (
        <div
          role="dialog"
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-50 border-t-4 border-ink bg-white p-4 shadow-lg"
        >
          <div className="mx-auto flex max-w-[1400px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-neutral-800">
              We would like to use analytics and advertising tools from other companies, such as
              Google and Meta, to understand how the site is used and to measure our ads. They may
              set cookies and share data with those companies. Our own basic statistics work without
              cookies either way.
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => decide('no')}
                className="kicker border border-ink px-4 py-3 hover:bg-neutral-100"
              >
                Decline
              </button>
              <button
                onClick={() => decide('yes')}
                className="kicker bg-ink px-4 py-3 text-white hover:bg-accent"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
