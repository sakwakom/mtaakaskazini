import { withPayload } from '@payloadcms/next/withPayload'
import dotenv from 'dotenv'
import fs from 'fs'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const isProd = process.env.NODE_ENV === 'production'

if (!isProd && fs.existsSync(path.join(dirname, '.env'))) {
  const currentDb = process.env.DATABASE_URL || ''
  if (!currentDb || currentDb.startsWith('mongodb://127.0.0.1/your-database-name')) {
    dotenv.config({ path: path.join(dirname, '.env'), override: true })
  }
}

// Hosts allowed inside iframes. Generated from src/lib/embeds.ts; tests/int/cspHosts.int.spec.ts fails if they drift apart.
const EMBED_FRAME_HOSTS = [
  'https://datawrapper.dwcdn.net',
  'https://www.datawrapper.de',
  'https://flo.uri.sh',
  'https://public.flourish.studio',
  'https://public.tableau.com',
  'https://e.infogram.com',
  'https://lookerstudio.google.com',
  'https://docs.google.com',
  'https://www.google.com',
  'https://www.openstreetmap.org',
  'https://www.youtube-nocookie.com',
  'https://www.youtube.com',
  'https://player.vimeo.com',
  'https://open.spotify.com',
  'https://w.soundcloud.com',
  'https://platform.twitter.com',
  'https://www.instagram.com',
  'https://www.tiktok.com',
]

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  allowedDevOrigins: ['*.run.app', 'ais-dev-qvhvgcfmxnaltlbcnq7gye-685447287421.europe-west1.run.app'],
  eslint: {
    // Standalone demo deployments only serve /demo (which already passes ESLint).
    ignoreDuringBuilds: process.env.DEMO_ONLY_MODE === 'true',
  },
  async headers() {
    const baseCsp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.googletagmanager.com https://plausible.io https://*.clarity.ms https://connect.facebook.net",
      "img-src 'self' data: blob: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      `frame-src 'self' https://challenges.cloudflare.com ${EMBED_FRAME_HOSTS.join(' ')}`,
      "connect-src 'self' https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://plausible.io https://*.clarity.ms https://c.bing.com https://www.facebook.com https://connect.facebook.net",
      "worker-src 'self' blob:",
      "media-src 'self' blob: https:",
      "manifest-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ]
    const cspHeaderKey =
      process.env.CSP_ENFORCE === 'true'
        ? 'Content-Security-Policy'
        : 'Content-Security-Policy-Report-Only'

    return [
      {
        source: '/((?!quiz/embed(?:/|$)).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          ...(isProd
            ? [
                { key: 'X-Frame-Options', value: 'DENY' },
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=31536000; includeSubDomains',
                },
              ]
            : []),
          {
            // report-only until CSP_ENFORCE=true is set at BUILD time (headers() is evaluated during the build)
            key: cspHeaderKey,
            value: [...baseCsp, ...(isProd ? ["frame-ancestors 'none'"] : [])].join('; '),
          },
        ],
      },
      {
        source: '/quiz/embed/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          ...(isProd
            ? [
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=31536000; includeSubDomains',
                },
              ]
            : []),
          {
            key: cspHeaderKey,
            value: [...baseCsp, 'frame-ancestors *'].join('; '),
          },
        ],
      },
      {
        source: '/sw-collect.js',
        headers: [
          { key: 'Cache-Control', value: 'no-store, must-revalidate' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/collect', destination: '/agent', permanent: true },
      { source: '/collect/:path*', destination: '/agent/:path*', permanent: true },
    ]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    webpackConfig.watchOptions = {
      ...(webpackConfig.watchOptions ?? {}),
      ignored: [
        '**/.git/**',
        '**/.playwright-cli/**',
        '**/backups/**',
        '**/node_modules/**',
      ],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig)
