/* Self Dashboard service worker 鈥?offline shell + runtime caching */
const VERSION = 'v17'
const SHELL_CACHE = `dashboard-shell-${VERSION}`
const ASSET_CACHE = `dashboard-assets-${VERSION}`
const DATA_CACHE = `dashboard-data-${VERSION}`
const CURRENT = [SHELL_CACHE, ASSET_CACHE, DATA_CACHE]
const SHELL_URLS = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('dashboard-') && !CURRENT.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/news' || url.pathname === '/api/weekly-news') {
      event.respondWith(networkFirst(req, DATA_CACHE))
    }
    return
  }

  if (req.mode === 'navigate') {
    event.respondWith(navigate(req))
    return
  }

  // Unhashed pet assets: prefer network so updates show up immediately on refresh
  if (url.pathname.startsWith('/pet/')) {
    event.respondWith(networkFirst(req, ASSET_CACHE))
    return
  }

  event.respondWith(cacheFirst(req, ASSET_CACHE))
})

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const res = await fetch(req)
    if (res && res.ok) cache.put(req, res.clone())
    return res
  } catch (err) {
    const cached = await cache.match(req)
    if (cached) return cached
    return new Response(JSON.stringify({ error: '褰撳墠绂荤嚎锛屼笖鏆傛棤缂撳瓨鐨勮祫璁€?, items: [] }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}

async function navigate(req) {
  const cache = await caches.open(SHELL_CACHE)
  try {
    const res = await fetch(req)
    if (res && res.ok) cache.put('/', res.clone())
    return res
  } catch (err) {
    const cached = (await cache.match('/')) || (await cache.match('/index.html'))
    return cached || Response.error()
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(req)
  if (cached) return cached
  const res = await fetch(req)
  if (res && res.ok) cache.put(req, res.clone())
  return res
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus()
      }
      if (self.clients.openWindow) return self.clients.openWindow('/')
      return undefined
    }),
  )
})

