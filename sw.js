// Serves the saved files, so the game opens without internet. The page itself saves them, see keep() in app.js.
// Must equal V in files.js. It is written here so this file stands alone, and so a new version changes this file: that is how a phone on an older version finds out.
const V = 'noah-0.5'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
// this version's copy, then the internet, then an older copy
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  const o = { ignoreSearch: true, ignoreVary: true }; e.respondWith(caches.open(V).then(c => c.match(e.request, o)).then(r => r || fetch(e.request.url, { cache: 'no-cache' }).catch(() => caches.match(e.request, o).then(x => x || Response.error())))) })
