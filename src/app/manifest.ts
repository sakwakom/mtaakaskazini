import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kaskazini Intel Data Engine',
    short_name: 'KI Collect',
    description: 'Offline-first stadium match & event collection.',
    start_url: '/collect',
    scope: '/',
    display: 'standalone',
    background_color: '#070a08',
    theme_color: '#002d04',
    icons: [{ src: '/collect-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }
}