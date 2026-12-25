"use strict";

// Çevrimdışı çalışma kaldırıldı. Daha önce kurulan service worker'ların eski dosyaları
// göstermeye devam etmemesi için bu dosya önbelleği silip kendini kaldırır. Silme.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a.startsWith("manyetik-his-")).map((a) => caches.delete(a))))
      .then(() => self.registration.unregister()));
});
