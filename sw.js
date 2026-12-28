// Mở được khi không có mạng. Dùng bản đã lưu trước, tải bản mới ở nền cho lần mở sau.
const CACHE = 'sochi-1';
const FILES = ["./","app.js","art.js","fonts/BeVietnamPro_300Light.ttf","fonts/BeVietnamPro_400Regular.ttf","fonts/BeVietnamPro_600SemiBold.ttf","fonts/BricolageGrotesque_400Regular.ttf","fonts/BricolageGrotesque_600SemiBold.ttf","fonts/BricolageGrotesque_700Bold.ttf","fonts/Lexend_400Regular.ttf","fonts/Lexend_500Medium.ttf","fonts/Lexend_600SemiBold.ttf","icons/hu-180.png","icons/hu-192.png","icons/hu-512.png","icons/vach-180.png","icons/vach-192.png","icons/vach-512.png","icons/xu-180.png","icons/xu-192.png","icons/xu-512.png","index.html","manifest-hu.json","manifest-vach.json","manifest-xu.json","parse.js","style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sochi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
