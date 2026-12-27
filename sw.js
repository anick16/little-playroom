// Network first with 1.5s timeout so updates show up without stalling offline/weak Wi-Fi.
const C = 'little-playroom-24';
const AUDIO_CACHE = 'little-playroom-audio-v2';
const NETWORK_TIMEOUT_MS = 1500;
const ASSETS = [
 './',
 'index.html',
 'manifest.webmanifest',
 'icon.png',
 'shared/styles.css',
 'shared/characters.js',
 'shared/progress.js',
 'audio/en/pack.js',
 'shared/audio.js',
 'shared/rewards.js',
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
 'games/space-explorer/data.js',
 'games/space-explorer/art.js',
 'games/space-explorer/game.js',
 'games/ocean-dive/data.js',
 'games/ocean-dive/art.js',
 'games/ocean-dive/game.js',
 'games/bunny-hop/data.js',
 'games/bunny-hop/art.js',
 'games/bunny-hop/game.js',
 'games/number-train/game.js',
 'games/lily-pad-hop/game.js',
 'games/playroom-clock/game.js'
];
function fetchWithTimeout(request, ms){
 if(typeof AbortController === 'undefined') return fetch(request);
 const ctrl = new AbortController();
 const timer = setTimeout(() => ctrl.abort(), ms);
 return fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}
self.addEventListener('install', e => {
 self.skipWaiting();
 e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', e => {
 e.waitUntil(
  caches.keys()
   .then(keys => Promise.all(keys.filter(k => k !== C && k !== AUDIO_CACHE).map(k => caches.delete(k))))
   .then(() => self.clients.claim())
 );
});
self.addEventListener('fetch', e => {
 if(e.request.method !== 'GET') return;
 const url = new URL(e.request.url);
 // Lazy-cache bundled MP3 voice clips on first play (0 KB added to initial install)
 if(url.origin === self.location.origin && /\/audio\/en\/[^/]+\.mp3$/.test(url.pathname)){
  e.respondWith(
   caches.open(AUDIO_CACHE).then(cache =>
    cache.match(e.request).then(cached => {
     if(cached) return cached;
     return fetchWithTimeout(e.request, NETWORK_TIMEOUT_MS).then(res => {
      if(res && res.status === 200) cache.put(e.request, res.clone()).catch(() => {});
      return res;
     });
    })
   )
  );
  return;
 }
 e.respondWith(
  fetchWithTimeout(e.request, NETWORK_TIMEOUT_MS)
   .then(r => {
    if(!r || r.status >= 500) throw new Error('Bad network response');
    if(r.ok && url.origin === self.location.origin){
     const x = r.clone();
     caches.open(C).then(c => c.put(e.request, x)).catch(() => {});
    }
    return r;
   })
   .catch(() =>
    caches.match(e.request, { ignoreSearch: true }).then(r => {
     if(r) return r;
     if(e.request.mode === 'navigate'){
      return caches.match('index.html').then(idx => idx || caches.match('./'));
     }
     return caches.match(e.request);
    })
   )
 );
});
