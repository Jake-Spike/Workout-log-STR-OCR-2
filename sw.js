/* Workout Log service worker — offline app shell.
   Strategy: stale-while-revalidate. Serve from cache instantly, refresh in the
   background. Works offline after the first online visit. */
var CACHE = "workout-log-v6";
var CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon2.svg"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  e.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req).then(function (res) {
        try {
          if (res && res.status === 200 && (res.type === "basic" || res.type === "cors")) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
        } catch (err) {}
        return res;
      }).catch(function () {
        // offline: fall back to cache, or to the app shell for navigations
        return cached || caches.match("./index.html");
      });
      return cached || net;
    })
  );
});
