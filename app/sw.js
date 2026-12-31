// Mở được khi không có mạng. Có mạng thì lấy bản mới, quá 3 giây hoặc mất mạng thì dùng bản đã lưu.
const CACHE = 'cashcrush-3';
const FILES = ["./","index.html","app.js","art.js","bank.js","i18n.js","parse.js","store.js","style.css","manifest.json","fonts/BeVietnamPro_300Light.ttf","fonts/BeVietnamPro_400Regular.ttf","fonts/BeVietnamPro_600SemiBold.ttf","fonts/BricolageGrotesque_400Regular.ttf","fonts/BricolageGrotesque_600SemiBold.ttf","fonts/BricolageGrotesque_700Bold.ttf","fonts/Lexend_400Regular.ttf","fonts/Lexend_500Medium.ttf","fonts/Lexend_600SemiBold.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^(sochi|cashcrush)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit && /\.(ttf|png)$/.test(new URL(e.request.url).pathname)) return hit;
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(ok, 3000, hit))]);
  }));
});
