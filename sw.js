// Keeps every file on the phone, so the app opens without internet. Change V with every version.
const V = 'noah-0.2', A = 'assets/'
const FILES = ['./', 'index.html', 'style.css', 'puzzle.js', 'numbers.js', 'app.js', 'manifest.json', A + 'cairo.woff2', A + 'andika.woff2', A + 'icon-180.png', A + 'icon-512.png',
  ...'jungle street sea space farm dino train sky garden party snow build'.split(' ').map(k => `${A}scenes/${k}.webp`),
  ...'apple star car fish duck banana flower rocket strawberry dino lion ball bee cat balloon bus puzzle moon train speaker hero-stand hero-wave hero-cheer'.split(' ').map(k => `${A}pics/${k}.webp`),
  A + 'sounds.json']
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))) })
