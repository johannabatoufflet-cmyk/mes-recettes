/* Garde une copie de l'appli pour l'ouvrir sans réseau. Les échanges avec le Google Sheet ne passent jamais par ici. */
const CACHE = "mes-recettes-1";
const FICHIERS = ["./", "manifest.webmanifest", "icone-192.png", "icone-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("mes-recettes-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  const page = r.mode === "navigate", police = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (r.method !== "GET" || (u.origin !== location.origin && !police)) return;
  const cle = page ? new URL("./", self.registration.scope).href : r.url;
  const reseau = fetch(r).then(async rep => {
    if (rep.ok || rep.type === "opaque") await (await caches.open(CACHE)).put(cle, rep.clone());
    return rep;
  });
  e.waitUntil(reseau.catch(() => {}));
  const copie = () => caches.match(cle);
  /* La page : version en ligne d'abord, copie si le réseau échoue ou dépasse 4 secondes. Le reste : copie d'abord. */
  e.respondWith(page
    ? Promise.race([reseau, new Promise((_, non) => setTimeout(non, 4000))]).catch(async () => (await copie()) || reseau)
    : copie().then(c => c || reseau));
});
