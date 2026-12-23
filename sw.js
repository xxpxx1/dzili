const CACHE_NAME = "dzili-v62";
const ASSETS = [
  "./",
  "./index.html",
  "./dzili-boot.js",
  "./dzili-app.js",
  "./dzili-owner.js?v=57",
  "./santai-dzili.js?v=59",
  "./dzili-maskot.js?v=57",
  "./dzili-unified.css",
  "./kalkulator-ilmiah.js",
  "./kalkulator-dzili.css",
  "./pengaturan-dzili.js",
  "./pengaturan-dzili.css",
  "./jadwal-dashboard.js",
  "./jadwal-dzili.css",
  "./tugas-produktivitas.js",
  "./tugas-dzili.css",
  "./binder-library.js?v=57",
  "./binder-dzili.css",
  "./fokus-produktivitas.js",
  "./fokus-dzili.css",
  "./akademik-semester.js",
  "./akademik-dzili.css"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
