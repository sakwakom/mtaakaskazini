const CACHE_NAME = 'ki-collect-shell-v4'
const HOST = self.location.hostname
const IS_DEV_OR_PREVIEW =
  HOST === 'localhost' ||
  HOST === '127.0.0.1' ||
  HOST.startsWith('ais-dev-') ||
  HOST.endsWith('.run.app')

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/collect-icon.svg']).catch(() => {})),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/Kaskazini')
  ) {
    return
  }

  if (req.mode === 'navigate' && url.pathname.startsWith('/agent')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !IS_DEV_OR_PREVIEW) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/agent'))),
    )
    return
  }

  if (url.pathname.startsWith('/_next/static/')) {
    // Never cache-first dev or preview chunks (un-hashed webpack module IDs change on restart)
    if (IS_DEV_OR_PREVIEW) {
      return
    }
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            const cc = (res.headers.get('cache-control') || '').toLowerCase()
            // Only persist truly immutable content-hashed production bundles
            if (res.ok && cc.includes('immutable') && !cc.includes('no-store')) {
              const copy = res.clone()
              caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {})
            }
            return res
          }),
      ),
    )
  }
})
