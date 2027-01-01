// Balager app: works offline with the last rates seen. Pages, rates and news always try the network first;
// look, code, pictures and fonts open from the saved copy at once and are checked again in the background.
const CACHE = "balager-v11";
const SHELL = ["/", "/index.html", "/rates", "/guides", "/developers", "/services", "/community", "/news", "/news.json", "/v9/base.css", "/v9/v9.css", "/v9/site.js", "/v9/app.js", "/v9/v9.js", "/v9/fonts/hanken-latin.woff2", "/v9/fonts/noto-ethiopic-site.woff2", "/v9/fonts/noto-ethiopic-latin.woff2", "/manifest.json", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  // visit counter: never cache
  if (u.pathname.startsWith("/hit") || u.pathname.startsWith("/stats")) return;
  const ours = u.origin === location.origin, rates = u.hostname.endsWith(".workers.dev") && u.pathname === "/rates";
  if (!ours && !rates && !u.hostname.endsWith("fonts.googleapis.com") && !u.hostname.endsWith("fonts.gstatic.com")) return;
  if (r.headers.has("range")) return; // the video plays straight from the network
  // saved copy first: css and js carry a ?v= stamp that changes with their content, so a new version is a new address
  const stamped = ours && u.searchParams.has("v");
  if (stamped || u.hostname.endsWith("fonts.gstatic.com") || (ours && /\.(webp|png|jpe?g|svg|woff2)$/.test(u.pathname))) {
    const fresh = fetch(r).then(async res => {
      if (res.ok) {
        const copy = res.clone(), c = await caches.open(CACHE);
        if (stamped) for (const k of await c.keys(r, { ignoreSearch: true })) if (k.url !== r.url) await c.delete(k); // drop the older version
        await c.put(r, copy);
      }
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match(r).then(m => m || fresh.catch(() => caches.match(r, { ignoreSearch: true }).then(o => o || Response.error()))));
    return;
  }
  // network first, fall back to the last copy (so the app opens offline with the last rates)
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: ours }).then(m => m || (r.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
