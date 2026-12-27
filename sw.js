// Turath without internet: the pages always, and the photos of the visits the visitor chose to keep.
const PAGES = 'turath-pages', PHOTOS = 'turath-photos';
const FILES = ['./', 'style.css', 'icon.svg', 'manifest.webmanifest', ...['app', 'core', 'data', 'find', 'guide', 'home', 'labels', 'map', 'mosaic', 'qr', 'quiz', 'time', 'viewer', 'voice', 'wall', 'work'].map(f => `js/${f}.js`), ...['ar', 'en', 'fr'].map(l => `text/${l}.js`)];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(PAGES).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

self.addEventListener('fetch', e => {
  const { request: q } = e, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (u.origin === location.origin) e.respondWith(newest(q, u.origin + u.pathname));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(once(q));      // the guide's Google scripts are left to the browser
  else if (u.hostname === 'upload.wikimedia.org') e.respondWith(fetch(q).then(r => r.ok || r.type === 'opaque' ? r : Promise.reject()).catch(() => kept(u)));
});

/** Online, the current version. Offline, the last one seen. */
async function newest(q, name) {
  const c = await caches.open(PAGES);
  try { const r = await fetch(q); if (r.ok) c.put(name, r.clone()); return r; }
  catch { return await c.match(name) || Response.error(); }
}
/** Fonts never change: fetched once. */
async function once(q) {
  const c = await caches.open(PAGES), had = await c.match(q);
  if (had) return had;
  const r = await fetch(q); if (r.ok) c.put(q, r.clone());
  return r;
}
/** Any size of a photo is answered with the one that was saved. */
async function kept(u) {
  const name = u.pathname.match(/commons\/(?:thumb\/)?(\w\/\w\w\/[^/]+)/)?.[1];
  return await (await caches.open(PHOTOS)).match(new Request('photos/' + name)) || Response.error();
}
