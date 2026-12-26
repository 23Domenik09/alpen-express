/* Spielen ohne Internet. Diese Datei wird automatisch erstellt (werkzeuge/app-dateien.ps1), nicht von Hand ändern.
   Beim ersten Besuch werden alle Spieldateien auf dem Gerät gespeichert. Nach einem Update werden nur geänderte Dateien neu geholt. */
const STAND = '202612261430';
const CACHE = 'alpen-express-dateien';
const DATEIEN = {
  'assets/bilder/spiel/figuren/fremder.png': '4bf471b86c',
  'assets/bilder/spiel/figuren/fremder-kopf.png': '47e968f3bc',
  'assets/bilder/spiel/figuren/fremder-oben.png': '80eaa1323a',
  'assets/bilder/spiel/figuren/graefin.png': 'd9f0c28c46',
  'assets/bilder/spiel/figuren/graefin-diamant.png': '2c1cb2063f',
  'assets/bilder/spiel/figuren/graefin-diamant-kopf.png': '2e3cd2b85c',
  'assets/bilder/spiel/figuren/graefin-diamant-oben.png': '773ccd913a',
  'assets/bilder/spiel/figuren/graefin-kopf.png': 'e2054f7a11',
  'assets/bilder/spiel/figuren/graefin-oben.png': '3ed845bd92',
  'assets/bilder/spiel/figuren/juwelier.png': '5407af94d1',
  'assets/bilder/spiel/figuren/juwelier-kopf.png': '09a96d2b59',
  'assets/bilder/spiel/figuren/juwelier-oben.png': '71117a9218',
  'assets/bilder/spiel/figuren/kellnerin.png': '18bb46dfdd',
  'assets/bilder/spiel/figuren/kellnerin-kopf.png': 'd7eacb88f8',
  'assets/bilder/spiel/figuren/kellnerin-oben.png': '946876f57f',
  'assets/bilder/spiel/figuren/koch.png': 'f3e29c40a0',
  'assets/bilder/spiel/figuren/koch-kopf.png': '6815e36bf3',
  'assets/bilder/spiel/figuren/koch-oben.png': '27b2921883',
  'assets/bilder/spiel/figuren/melanie.png': '89091288fe',
  'assets/bilder/spiel/figuren/melanie-hand.png': '5c6a7163eb',
  'assets/bilder/spiel/figuren/melanie-hand-kopf.png': 'b8ee1984eb',
  'assets/bilder/spiel/figuren/melanie-hand-oben.png': '3fc6e134f3',
  'assets/bilder/spiel/figuren/melanie-kopf.png': '2583d853f3',
  'assets/bilder/spiel/figuren/melanie-oben.png': '31ffb5df48',
  'assets/bilder/spiel/figuren/michael.png': 'bd4e085830',
  'assets/bilder/spiel/figuren/michael-grinsen.png': '94286ff1a7',
  'assets/bilder/spiel/figuren/michael-grinsen-kopf.png': '03c1c7f1c9',
  'assets/bilder/spiel/figuren/michael-grinsen-oben.png': '32df85454c',
  'assets/bilder/spiel/figuren/michael-kopf.png': '6cb5cd398c',
  'assets/bilder/spiel/figuren/michael-oben.png': '1c83952e5f',
  'assets/bilder/spiel/figuren/schaffner.png': '6982356d6f',
  'assets/bilder/spiel/figuren/schaffner-kopf.png': '8dcc288c80',
  'assets/bilder/spiel/figuren/schaffner-oben.png': '04e3ab8fe8',
  'assets/bilder/spiel/oberflaeche/ausrufezeichen.png': 'c649e2c5f2',
  'assets/bilder/spiel/oberflaeche/holz-hintergrund.jpg': '49c61b1799',
  'assets/bilder/spiel/oberflaeche/karte-brillenblick.png': 'df86ef516e',
  'assets/bilder/spiel/oberflaeche/karte-hinweis.png': '8a8e5be6af',
  'assets/bilder/spiel/oberflaeche/knopf.png': 'f80af93152',
  'assets/bilder/spiel/oberflaeche/knopf-gold.png': 'cf60347cfc',
  'assets/bilder/spiel/oberflaeche/pause-menue.jpg': '61f49843c8',
  'assets/bilder/spiel/oberflaeche/pause-menue-maske.png': '0c9893d799',
  'assets/bilder/spiel/oberflaeche/pfeil-schild.png': 'a83f100a2d',
  'assets/bilder/spiel/oberflaeche/plakette.png': 'e97b8151c4',
  'assets/bilder/spiel/oberflaeche/raetsel-hintergrund.jpg': '630fbd2451',
  'assets/bilder/spiel/objekte/diamant.png': '2ce3130a1c',
  'assets/bilder/spiel/objekte/knopf-blau.png': 'c5a4b610c6',
  'assets/bilder/spiel/objekte/knopf-gelb.png': '9a099a3537',
  'assets/bilder/spiel/objekte/knopf-gruen.png': '96b812b52a',
  'assets/bilder/spiel/objekte/knopf-rot.png': '3e8a757189',
  'assets/bilder/spiel/objekte/leiste.png': '4fb748e653',
  'assets/bilder/spiel/objekte/lok.png': '3d2f8eb745',
  'assets/bilder/spiel/objekte/muenze.png': '7bbec60eb4',
  'assets/bilder/spiel/objekte/notizbuch.png': '0f6cc626e6',
  'assets/bilder/spiel/objekte/notizbuch-buch.png': '86d0b22d64',
  'assets/bilder/spiel/objekte/notizbuch-stift.png': 'b5563ba835',
  'assets/bilder/spiel/objekte/papier.png': '52955151c0',
  'assets/bilder/spiel/objekte/wagen.png': 'e80a0fcdc4',
  'assets/bilder/spiel/raeume/abteil1.jpg': '777b7315f7',
  'assets/bilder/spiel/raeume/abteil3.jpg': '2e354e011d',
  'assets/bilder/spiel/raeume/abteil4.jpg': '580ef21b67',
  'assets/bilder/spiel/raeume/aussichtswagen.jpg': '0d842acd9d',
  'assets/bilder/spiel/raeume/gepaeckwagen.jpg': 'acb0602f76',
  'assets/bilder/spiel/raeume/intro-bruecke.jpg': 'fe81c61da1',
  'assets/bilder/spiel/raeume/intro-tunnel.jpg': '1651c2d760',
  'assets/bilder/spiel/raeume/kueche.jpg': 'c6d6b92da0',
  'assets/bilder/spiel/raeume/lokomotive.jpg': '531b9f57c4',
  'assets/bilder/spiel/raeume/schlafwagen-gang.jpg': '264dd59061',
  'assets/bilder/spiel/raeume/speisewagen.jpg': 'aa7357d8c6',
  'assets/sounds/erzaehler/erzaehler.mp3': 'd61cb152e0',
  'css/style.css': 'e9d4751799',
  'icon-180.png': 'a4f801f673',
  'icon-192.png': '9a51d3a271',
  'icon-32.png': '65722a904f',
  'icon-512.png': 'f390ab6733',
  'index.html': '4f5a562f2e',
  'js/laden.js': '18206b02d2',
  'js/spiel.js': 'd1f7e75ee3',
  'manifest.webmanifest': '7f63a6829e'
};
const BASIS = new URL('./', self.location).href;
const schluessel = (p) => BASIS + p + '?h=' + DATEIEN[p];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const da = new Set((await c.keys()).map((r) => r.url));
    const offen = Object.keys(DATEIEN).filter((p) => !da.has(schluessel(p)));
    const holen = async () => {
      while (offen.length) {
        const p = offen.shift();
        const r = await fetch(BASIS + p, { cache: 'no-cache' });
        if (!r.ok) throw new Error('fehlt: ' + p);
        await c.put(schluessel(p), r);
      }
    };
    await Promise.all([holen(), holen(), holen(), holen()]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const gut = new Set(Object.keys(DATEIEN).map(schluessel));
    for (const r of await c.keys()) if (!gut.has(r.url)) await c.delete(r);
    await self.clients.claim();
  })());
});

const gespeichert = async (p) => (await caches.open(CACHE)).match(schluessel(p));

/* Seite, Stil und Skripte: zuerst aus dem Internet (immer neuste Fassung), sonst vom Gerät */
async function netzZuerst(req, p) {
  const netz = fetch(req);
  const zuLangsam = new Promise((res) => setTimeout(res, 4000));
  try {
    const r = await Promise.race([netz, zuLangsam]);
    if (r && r.ok) return r;
  } catch (e) { /* kein Internet */ }
  return (await gespeichert(p)) || netz;
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(BASIS)) return;
  const p = decodeURIComponent(u.href.slice(BASIS.length).split(/[?#]/)[0]) || 'index.html';
  if (!Object.prototype.hasOwnProperty.call(DATEIEN, p)) return;
  // Seite ist schon neuer als dieser Speicher: nichts mischen, direkt aus dem Internet
  const v = u.searchParams.get('v');
  if (v && v !== STAND) return;
  if (/\.(html|js|css|webmanifest)$/.test(p)) e.respondWith(netzZuerst(e.request, p));
  else e.respondWith(gespeichert(p).then((r) => r || fetch(e.request)));
});
