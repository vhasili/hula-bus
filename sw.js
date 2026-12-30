/* HULA Bus · Para abrir la app al instante. Primero la red; si no hay, lo último guardado. Al cambiar archivos, sube el número. */
const V = "hula-bus-4", A = ["./", "index.html", "css/estilo.css", "js/config.js", "js/ejemplo.js", "js/nucleo.js", "js/motor.js", "js/datos.js", "js/imagen.js", "js/app.js", "fuentes/overpass.woff2", "img/camino.jpg", "img/entrada.jpg", "img/icono-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(A))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("hula-bus") && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", e => { const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html")))); });
