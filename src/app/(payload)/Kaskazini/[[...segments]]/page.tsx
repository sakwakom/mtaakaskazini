/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import type { Metadata } from 'next'

import { isPayloadDbAvailable } from '@/lib/dbAvailability'

type Args = {
  params: Promise<{
    segments: string[]
  }>
  searchParams: Promise<{
    [key: string]: string | string[]
  }>
}

export const generateMetadata = async ({ params, searchParams }: Args): Promise<Metadata> => {
  if (!(await isPayloadDbAvailable())) {
    return { title: 'CMS Admin — Database Required' }
  }
  const [{ default: config }, { generatePageMetadata }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/views'),
  ])
  return generatePageMetadata({ config, params, searchParams })
}

const Page = async ({ params, searchParams }: Args) => {
  if (!(await isPayloadDbAvailable())) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            border: '1px solid #2a4a3a',
            borderRadius: '10px',
            backgroundColor: '#0d1411',
            padding: '28px',
          }}
        >
          <h1 style={{ fontSize: '20px', margin: '0 0 10px', color: '#ffffff' }}>
            Database connection required
          </h1>
          <p style={{ fontSize: '14px', lineHeight: 1.6, margin: 0, color: '#9ca3af' }}>
            The CMS admin panel requires a reachable PostgreSQL database configured via{' '}
            <code style={{ color: '#83c68e' }}>DATABASE_URL</code>. Other preview routes remain
            available.
          </p>
        </div>
      </main>
    )
  }
  const [{ default: config }, { RootPage }, { importMap }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/views'),
    import('../importMap'),
  ])
  return RootPage({ config, params, searchParams, importMap })
}

export default Page
