/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import { NextResponse } from 'next/server'
import { isPayloadDbAvailable } from '@/lib/dbAvailability'

const dbUnavailableResponse = () =>
  NextResponse.json(
    { error: 'Database is not connected. Configure DATABASE_URL to use Payload REST endpoints.' },
    { status: 503 },
  )

type MethodKey = 'REST_GET' | 'REST_POST' | 'REST_DELETE' | 'REST_PATCH' | 'REST_PUT'

const withDbGuard =
  (method: MethodKey) =>
  async (req: Request, context: { params: Promise<{ slug: string[] }> }) => {
    if (!(await isPayloadDbAvailable())) {
      return dbUnavailableResponse()
    }
    const [{ default: config }, routes] = await Promise.all([
      import('@payload-config'),
      import('@payloadcms/next/routes'),
    ])
    return routes[method](config)(req, context)
  }

export const GET = withDbGuard('REST_GET')
export const POST = withDbGuard('REST_POST')
export const DELETE = withDbGuard('REST_DELETE')
export const PATCH = withDbGuard('REST_PATCH')
export const PUT = withDbGuard('REST_PUT')

export const OPTIONS = async (req: Request, context: { params: Promise<{ slug: string[] }> }) => {
  if (!(await isPayloadDbAvailable())) {
    return new NextResponse(null, { status: 204 })
  }
  const [{ default: config }, { REST_OPTIONS }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/routes'),
  ])
  return REST_OPTIONS(config)(req, context)
}
