/* Garde une copie de l'appli : elle s'ouvre aussitôt, avec ou sans réseau, puis la copie est rafraîchie en arrière-plan.
   C'est la page qui repère une nouvelle version et se recharge. Les échanges avec le Google Sheet ne passent jamais par ici. */
const CACHE = "mes-recettes-2"; /* même nom dans tpl.html */
const FICHIERS = ["./", "manifest.webmanifest", "outfit.woff2", "icone-192.png", "icone-512.png"];
const ACCUEIL = new URL("./", self.registration.scope).href;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("mes-recettes-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const page = r.mode === "navigate", adresse = u.origin + u.pathname;
  const accueil = adresse === ACCUEIL || adresse === ACCUEIL + "index.html";
  /* la page vérifie elle-même sa version : cette demande va droit au réseau */
  if (accueil && !page) return;
  const cle = accueil ? ACCUEIL : adresse;
  const reseau = fetch(accueil ? new Request(ACCUEIL, { cache: "no-cache" }) : r).then(async rep => {
    if (rep.ok) await (await caches.open(CACHE)).put(cle, rep.clone());
    return rep;
  });
  e.waitUntil(reseau.catch(() => {}));
  const copie = () => caches.match(cle);
  /* L'appli, sa police et ses icônes : copie d'abord. Une autre page (les étapes du Google Sheet) : réseau d'abord. */
  e.respondWith(page && !accueil ? reseau.catch(async () => (await copie()) || Response.error()) : copie().then(c => c || reseau));
});
