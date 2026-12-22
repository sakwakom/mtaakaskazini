export type DemoOnlyRouteAction = 'allow' | 'redirect-demo' | 'not-found'

export function isDemoOnlyMode(env: Record<string, string | undefined> = process.env): boolean {
  return (env.DEMO_ONLY_MODE ?? '').trim().toLowerCase() === 'true'
}

export function isAllowedDemoPath(pathname: string): boolean {
  return pathname === '/demo' || pathname.startsWith('/demo/')
}

export function getDemoOnlyAction(pathname: string): DemoOnlyRouteAction {
  if (pathname === '/') return 'redirect-demo'
  if (isAllowedDemoPath(pathname)) return 'allow'
  return 'not-found'
}
