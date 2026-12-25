import { getPayloadClient } from './articles'
import {
  DEFAULT_SITE_CONTROLS,
  isPageEnabled,
  normalizeSiteControls,
  type PageControlKey,
  type SiteControlsState,
} from './siteControls'

export async function getSiteControls(): Promise<SiteControlsState> {
  try {
    const payload = await getPayloadClient()
    const raw = await payload.findGlobal({
      slug: 'site-controls' as never,
      overrideAccess: true,
    })
    return normalizeSiteControls(raw)
  } catch {
    return DEFAULT_SITE_CONTROLS
  }
}

export async function isPublicPageActive(key: PageControlKey): Promise<boolean> {
  const controls = await getSiteControls()
  return isPageEnabled(controls, key)
}
