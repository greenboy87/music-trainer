/* Offline-Speicher des music-trainers (Service Worker, seit v250).

   Damit startet der music-trainer auch bei schlechtem Schul-WLAN, und Hörbeispiele, Bilder und die
   Notenschrift liegen nach dem ersten Besuch auf dem iPad (im Zwischenspeicher des Browsers, zusammen
   gut 6 MB – kein sichtbarer Download).

   Regeln:
   - Seiten (index.html, datenschutz.html, quellen.html) immer zuerst frisch aus dem Netz, nur ohne Netz
     (oder nach 4 Sekunden ohne Antwort) aus dem Speicher – eine neue Version kommt also sofort an.
   - Dateien mit ?v=N (Skripte, CSS) liegen je Version im Cache „mt-app-N“; ältere Versionen fliegen raus.
   - Dateien ohne ?v= (DATEIEN: Klänge, Bilder, Schrift, QR-Bibliothek) liegen dauerhaft in „mt-dateien“.
     Bei jeder neuen Version fragt der Browser nach, ob sie sich geändert haben (meist nur ein kurzes
     „unverändert“ vom Server, kaum Datenverkehr). Neue Dateien hier eintragen; was fehlt, wird beim
     ersten Abspielen mit Netz trotzdem gespeichert.
   - Anfragen an andere Adressen (der Cloudflare-Worker: Anmeldung, Sterne, Songs, geschützte Noten)
     fasst der Service Worker nicht an – die gehen immer direkt ins Netz.
   - Safari holt Audio in Stücken (Range-Anfragen). Aus dem Speicher wird das Stück passend
     ausgeschnitten (206), sonst bleiben die Hörbeispiele offline stumm.

   Eingebunden in index.html als sw.js?v=N (N = Version der Seite): eine neue Version installiert damit
   automatisch einen neuen Service Worker. */

const VERSION = new URL(self.location.href).searchParams.get('v') || '0';
const APP = 'mt-app-' + VERSION;
const DATEIEN_CACHE = 'mt-dateien';

const DATEIEN = [
  'bilder/instrumente/cello.jpg',
  'bilder/instrumente/fagott.jpg',
  'bilder/instrumente/horn.jpg',
  'bilder/instrumente/klarinette.jpg',
  'bilder/instrumente/kontrabass.jpg',
  'bilder/instrumente/oboe.jpg',
  'bilder/instrumente/posaune.jpg',
  'bilder/instrumente/querfloete.jpg',
  'bilder/instrumente/trompete.jpg',
  'bilder/instrumente/tuba.jpg',
  'bilder/instrumente/viola.jpg',
  'bilder/instrumente/violine.jpg',
  'fonts/noto-music-noten.woff2',
  'js/vendor/qrcode.min.js',
  'klaenge/cello-haenschen.m4a',
  'klaenge/cello-ode.m4a',
  'klaenge/cello-praeludium.m4a',
  'klaenge/cello-praeludium2.m4a',
  'klaenge/drums/ride1.m4a',
  'klaenge/drums/ride2.m4a',
  'klaenge/drums/ride3.m4a',
  'klaenge/fagott-beethoven.m4a',
  'klaenge/fagott-haenschen.m4a',
  'klaenge/fagott-ode.m4a',
  'klaenge/fagott-scheherazade.m4a',
  'klaenge/horn-haenschen.m4a',
  'klaenge/horn-ode.m4a',
  'klaenge/klarinette-beethoven.m4a',
  'klaenge/klarinette-haenschen.m4a',
  'klaenge/klarinette-ode.m4a',
  'klaenge/kontrabass-haenschen.m4a',
  'klaenge/kontrabass-ode.m4a',
  'klaenge/kontrabass-walzer.m4a',
  'klaenge/kontrabass-walzer2.m4a',
  'klaenge/oboe-ferling.m4a',
  'klaenge/oboe-haenschen.m4a',
  'klaenge/oboe-ode.m4a',
  'klaenge/posaune-haenschen.m4a',
  'klaenge/posaune-ode.m4a',
  'klaenge/querfloete-bourree.m4a',
  'klaenge/querfloete-haenschen.m4a',
  'klaenge/querfloete-ode.m4a',
  'klaenge/querfloete-syrinx.m4a',
  'klaenge/spielweisen/blas-blockfloete.m4a',
  'klaenge/spielweisen/blas-trompete.m4a',
  'klaenge/spielweisen/schlag-bali.m4a',
  'klaenge/spielweisen/schlag-djembe.m4a',
  'klaenge/spielweisen/schlag-pauke.m4a',
  'klaenge/spielweisen/schlag-schlagzeug.m4a',
  'klaenge/spielweisen/streich-skala.m4a',
  'klaenge/spielweisen/streich-techniken.m4a',
  'klaenge/spielweisen/zupf-alhambra.m4a',
  'klaenge/spielweisen/zupf-harfe.m4a',
  'klaenge/spielweisen/zupf-pizzicato.m4a',
  'klaenge/spielweisen/zupf-romanze.m4a',
  'klaenge/stile/elektro-house.m4a',
  'klaenge/stile/elektro-loyalty.m4a',
  'klaenge/stile/elektro-trance.m4a',
  'klaenge/stile/jazz-bohica.m4a',
  'klaenge/stile/jazz-boogaloo.m4a',
  'klaenge/stile/jazz-sheridan.m4a',
  'klaenge/stile/klassik-beethoven5.m4a',
  'klaenge/stile/klassik-fruehling.m4a',
  'klaenge/stile/klassik-nachtmusik.m4a',
  'klaenge/stile/marsch-radetzky.m4a',
  'klaenge/stile/marsch-sousa.m4a',
  'klaenge/stile/pop-everybodyup.m4a',
  'klaenge/stile/pop-followme.m4a',
  'klaenge/stile/pop-one.m4a',
  'klaenge/stile/pop-whatiwant.m4a',
  'klaenge/stile/rock-bigrock.m4a',
  'klaenge/stile/rock-london.m4a',
  'klaenge/stile/rock-rawk.m4a',
  'klaenge/stile/welt-gamelan.m4a',
  'klaenge/stile/welt-mariachi.m4a',
  'klaenge/stile/welt-oud.m4a',
  'klaenge/stile/welt-samba.m4a',
  'klaenge/stile/welt-sitar.m4a',
  'klaenge/trompete-haenschen.m4a',
  'klaenge/trompete-mahler.m4a',
  'klaenge/trompete-ode.m4a',
  'klaenge/tuba-haenschen.m4a',
  'klaenge/tuba-ode.m4a',
  'klaenge/viola-haenschen.m4a',
  'klaenge/viola-ode.m4a',
  'klaenge/violine-allemanda.m4a',
  'klaenge/violine-gavotte.m4a',
  'klaenge/violine-haenschen.m4a',
  'klaenge/violine-ode.m4a',
];

/* Alles, was index.html mit ?v= einbindet, plus die Seite selbst */
async function appDateien() {
  const html = await (await fetch('./', { cache: 'no-cache' })).text();
  const pfade = [...html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g)].map(m => m[1]);
  return ['./', 'datenschutz.html', 'quellen.html', ...new Set(pfade)];
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const app = await caches.open(APP);
    await app.addAll(await appDateien());
    // Klänge & Co.: einzeln, ein Fehler (Netz weg) bricht nicht alles ab
    const dateien = await caches.open(DATEIEN_CACHE);
    await Promise.allSettled(DATEIEN.map(async d => {
      const r = await fetch(d, { cache: 'no-cache' });
      if (r.ok) await dateien.put(d, r);
    }));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const name of await caches.keys())
      if (name.startsWith('mt-app-') && name !== APP) await caches.delete(name);
    await self.clients.claim();
  })());
});

/* Seite: erst Netz (höchstens 4 s), dann Speicher */
async function seite(req) {
  const app = await caches.open(APP);
  try {
    const antwort = await Promise.race([
      fetch(req),
      new Promise((_, nein) => setTimeout(() => nein(new Error('zu langsam')), 4000)),
    ]);
    if (antwort.ok) app.put(req.url.split('#')[0], antwort.clone());
    return antwort;
  } catch {
    return (await app.match(req, { ignoreSearch: true }))
      || (await caches.match(req, { ignoreSearch: true }))
      || (await app.match('./'))
      || Response.error();
  }
}

/* Range-Anfrage (Audio in Safari) aus einer vollständigen Antwort bedienen */
async function bereich(req, antwort) {
  const range = req.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || !antwort || antwort.status !== 200) return antwort;
  const daten = await antwort.arrayBuffer();
  const n = daten.byteLength;
  let von, bis;
  if (m[1] === '') { von = Math.max(0, n - Number(m[2])); bis = n - 1; }
  else { von = Number(m[1]); bis = m[2] === '' ? n - 1 : Math.min(Number(m[2]), n - 1); }
  if (von >= n || von > bis) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(daten.slice(von, bis + 1), {
    status: 206,
    headers: {
      'Content-Type': antwort.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${von}-${bis}/${n}`,
      'Content-Length': String(bis - von + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

/* Datei: erst Speicher, sonst Netz (vollständig holen und merken) */
async function datei(req) {
  const url = req.url.split('#')[0];
  const treffer = await caches.match(url);
  if (treffer) return bereich(req, treffer);
  const antwort = await fetch(url);       // ohne Range: die ganze Datei, damit sie gespeichert werden kann
  if (antwort.ok && antwort.type === 'basic') {
    const cache = await caches.open(/\?v=\d+/.test(url) ? APP : DATEIEN_CACHE);
    await cache.put(url, antwort.clone());
  }
  return bereich(req, antwort);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;     // Worker (Anmeldung, Sterne …) nie anfassen
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate') e.respondWith(seite(req));
  else e.respondWith(datei(req).catch(() => fetch(req)));
});
