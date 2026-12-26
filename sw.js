// Network first, so your updates show up; falls back to the saved copy offline.
const C = 'little-playroom-7';
const ASSETS = [
 './',
 'index.html',
 'manifest.webmanifest',
 'icon.png',
 'shared/styles.css',
 'shared/characters.js',
 'shared/audio.js',
 'shared/core.js',
 'dashboard.js',
 'games/little-kitchen/game.js',
 'games/pet-care/game.js',
 'games/dress-up/game.js',
 'games/little-house/game.js',
 'games/little-house/',
 'games/little-house/index.html',
 'games/little-house/icon.png',
 'games/little-house/manifest.webmanifest',
 'games/space-explorer/game.js',
 'games/ocean-dive/game.js'
];
self.addEventListener('install', e => {
 self.skipWaiting();
 e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', e => {
 e.waitUntil(
  caches.keys()
   .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
   .then(() => self.clients.claim())
 );
});
self.addEventListener('fetch', e => {
 if(e.request.method !== 'GET') return;
 e.respondWith(
  fetch(e.request)
   .then(r => {
    if(r.ok){
     const x = r.clone();
     caches.open(C).then(c => c.put(e.request, x));
    }
    return r;
   })
   .catch(() => caches.match(e.request).then(r => r || caches.match('./')))
 );
});
