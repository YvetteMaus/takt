// Sorgt dafür, dass Takt auch ohne Internet startet.
// Erst wird die neueste Fassung geholt. Dauert das länger als 3 Sekunden oder meldet der Server einen Fehler, startet die gespeicherte.
const C = "takt-1";
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(["./", "icon.png"])).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("takt-") && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("./") : undefined));
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const k = r.clone(); await caches.open(C).then(c => c.put(e.request, k)).catch(() => {}); return r; }
    return (await saved()) || r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise((done, fail) => {
    const t = setTimeout(() => saved().then(r => r && done(r)), 3000);
    net.then(r => { clearTimeout(t); done(r); }, x => { clearTimeout(t); saved().then(r => r ? done(r) : fail(x), fail); });
  }));
});
