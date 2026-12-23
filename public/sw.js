/* TEA Time offline Service Worker (subpath-safe for GitHub Pages) */
const CACHE_NAME = "teatime-pwa-__CACHE_VERSION__";

const scopeUrl = (path) => new URL(path, self.registration.scope).toString();

const PRECACHE_PATHS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./favicon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          PRECACHE_PATHS.map((p) =>
            cache.add(new Request(scopeUrl(p), { cache: "reload" })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("teatime-pwa-") && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (e.g. Supabase API/auth calls).
  if (url.origin !== self.location.origin) return;

  // Never cache anything outside this app's registered scope.
  if (!url.href.startsWith(self.registration.scope)) return;

  const isNavigation =
    req.mode === "navigate" ||
    (req.headers.get("accept") || "").includes("text/html") ||
    url.pathname.endsWith("/index.html");

  if (isNavigation) {
    // Network-first for HTML so app updates roll out promptly; fallback to cache offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(scopeUrl("./index.html"), copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => hit || caches.match(scopeUrl("./index.html")))
        )
    );
    return;
  }

  // Never cache sw.js itself so browser always sees updates.
  if (url.pathname.endsWith("/sw.js")) return;

  // Cache-first for immutable hashed bundles & static assets.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
