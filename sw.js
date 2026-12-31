const cache = "denge-studyo-2";
const urls = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.webmanifest",
  "180.png",
  "192.png",
  "512.png",
].map((p) => new URL(p, self.registration.scope).href);
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cache).then((c) => c.addAll(urls))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("denge-studyo-") && k !== cache)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  if (urls.includes(e.request.url))
    e.respondWith(
      caches
        .open(cache)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
});
