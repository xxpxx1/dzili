const CACHE_NAME = "dzili-v64";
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
  "./pengaturan-dzili.js?v=57",
  "./pengaturan-dzili.css",
  "./jadwal-dashboard.js",
  "./jadwal-dzili.css",
  "./tugas-produktivitas.js?v=57",
  "./tugas-dzili.css",
  "./binder-library.js?v=57",
  "./binder-dzili.css",
  "./fokus-produktivitas.js?v=58",
  "./fokus-dzili.css",
  "./akademik-semester.js?v=64",
  "./akademik-dzili.css"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: "reload" })).then((res) => {
            if (res && res.ok) return cache.put(new Request(url), res);
          })
        )
      )
    )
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

  if (event.request.mode === "navigate") {
    event.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const done = (res) => {
          if (!settled) {
            settled = true;
            resolve(res);
          }
        };
        const timer = setTimeout(() => {
          caches.match(event.request)
            .then((c) => c || caches.match("./index.html"))
            .then((cached) => { if (cached) done(cached); });
        }, 1800);

        fetch(event.request, { cache: "no-cache" })
          .then((res) => {
            clearTimeout(timer);
            if (res && res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
            }
            done(res);
          })
          .catch(() => {
            clearTimeout(timer);
            caches.match(event.request)
              .then((c) => c || caches.match("./index.html"))
              .then((cached) => done(cached || Response.error()));
          });
      })
    );
    return;
  }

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
