// نسخة من ملفات التطبيق على الموبايل عشان يفتح من غير نت
const CACHE = 'nb-v26';
const FILES = ['/', '/splash.js', '/splash-art.webp', '/offline.js', '/settings.js', '/nav.js', '/push.js', '/reset.js', '/verse.js', '/mail.js', '/export.js', '/supview.js', '/account.js', '/fol.js', '/amin.js', '/swipe.js', '/responsive.css', '/manifest.json', '/logo.png', '/pope.jpg', '/bishop.jpg', '/icon-192.png', '/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));

// ملفات التطبيق: من النت الأول (عشان التحديثات توصل)، ولو مفيش أو بطيء جداً من النسخة المحفوظة
async function fresh(req, key) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  const old = await c.match(key);
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : old), new Promise(done => setTimeout(done, 4000, old))]).catch(() => old);
}
// الخطوط: من النسخة المحفوظة الأول
async function font(req) {
  const c = await caches.open(CACHE);
  const old = await c.match(req);
  if (old) return old;
  const r = await fetch(req);
  if (r.ok || r.type == 'opaque') c.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method != 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(font(req));
  if (u.origin != location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fresh(req, req.mode == 'navigate' && u.pathname == '/' ? '/' : req));
});

const wins = () => clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {};
  const tag = d.tag || 'nb-remind';
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'النوتة الروحية', { body: d.body || '', icon: '/icon-192.png', dir: 'rtl', lang: 'ar', tag, renotify: true, data: { url: d.url || '/' } }),
    tag == 'nb-comment' ? wins().then(l => l.forEach(c => c.postMessage({ nb: 'comment' }))) : null
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(wins().then(async l => {
    if (!l.length) return clients.openWindow(url);
    await l[0].focus();
    if (url != '/') l[0].postMessage({ nb: 'open-comments' });
  }));
});
