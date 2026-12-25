export interface ControlMeta {
  key: string
  label: string
  description: string
  path?: string
}

export const PAGE_CONTROLS = [
  { key: 'livescores', label: 'Livescores', path: '/livescores', description: 'Live match scores & calendar.' },
  { key: 'quiz', label: 'Quiz Hub', path: '/quiz', description: 'Quizzes, profiles, groups, and builder.' },
  { key: 'polls', label: 'Polls', path: '/polls', description: 'Community polls and results.' },
  { key: 'jobs', label: 'Jobs Board', path: '/jobs', description: 'Jobs listings, analysis, and posting.' },
  { key: 'events', label: 'Events', path: '/events', description: 'Events calendar and submissions.' },
  { key: 'startups', label: 'Startups & Raises', path: '/startups', description: 'Startup raises tracker & analysis.' },
  { key: 'gateTracker', label: 'Gate Tracker', path: '/gate-tracker', description: 'Club gate collection tracker.' },
  { key: 'dataTrove', label: 'Data Trove', path: '/data-trove', description: 'Historical datasets & From Our Past.' },
  { key: 'data', label: 'Data Stories', path: '/data', description: 'Interactive data journalism index.' },
  { key: 'ourStories', label: 'Our Stories', path: '/our-stories', description: 'People and community stories.' },
  { key: 'features', label: 'Features', path: '/features', description: 'Long-form editorial features.' },
  { key: 'pataGrao', label: 'Pata Grao', path: '/sports/pata-grao', description: 'Sports match discovery & venues.' },
  { key: 'jerseys', label: 'Jerseys', path: '/sports/jerseys', description: 'Club jerseys directory.' },
  { key: 'demo', label: 'Interactive Demo', path: '/demo', description: 'Public demo sandbox routes.' },
] as const satisfies readonly ControlMeta[]

export const NAV_CONTROLS = [
  { key: 'topUtilityBar', label: 'Top Utility Bar', description: 'Section switcher bar above the main header.' },
  { key: 'sectionSubNav', label: 'Section Sub-Navigation', description: 'Secondary category strip under the header.' },
  { key: 'theAnalyst', label: 'The Analyst Menu', description: 'Header dropdown for stats & analyst pages.' },
  { key: 'features', label: 'Features Menu', description: 'Header dropdown for editorial features.' },
  { key: 'livescores', label: 'Livescores Menu', description: 'Header dropdown for live scores.' },
  { key: 'quiz', label: 'Quiz Menu', description: 'Header dropdown for quizzes.' },
  { key: 'polls', label: 'Polls Menu', description: 'Header dropdown for polls.' },
  { key: 'jobs', label: 'Jobs Menu', description: 'Header dropdown for jobs.' },
  { key: 'events', label: 'Events Menu', description: 'Header dropdown for events.' },
  { key: 'newsletterLink', label: 'Header Newsletter Link', description: 'Newsletter anchor link in header.' },
  { key: 'subscribe', label: 'Header Subscribe Button', description: 'Primary Subscribe CTA in header.' },
  { key: 'search', label: 'Header Search Icon', description: 'Search button in header.' },
] as const satisfies readonly ControlMeta[]

export const SECTION_CONTROLS = [
  { key: 'tickerTape', label: 'Top Ticker Tape', description: 'Editorial ticker bar under the header.' },
  { key: 'offerTicker', label: 'Offers Ticker', description: 'Ticket/merch offers ticker bar.' },
  { key: 'eventBanner', label: 'Event Banner', description: 'Global banner shown above the footer.' },
  { key: 'globalChartsEnabled', label: 'Pushed Matrix Charts', description: 'Master switch for all Matrix charts pushed to frontend pages.' },
  { key: 'adHomeTop', label: 'Ad Slot: Home Top', description: 'Banner ad at the top of the homepage.' },
  { key: 'adHomeMiddle', label: 'Ad Slot: Home Middle', description: 'Banner ad mid-way down the homepage.' },
  { key: 'adSidebar', label: 'Ad Slot: Sidebar', description: 'Sidebar ad unit on the homepage.' },
  { key: 'adAboveFooter', label: 'Ad Slot: Above Footer', description: 'Global ad unit above the footer.' },
  { key: 'homeMostRead', label: 'Home: Most Read Column', description: 'Left column most-read stories on homepage.' },
  { key: 'homeTopPicks', label: 'Home: Top Picks', description: 'Right sidebar editor picks on homepage.' },
  { key: 'homeLivescore', label: 'Home: Livescore Widget', description: 'Livescore panel in homepage right sidebar.' },
  { key: 'homeLatestStrip', label: 'Home: Latest Strip', description: 'Horizontal strip of latest stories.' },
  { key: 'homeFeatureBand', label: 'Home: Feature of the Week', description: 'Full-width feature band.' },
  { key: 'homeDataStory', label: 'Home: Data Story Block', description: 'Interactive data story band on homepage.' },
  { key: 'homeOurPeople', label: 'Home: Our People Band', description: 'Full-width Our People spotlight band.' },
  { key: 'homeCategories', label: 'Home: Category Columns', description: 'Three-column category roundup band.' },
  { key: 'homeSponsored', label: 'Home: Sponsored Stories', description: 'Sponsored content band on homepage.' },
  { key: 'footerNewsletter', label: 'Footer Newsletter Form', description: 'Digest signup section above footer.' },
  { key: 'preferenceCenter', label: 'Preference Center Popup', description: 'Floating notification preference center for logged-in users.' },
] as const satisfies readonly ControlMeta[]

export type PageControlKey = (typeof PAGE_CONTROLS)[number]['key']
export type NavControlKey = (typeof NAV_CONTROLS)[number]['key']
export type SectionControlKey = (typeof SECTION_CONTROLS)[number]['key']

export interface SiteControlsState {
  pages: Record<PageControlKey, boolean>
  nav: Record<NavControlKey, boolean>
  sections: Record<SectionControlKey, boolean>
  maintenanceBannerEnabled: boolean
  maintenanceBannerText: string
  updatedByName?: string | null
  updatedAt?: string | null
}

const PROTECTED_PREFIXES = [
  '/Kaskazini',
  '/kaskazini',
  '/admin-dashboard',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/readyz',
  '/healthz',
  '/api',
  '/agent',
  '/cron',
]

function buildAllTrue<T extends readonly ControlMeta[]>(
  list: T,
): Record<T[number]['key'], boolean> {
  const out = {} as Record<T[number]['key'], boolean>
  for (const item of list) {
    out[item.key as T[number]['key']] = true
  }
  return out
}

export const DEFAULT_SITE_CONTROLS: SiteControlsState = {
  pages: buildAllTrue(PAGE_CONTROLS),
  nav: buildAllTrue(NAV_CONTROLS),
  sections: buildAllTrue(SECTION_CONTROLS),
  maintenanceBannerEnabled: false,
  maintenanceBannerText: '',
  updatedByName: null,
  updatedAt: null,
}

function normalizeGroup<T extends readonly ControlMeta[]>(
  list: T,
  rawGroup: unknown,
): Record<T[number]['key'], boolean> {
  const out = buildAllTrue(list)
  if (!rawGroup || typeof rawGroup !== 'object') return out
  const src = rawGroup as Record<string, unknown>
  for (const item of list) {
    const val = src[item.key]
    if (typeof val === 'boolean') {
      out[item.key as T[number]['key']] = val
    }
  }
  return out
}

export function normalizeSiteControls(raw: unknown): SiteControlsState {
  if (!raw || typeof raw !== 'object') {
    return {
      pages: { ...DEFAULT_SITE_CONTROLS.pages },
      nav: { ...DEFAULT_SITE_CONTROLS.nav },
      sections: { ...DEFAULT_SITE_CONTROLS.sections },
      maintenanceBannerEnabled: false,
      maintenanceBannerText: '',
      updatedByName: null,
      updatedAt: null,
    }
  }
  const doc = raw as Record<string, unknown>
  return {
    pages: normalizeGroup(PAGE_CONTROLS, doc.pages),
    nav: normalizeGroup(NAV_CONTROLS, doc.nav),
    sections: normalizeGroup(SECTION_CONTROLS, doc.sections),
    maintenanceBannerEnabled: doc.maintenanceBannerEnabled === true,
    maintenanceBannerText: typeof doc.maintenanceBannerText === 'string' ? doc.maintenanceBannerText : '',
    updatedByName: typeof doc.updatedByName === 'string' ? doc.updatedByName : null,
    updatedAt: typeof doc.updatedAt === 'string' ? doc.updatedAt : null,
  }
}

export function isProtectedPath(pathname: string): boolean {
  const clean = pathname.split(/[?#]/)[0] || '/'
  return PROTECTED_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`))
}

export function isPageEnabled(controls: SiteControlsState, key: PageControlKey): boolean {
  return controls.pages[key] !== false
}

export function isNavEnabled(controls: SiteControlsState, key: NavControlKey): boolean {
  return controls.nav[key] !== false
}

export function isSectionEnabled(controls: SiteControlsState, key: SectionControlKey): boolean {
  return controls.sections[key] !== false
}

/** Checks if a given href path belongs to a page currently disabled in SiteControls. */
export function isPathEnabled(controls: SiteControlsState, href: string): boolean {
  const clean = href.split(/[?#]/)[0] || '/'
  if (isProtectedPath(clean)) return true
  for (const p of PAGE_CONTROLS) {
    if (clean === p.path || clean.startsWith(`${p.path}/`)) {
      return isPageEnabled(controls, p.key)
    }
  }
  return true
}

export function sanitizeSiteControlsPayload(body: unknown):
  | {
      ok: true
      data: {
        pages: Record<PageControlKey, boolean>
        nav: Record<NavControlKey, boolean>
        sections: Record<SectionControlKey, boolean>
        maintenanceBannerEnabled: boolean
        maintenanceBannerText: string
      }
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request payload.' }
  }
  const src = body as Record<string, unknown>
  const normalized = normalizeSiteControls(src)
  const bannerText = String(src.maintenanceBannerText ?? normalized.maintenanceBannerText ?? '')
    .trim()
    .slice(0, 240)
  return {
    ok: true,
    data: {
      pages: normalized.pages,
      nav: normalized.nav,
      sections: normalized.sections,
      maintenanceBannerEnabled: Boolean(src.maintenanceBannerEnabled ?? normalized.maintenanceBannerEnabled),
      maintenanceBannerText: bannerText,
    },
  }
}

export function getPageRevalidatePaths(): string[] {
  return ['/', ...PAGE_CONTROLS.map((p) => p.path)]
}
