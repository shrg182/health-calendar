importScripts('./release.js?v=0.1.0-dev.56');
const CACHE = `daymark-shell-${self.DAYMARK_RELEASE.version}`;
// Match the versioned URLs in index.html so online and offline loads use the same assets.
const ASSETS = ['./backup-archives.js?v=0.1.0-dev.56', './four-pillars.js?v=0.1.0-dev.56', './pillar-checker.js?v=0.1.0-dev.56', './demo-workspaces.js?v=0.1.0-dev.56', './migration.js?v=0.1.0-dev.56', './', './index.html', './styles.css?v=0.1.0-dev.56', './app.js?v=0.1.0-dev.56', './shensha.js?v=0.1.0-dev.56', './translations.js?v=0.1.0-dev.56', './i18n.js?v=0.1.0-dev.56', './notes.js?v=0.1.0-dev.56', './sync.js?v=0.1.0-dev.56', './sync-config.js?v=0.1.0-dev.56', './install.js?v=0.1.0-dev.56', './release.js?v=0.1.0-dev.56', './updates.js?v=0.1.0-dev.56', './manifest.webmanifest', './icons/calendar-192.png', './icons/calendar-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'DAYMARK_ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('daymark-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope=new URL(self.registration.scope);
  if(event.request.mode==='navigate'&&url.origin===scope.origin&&(url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html')){
    event.respondWith(fetch(event.request).catch(async()=>await caches.match('./index.html')||Response.error()));return;
  }
  const allowed = ASSETS.map(asset => new URL(asset, self.registration.scope).href);
  if (!allowed.includes(url.href.split('#')[0])) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy))); }
    return response;
  }).catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' ? await caches.match('./index.html') : Response.error())));
});
