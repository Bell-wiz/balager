// Balager app: works offline with the last rates seen; always tries the network first.
const CACHE = "balager-v8";
const SHELL = ["/", "/index.html", "/rates", "/guides", "/developers", "/services", "/community", "/news", "/news.json", "/v9/base.css", "/v9/v9.css", "/v9/site.js", "/v9/app.js", "/v9/v9.js", "/manifest.json", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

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
  const ours = u.origin === location.origin, rates = u.hostname === "forex.mabellesystems.com" || (u.hostname.endsWith(".workers.dev") && /^\/(apps|rates)$/.test(u.pathname));
  if (!ours && !rates && !u.hostname.endsWith("fonts.googleapis.com") && !u.hostname.endsWith("fonts.gstatic.com")) return;
  // network first, fall back to the last copy (so the app opens offline with the last rates)
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: ours }).then(m => m || (r.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
