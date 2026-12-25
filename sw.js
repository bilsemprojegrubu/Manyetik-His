"use strict";

// Çevrimdışı çalışma yoktur: hiçbir dosya önbelleğe alınmaz. Bu dosya yalnızca uygulamanın
// yüklenebilmesi ve eski sürümlerin önbelleğinin silinmesi için vardır.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a.startsWith("manyetik-his-")).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()));
});

// Boş: istekler olduğu gibi ağa gider.
self.addEventListener("fetch", () => {});
