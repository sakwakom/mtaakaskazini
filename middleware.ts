import { NextResponse, type NextRequest } from 'next/server'
import { isCrossSiteWrite } from '@/lib/csrf'

/**
 * Rejects cross-site writes to /api/* (CSRF). Security headers and the CSP live in next.config.ts;
 * the login rate limit lives in the Users collection hook and /api/auth/login.
 */
export function middleware(req: NextRequest): NextResponse {
  if (isCrossSiteWrite(req.method, req.nextUrl.pathname, req.headers)) {
    return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 })
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*'],
}
