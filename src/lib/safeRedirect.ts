/**
 * safeRedirect.ts
 * Validates post-auth `next` redirect paths against open-redirect vectors
 * including protocol-relative URLs (`//evil.com`), backslash tricks (`/\evil.com`),
 * encoded backslashes (`/%5cevil.com`), explicit schemes (`https://`), and control chars.
 */
export function sanitizeRedirectPath(
  rawNext: string | null | undefined,
  fallback = '/',
): string {
  if (!rawNext || typeof rawNext !== 'string') return fallback
  const trimmed = rawNext.trim()
  if (!trimmed.startsWith('/')) return fallback
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  if (trimmed.includes('\\') || /%5c/i.test(trimmed)) return fallback
  if (trimmed.includes('://')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback

  try {
    const parsed = new URL(trimmed, 'https://redirect.internal')
    if (parsed.origin !== 'https://redirect.internal') return fallback
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}
