const CACHE_NAME = "dzili-v59";
const ASSETS = [
  "./",
  "./index.html",
  "./dzili-boot.js",
  "./dzili-app.js",
  "./dzili-owner.js?v=57",
  "./santai-dzili.js?v=58",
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
  "./akademik-dzili.css",
  "./hero-dzili.png",
  "./src/math-bridge.js",
  "./src/storage/sanitizer.js",
  "./src/export/block-rasterizer.js",
  "./src/math-graph/index.js",
  "./src/math-graph/parser.js",
  "./src/math-graph/analyzer.js",
  "./src/math-graph/canvas-renderer.js",
  "./src/math-graph/graph-block-ui.js",
  "./src/math-3d/index.js",
  "./src/math-3d/shapes.js",
  "./src/math-3d/canvas-3d-renderer.js",
  "./src/math-3d/shape-3d-block-ui.js",
  "./src/math-stats/index.js",
  "./src/math-stats/stats-math.js",
  "./src/math-stats/canvas-stats-renderer.js",
  "./src/math-stats/stats-block-ui.js",
  "./src/math-sketch/index.js",
  "./src/math-sketch/stroke-simplifier.js",
  "./src/math-sketch/canvas-sketch-renderer.js",
  "./src/math-sketch/sketch-block-ui.js"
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
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
