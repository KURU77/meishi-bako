/* 名刺箱 — オフライン用サービスワーカー
   HTML はネットワーク優先（更新をすぐ反映）、それ以外はキャッシュ優先。
   名刺のデータはここを通らない（IndexedDB に暗号化して保存）。 */
const PREFIX = 'meishi-bako-';
const CACHE = PREFIX + 'v1';
const ASSETS = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

// 同じドメインの別アプリのキャッシュは消さない
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      try {
        const res = await fetch(req);
        if (res.ok) e.waitUntil(c.put('./', res.clone()));
        return res;
      } catch (err) { return (await c.match('./')) || Response.error(); }
    }
    return (await c.match(req)) || fetch(req);
  })());
});
