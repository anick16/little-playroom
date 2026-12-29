// Network first with 1.5s timeout so updates show up without stalling offline/weak Wi-Fi.
importScripts('games/list.js'); // the same game list play/index.html uses
const C = 'little-playroom-34';
const AUDIO_CACHE = 'little-playroom-audio-v2';
const NETWORK_TIMEOUT_MS = 1500;
// Voice clips whose words changed. Saved copies are kept forever otherwise, so fetch these again.
const CHANGED_CLIPS = ['audio/en/sf__mercury_0.mp3', 'audio/en/sf__moon_0.mp3'];
const ASSETS = [
 './',
 'index.html',
 'play/',
 'play/index.html',
 'manifest.webmanifest',
 'icon.png',
 'shared/styles.css',
 'shared/characters.js',
 'shared/progress.js',
 'audio/en/pack.js',
 'shared/audio.js',
 'shared/rewards.js',
 'shared/quest.js',
 'shared/core.js',
 'dashboard.js',
 'games/list.js'
];
function fetchWithTimeout(request, ms){
 if(typeof AbortController === 'undefined') return fetch(request);
 const ctrl = new AbortController();
 const timer = setTimeout(() => ctrl.abort(), ms);
 const opts = { signal: ctrl.signal };
 if(request.mode !== 'navigate') opts.cache = 'no-cache'; // ask the server if it changed, never reuse an old copy blindly
 return fetch(request, opts).finally(() => clearTimeout(timer));
}
function refreshChangedClips(){
 return caches.open(AUDIO_CACHE).then(cache => Promise.all(CHANGED_CLIPS.map(f =>
  cache.match(f).then(old => old && fetch(f, { cache: 'reload' }).then(res => {
   if(res.status === 200) return cache.put(f, res);
  }))
 ))).catch(() => {}); // offline: keep the old clip rather than none
}
self.addEventListener('install', e => {
 self.skipWaiting();
 // All or nothing: if a download fails, the old saved copy stays until next time
 e.waitUntil(caches.open(C).then(c => c.addAll(
  // 'reload' skips the browser's own cache, so old and new files never get mixed
  ASSETS.concat(self.Playroom.gameFiles()).map(f => new Request(f, { cache: 'reload' }))
 )).then(refreshChangedClips));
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
      const playUrl = new URL('play/', self.registration.scope);
      if(url.origin === playUrl.origin && url.pathname === playUrl.pathname){
       return caches.match('play/index.html');
      }
      return Response.redirect(playUrl.href); // unknown page while offline: go to the games
     }
     return caches.match(e.request);
    })
   )
 );
});
