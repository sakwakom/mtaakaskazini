/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import { NextResponse } from 'next/server'
import { isPayloadDbAvailable } from '@/lib/dbAvailability'

export const POST = async (req: Request) => {
  if (!(await isPayloadDbAvailable())) {
    return NextResponse.json(
      { error: 'Database is not connected. Configure DATABASE_URL to use GraphQL.' },
      { status: 503 },
    )
  }
  const [{ default: config }, { GRAPHQL_POST }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/routes'),
  ])
  return GRAPHQL_POST(config)(req)
}

export const OPTIONS = async (req: Request) => {
  if (!(await isPayloadDbAvailable())) {
    return new NextResponse(null, { status: 204 })
  }
  const [{ default: config }, { REST_OPTIONS }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/routes'),
  ])
  return REST_OPTIONS(config)(req, { params: Promise.resolve({ slug: [] }) })
}
