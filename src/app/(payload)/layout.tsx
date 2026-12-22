/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import type { ServerFunctionClient } from 'payload'
import React from 'react'
import '@payloadcms/next/css'
import './custom.scss'
import { isPayloadDbAvailable } from '@/lib/dbAvailability'

type Args = {
  children: React.ReactNode
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  const [{ default: config }, { handleServerFunctions }, { importMap }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/layouts'),
    import('./Kaskazini/importMap.js'),
  ])
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

const Layout = async ({ children }: Args) => {
  const dbReady = await isPayloadDbAvailable()
  if (!dbReady) {
    return (
      <html lang="en">
        <body
          style={{
            backgroundColor: '#070b09',
            color: '#e5e7eb',
            fontFamily: 'sans-serif',
            margin: 0,
          }}
        >
          {children}
        </body>
      </html>
    )
  }

  const [{ default: config }, { RootLayout }, { importMap }] = await Promise.all([
    import('@payload-config'),
    import('@payloadcms/next/layouts'),
    import('./Kaskazini/importMap.js'),
  ])

  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      {children}
    </RootLayout>
  )
}

export default Layout
