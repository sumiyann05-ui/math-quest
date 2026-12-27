const CACHE = 'mathquest-20261227-v12';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './imgdata-20261225-1.js', './imgdata-20261225-2.js', './teacher-app.html'];
function isAuthUrl(url) { return url.pathname.startsWith('/.auth/'); }
function shouldCache(req, res) {
  if (!res || !res.ok) return false;
  try {
    const finalUrl = new URL(res.url);
    if (isAuthUrl(finalUrl)) return false;
    if (res.redirected && isAuthUrl(finalUrl)) return false;
  } catch (e) {}
  return true;
}
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isAuthUrl(url)) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (isPage) {
    // ページ本体はオンライン時は最新版を優先（更新がすぐ反映されるように）
    event.respondWith(fetch(req).then((res) => {
      if (shouldCache(req, res)) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(req).then((cached) => {
    const network = fetch(req).then((res) => {
      if (shouldCache(req, res)) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
