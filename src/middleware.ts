import { NextResponse, type NextRequest } from 'next/server'
import { isCrossSiteWrite } from '@/lib/csrf'
import { getDemoOnlyAction, isDemoOnlyMode } from '@/lib/demoOnly'
import { isAdminPanelPath, isHiddenDotfilePath } from '@/lib/requestSecurity'

/**
 * When DEMO_ONLY_MODE=true (e.g. a standalone demo preview on Vercel/Netlify), exposes ONLY /demo
 * routes (redirecting / -> /demo and returning 404 for every other path, including /admin and /api/*).
 * In normal mode, blocks hidden dot-file probes (except /.well-known/), marks the custom admin route
 * noindex without exposing it in robots.txt, and rejects cross-site writes to /api/* (CSRF).
 * Security headers and CSP live in next.config.ts.
 */
export function middleware(req: NextRequest): NextResponse {
  const { pathname } = req.nextUrl

  // Block automated scanner probes for /.env, /.git, /.htaccess, etc. (allow /.well-known/)
  if (isHiddenDotfilePath(pathname)) {
    const res = new NextResponse('Not Found', { status: 404 })
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  if (isDemoOnlyMode()) {
    const action = getDemoOnlyAction(pathname)
    if (action === 'redirect-demo') {
      const res = NextResponse.redirect(new URL('/demo', req.url))
      res.headers.set('X-Robots-Tag', 'noindex, nofollow')
      return res
    }
    if (action === 'not-found') {
      const res = new NextResponse('Not Found', { status: 404 })
      res.headers.set('X-Robots-Tag', 'noindex, nofollow')
      return res
    }
    const res = NextResponse.next()
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  if (pathname.startsWith('/api/') && isCrossSiteWrite(req.method, pathname, req.headers)) {
    return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 })
  }

  const res = NextResponse.next()
  if (isAdminPanelPath(pathname)) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
