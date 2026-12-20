// Cloudflare Worker: Anmeldung und Fortschritt für music-trainer.
//
// Datenschutz: Hier liegen keine Namen von Kindern. Jedes Kind ist nur ein
// Pseudonym wie PandaGeige42, das das School-Tool der Lehrkraft vergibt; nur
// dort steht, wer dahintersteckt. Kinder melden sich mit Pseudonym und dem
// Passwort ihrer Klasse an. Gespeichert werden Pseudonym, Klasse, beste
// Ergebnisse (Sterne, Punkte, richtige Antworten), ein Verlauf der Runden mit
// ihrer Dauer und die Tage, an denen das Kind angemeldet geübt hat (beides
// nach VERLAUF_TAGE gelöscht). Je
// Klasse dazu die Auswahl der Lehrkraft, welche Spiele und Stufen für die Note
// zählen – daraus zeigt der music-trainer jedem Kind seine eigene Note.
// Dazu Prüfungen, die die Lehrkraft anlegt, und je Kind die Abgabe (Start, Ende, je Aufgabe richtig/falsch,
// Punkte), gelöscht nach VERLAUF_TAGE oder mit Kind bzw. Klasse.
// Dazu Songs aus dem Songbaukasten (nur Noten und Einstellungen, unter einer
// fünfstelligen Nummer, die das Kind sich aufschreibt), gelöscht ein Jahr nach
// dem letzten Öffnen oder mit dem Kind.
// IP-Adressen werden nur als gekürzter Prüfwert für die Sperre nach
// Fehlversuchen gespeichert und nach 10 Minuten gelöscht.
//
// Braucht im Cloudflare-Dashboard:
//   D1-Bindung   DB                  (Tabellen aus schema.sql)
//   Geheimnis    LEHRER_PASSWORT     (Anmeldung der Lehrkraft im School-Tool)
//   Geheimnis    TOKEN_SCHLUESSEL    (lange Zufallszeichenkette, signiert die Anmeldungen)
//   Variable     STUECKE             (Noten urheberrechtlich geschützter Stücke als JSON,
//                                    z. B. das Intro für die Klavier-Prüfung Klasse 8; nur
//                                    angemeldete Kinder bekommen sie, deshalb nicht im Code.
//                                    Tom hat den Text lokal in cloudflare/stuecke.local.json)
//
// Anmeldungen sind signierte Marken (HMAC), keine Sitzungen in der Datenbank.
// Gesperrt wird je Pseudonym, nicht je Schule: Alle iPads einer Schule teilen
// sich nach außen eine Adresse, ein paar Tippfehler dürfen also nicht die
// ganze Klasse aussperren.

const ERLAUBTE_HERKUNFT = [
  'https://greenboy87.github.io',
  'http://localhost:8778',      // music-trainer lokal
  'http://127.0.0.1:8778',
  'http://localhost:8771',      // School-Tool lokal
  'http://127.0.0.1:8771',
  'http://localhost:8773',      // School-Tool, zweites Testfenster
  'http://localhost:8765',      // Minispiele lokal (mit Attrappe)
];

const TAG = 86400;
const GUELTIG_SCHUELER = 180 * TAG;
const GUELTIG_LEHRER = 12 * 3600;
const VERLAUF_TAGE = 365;
const SPERRE = 10 * 60;
const MAX_JE_KIND = 10;         // falsche Passwörter je Pseudonym, dann 10 Minuten Pause
const MAX_UNBEKANNT = 60;       // unbekannte Pseudonyme je Schul-Adresse
const MAX_LEHRER = 10;
const SONG_ZEICHEN = 12000;     // ein Song als JSON, höchstens so lang (16 Takte voll: gut 8000)
const SONGS_JE_KIND = 100;      // mehr hat niemand – darüber fällt der älteste weg

const jetzt = () => Math.floor(Date.now() / 1000);
// Kalendertag, grob deutsche Zeit – das School-Tool rechnet die Tage im Verlauf genauso
const tagVon = t => Math.floor((t + 3600) / TAG);

class Fehler extends Error {
  constructor(status, text) { super(text); this.status = status; }
}

/* ---------- Hilfen ---------- */

function kopf(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  };
}

const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const vonB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const text = s => new TextEncoder().encode(s);

async function hmac(schluessel, daten) {
  const k = await crypto.subtle.importKey('raw', text(schluessel), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, text(daten)));
}

async function sha256(s) {
  return b64url(await crypto.subtle.digest('SHA-256', text(s)));
}

/* Vergleich in fester Zeit, damit die Antwortdauer nichts verrät */
function gleich(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function markeErstellen(env, inhalt, gueltig) {
  const teil = b64url(text(JSON.stringify({ ...inhalt, exp: jetzt() + gueltig })));
  return `${teil}.${await hmac(env.TOKEN_SCHLUESSEL, teil)}`;
}

async function markePruefen(env, request, rolle) {
  const m = (request.headers.get('Authorization') || '').match(/^Bearer ([\w-]+)\.([\w-]+)$/);
  if (!m) throw new Fehler(401, 'Nicht angemeldet');
  if (!gleich(await hmac(env.TOKEN_SCHLUESSEL, m[1]), m[2])) throw new Fehler(401, 'Anmeldung ungültig');
  const inhalt = JSON.parse(new TextDecoder().decode(vonB64url(m[1])));
  if (inhalt.exp < jetzt()) throw new Fehler(401, 'Anmeldung abgelaufen');
  if (inhalt.rolle !== rolle) throw new Fehler(403, 'Keine Berechtigung');
  return inhalt;
}

/* Benutzernamen so vergleichen, wie Kinder sie tippen: Groß/klein egal,
   Leerzeichen und Bindestriche zählen nicht, ü = ue = u (ebenso ä, ö, ß).
   Muss zu Benutzername.normal() in js/konto.js passen. */
function normName(s) {
  return String(s || '').toLowerCase()
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
}

/* IP-Adressen nur als Prüfwert speichern, nie im Klartext */
async function herkunft(env, ip) {
  return (await sha256(env.TOKEN_SCHLUESSEL + ip)).slice(0, 16);
}

function pruefeText(wert, max, was) {
  const t = String(wert || '').trim().replace(/\s+/g, ' ');
  if (!t || t.length > max) throw new Fehler(400, `${was}: 1 bis ${max} Zeichen`);
  if (/[<>"\\]/.test(t)) throw new Fehler(400, `${was} enthält ungültige Zeichen`);
  return t;
}

function pruefePasswort(p) {
  const t = String(p || '').trim();
  if (t.length < 4 || t.length > 30) throw new Fehler(400, 'Das Klassenpasswort braucht 4 bis 30 Zeichen');
  return t;
}

/* Fehlversuche zählen; nach max Versuchen ist der Schlüssel SPERRE Sekunden gesperrt */
async function gesperrt(env, schluessel, max) {
  const s = await env.DB.prepare('SELECT versuche, bis FROM sperren WHERE schluessel = ?').bind(schluessel).first();
  return !!s && s.bis > jetzt() && s.versuche >= max;
}

async function fehlversuch(env, schluessel) {
  const t = jetzt();
  // Abgelaufene Sperren gleich mit aufräumen
  await env.DB.prepare('DELETE FROM sperren WHERE bis < ?').bind(t).run();
  await env.DB.prepare(
    `INSERT INTO sperren (schluessel, versuche, bis) VALUES (?1, 1, ?2)
     ON CONFLICT (schluessel) DO UPDATE SET
       versuche = CASE WHEN bis < ?3 THEN 1 ELSE versuche + 1 END,
       bis = ?2`
  ).bind(schluessel, t + SPERRE, t).run();
}

/* Spalten, die nach dem ersten Einrichten dazukamen (alle 01.11.2026). Ältere
   Datenbanken bekommen sie beim ersten Bedarf; danach merkt sich der Worker,
   dass sie da sind. In der D1-Konsole ist dafür nichts zu tun. */
const NEUE_SPALTEN = [
  ['klassen', 'benotung', 'TEXT'],         // Auswahl für die Note: { liste: ['stamm-lesen|0', …], fehltAls6 }
  ['klassen', 'aufgaben', 'TEXT'],         // Aufgaben mit Frist (12.2026): [{ id, spiel, stufe, ziel, bis, seit }]
  ['fortschritt', 'richtig', 'INTEGER'],   // richtige Antworten der Runde mit dem besten Anteil …
  ['fortschritt', 'von', 'INTEGER'],       // … von so vielen (Blitzlesen: Ziel für die Note 1)
  ['verlauf', 'richtig', 'INTEGER'],
  ['verlauf', 'von', 'INTEGER'],
  ['verlauf', 'dauer', 'INTEGER'],         // Sekunden, die die Runde gedauert hat
  ['pruefungen', 'grenzen', 'TEXT'],       // Notenschlüssel von Hand (12.2026): [ab Punkte für 1, 2, 3, 4, 5]
];
let spaltenDa = false;

async function spaltenSichern(env) {
  if (spaltenDa) return;
  // Tage, an denen ein Kind angemeldet war (Seite geöffnet, angemeldet oder gespielt)
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS besuche (
    schueler_id INTEGER NOT NULL, tag INTEGER NOT NULL, PRIMARY KEY (schueler_id, tag))`).run();
  // Songs aus dem Songbaukasten (seit 15.11.2026)
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS songs (
    nummer INTEGER PRIMARY KEY, schueler_id INTEGER NOT NULL, daten TEXT NOT NULL,
    erstellt INTEGER NOT NULL, geoeffnet INTEGER NOT NULL)`).run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS songs_kind ON songs (schueler_id, geoeffnet)').run();
  // Prüfungen (seit 20.12.2026): je Klasse, und die Abgaben der Kinder
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS pruefungen (
    id INTEGER PRIMARY KEY AUTOINCREMENT, klasse_id INTEGER NOT NULL, titel TEXT NOT NULL, aufgaben TEXT NOT NULL,
    je INTEGER NOT NULL, offen_bis INTEGER NOT NULL DEFAULT 0, frei INTEGER NOT NULL DEFAULT 0, erstellt INTEGER NOT NULL)`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS pruefung_abgaben (
    pruefung_id INTEGER NOT NULL, schueler_id INTEGER NOT NULL, start INTEGER NOT NULL, ende INTEGER,
    punkte INTEGER, von INTEGER, antworten TEXT, PRIMARY KEY (pruefung_id, schueler_id))`).run();
  for (const [tabelle, spalte, typ] of NEUE_SPALTEN) {
    try {
      await env.DB.prepare(`SELECT ${spalte} FROM ${tabelle} LIMIT 0`).all();
    } catch {
      try { await env.DB.prepare(`ALTER TABLE ${tabelle} ADD COLUMN ${spalte} ${typ}`).run(); }
      catch (e) { if (!/duplicate column/i.test(String(e))) throw e; }   // gleichzeitig schon angelegt
    }
  }
  spaltenDa = true;
}

function pruefeBenotung(b) {
  if (!b || !Array.isArray(b.liste)) throw new Fehler(400, 'Benotung: Liste fehlt');
  const liste = [...new Set(b.liste.map(String))].filter(w => /^[a-z-]{1,30}\|\d{1,2}$/.test(w)).slice(0, 200);
  return { liste, fehltAls6: b.fehltAls6 === true };
}

function leseBenotung(json) {
  try {
    const b = JSON.parse(json);
    return b && Array.isArray(b.liste) ? b : null;
  } catch { return null; }
}

/* Aufgaben mit Frist (Tom, 12.2026): Die Lehrkraft gibt einer Klasse Aufgaben wie „Stammtöne Noten lesen,
   Anfänger 1, mindestens 4 Sterne, bis 16.01.“. Erledigt ist sie mit einer Runde dieses Spiels und dieser Stufe
   mit mindestens „ziel“ Sternen, gespielt seit „seit“ (Sekunden, als die Aufgabe gestellt wurde); ziel 0 = einmal
   gespielt. „bis“ ist ein Tag (JJJJ-MM-TT) und nur zur Anzeige – auch Verspätetes zählt als erledigt. */
const MAX_AUFGABEN = 12;
/* Seit 20.12.2026 kann eine Aufgabe statt eines Spiels eine ganze Auswahl sein: „liste“ mit „spiel|stufe“
   (aus der Tabelle im School-Tool) und ein Titel. Erledigt ist sie, wenn jede Stufe der Liste geschafft ist. */
const AUFGABE_MAX_LISTE = 150;
function pruefeAufgaben(liste) {
  if (!Array.isArray(liste)) throw new Fehler(400, 'Aufgaben: Liste fehlt');
  return liste.slice(0, MAX_AUFGABEN).map(a => {
    const gemeinsam = { id: String(a?.id ?? ''), ziel: a?.ziel, bis: String(a?.bis ?? ''), seit: a?.seit };
    if (Array.isArray(a?.liste)) {
      const l = [...new Set(a.liste.map(String))].filter(w => /^[a-z-]{1,30}\|\d{1,2}$/.test(w)).slice(0, AUFGABE_MAX_LISTE);
      return l.length ? { ...gemeinsam, titel: String(a.titel ?? '').slice(0, 60), liste: l } : null;
    }
    return { ...gemeinsam, spiel: String(a?.spiel ?? ''), stufe: a?.stufe };
  }).filter(a => a && /^[a-z0-9]{1,12}$/.test(a.id) && (a.liste || (/^[a-z-]{1,30}$/.test(a.spiel) && Number.isInteger(a.stufe) && a.stufe >= 0 && a.stufe <= 29))
    && Number.isInteger(a.ziel) && a.ziel >= 0 && a.ziel <= 6
    && /^\d{4}-\d{2}-\d{2}$/.test(a.bis) && Number.isInteger(a.seit) && a.seit > 0);
}
const aufgabeTeile = a => a.liste || [`${a.spiel}|${a.stufe}`];

function leseAufgaben(json) {
  try {
    const l = JSON.parse(json);
    return Array.isArray(l) ? l : [];
  } catch { return []; }
}

/* Wer hat welche Aufgabe wann (erste passende Runde) erledigt: { aufgabenId: { schuelerId: zeit } }.
   Mit schuelerId nur für dieses Kind. Eine Abfrage je Aufgabe, zusammen in einem Durchgang. */
async function aufgabenStand(env, aufgaben, { klasseId, schuelerId, teile = null }) {
  if (!aufgaben.length) return {};
  const wo = schuelerId ? 'v.schueler_id = ?1' : 'v.schueler_id IN (SELECT id FROM schueler WHERE klasse_id = ?1)';
  // je Kind und Stufe der Liste die erste passende Runde; erledigt = alle Stufen, Zeit = die letzte davon
  const antworten = await env.DB.batch(aufgaben.map(a => env.DB.prepare(
    `SELECT v.schueler_id AS id, v.spiel || '|' || v.stufe AS teil, MIN(v.zeit) AS zeit FROM verlauf v
     WHERE ${wo} AND v.sterne >= ?2 AND v.zeit >= ?3 AND (v.spiel || '|' || v.stufe) IN (SELECT value FROM json_each(?4))
     GROUP BY v.schueler_id, v.spiel, v.stufe`
  ).bind(schuelerId || klasseId, a.ziel, a.seit, JSON.stringify(aufgabeTeile(a)))));
  return Object.fromEntries(aufgaben.map((a, i) => {
    const je = {};
    antworten[i].results.forEach(r => { (je[r.id] ||= []).push(r); });
    const n = aufgabeTeile(a).length;
    if (teile) teile[a.id] = Object.fromEntries(Object.entries(je).map(([k, l]) => [k, l.map(r => r.teil)]));
    return [a.id, Object.fromEntries(Object.entries(je).filter(([, l]) => l.length >= n).map(([k, l]) => [k, Math.max(...l.map(r => r.zeit))]))];
  }));
}

/* ---------- Prüfungen (Tom, 20.12.2026) ----------
   Die Lehrkraft stellt im School-Tool eine Prüfung aus Spielen und Stufen zusammen („spiel|stufe“, je Stufe „je“
   Aufgaben) und öffnet sie in der Stunde bis „offen_bis“. Angemeldete Kinder der Klasse sehen dann im music-trainer
   den Knopf „Prüfung“, machen sie genau einmal (Start wird gemerkt) und geben ab: je Aufgabe richtig/falsch als
   Folge aus 0 und 1 in der Reihenfolge der Liste. Ihr Ergebnis sehen sie erst, wenn die Lehrkraft es freigibt
   („frei“). Wer nachschreiben soll: Abgabe löschen und die Prüfung nochmal öffnen. */
const PRUEF_MAX_STUFEN = 150;
const PRUEF_MAX_JE = 10;
const PRUEF_NACHFRIST = 6 * 3600;   // ohne Netz Abgegebenes kommt später – solange nach Ende noch angenommen

function pruefePruefung(b, alt = {}) {
  const titel = b.titel === undefined ? alt.titel : pruefeText(b.titel, 60, 'Titel');
  const aufgaben = b.aufgaben === undefined ? alt.aufgaben
    : [...new Set((Array.isArray(b.aufgaben) ? b.aufgaben : []).map(String))].filter(w => /^[a-z-]{1,30}\|\d{1,2}$/.test(w)).slice(0, PRUEF_MAX_STUFEN);
  const je = b.je === undefined ? alt.je : Number(b.je);
  if (!aufgaben?.length) throw new Fehler(400, 'Prüfung: keine Aufgaben gewählt');
  if (!Number.isInteger(je) || je < 1 || je > PRUEF_MAX_JE) throw new Fehler(400, `Prüfung: 1 bis ${PRUEF_MAX_JE} Aufgaben je Stufe`);
  return { titel, aufgaben, je };
}

const leseListe = json => { try { const l = JSON.parse(json); return Array.isArray(l) ? l : []; } catch { return []; } };
const pruefungAus = z => ({ id: z.id, titel: z.titel, aufgaben: leseListe(z.aufgaben), je: z.je, offenBis: z.offen_bis, frei: !!z.frei, erstellt: z.erstellt, grenzen: leseGrenzen(z.grenzen) });
// Notenschlüssel: fünf Punktgrenzen (ab so vielen Punkten Note 1 … 5), streng fallend; sonst null = Standard
function leseGrenzen(t) {
  try { const g = JSON.parse(t || 'null'); return pruefeGrenzen(g); } catch { return null; }
}
function pruefeGrenzen(g) {
  if (!Array.isArray(g) || g.length !== 5 || !g.every(Number.isInteger)) return null;
  for (let i = 0; i < 5; i++) if (g[i] < 1 || g[i] > 1000 || (i && g[i] >= g[i - 1])) return null;
  return g;
}

async function pruefungenDerKlasse(env, klasseId) {
  await spaltenSichern(env);
  const { results: liste } = await env.DB.prepare('SELECT * FROM pruefungen WHERE klasse_id = ? ORDER BY erstellt DESC').bind(klasseId).all();
  const { results: abgaben } = await env.DB.prepare(
    `SELECT a.* FROM pruefung_abgaben a JOIN pruefungen p ON p.id = a.pruefung_id WHERE p.klasse_id = ?`).bind(klasseId).all();
  return { jetzt: jetzt(), pruefungen: liste.map(z => ({ ...pruefungAus(z),
    abgaben: abgaben.filter(a => a.pruefung_id === z.id).map(a => ({ schueler_id: a.schueler_id, start: a.start, ende: a.ende, punkte: a.punkte, von: a.von, antworten: a.antworten })) })) };
}

async function pruefungAnlegen(env, klasseId, body) {
  await spaltenSichern(env);
  const k = await env.DB.prepare('SELECT id FROM klassen WHERE id = ?').bind(klasseId).first();
  if (!k) throw new Fehler(404, 'Klasse nicht gefunden');
  const p = pruefePruefung({ titel: 'Prüfung', ...body });
  const { meta } = await env.DB.prepare('INSERT INTO pruefungen (klasse_id, titel, aufgaben, je, erstellt) VALUES (?, ?, ?, ?, ?)')
    .bind(klasseId, p.titel, JSON.stringify(p.aufgaben), p.je, jetzt()).run();
  return { id: meta.last_row_id };
}

async function pruefungAendern(env, id, body) {
  await spaltenSichern(env);
  const z = await env.DB.prepare('SELECT * FROM pruefungen WHERE id = ?').bind(id).first();
  if (!z) throw new Fehler(404, 'Prüfung nicht gefunden');
  const alt = pruefungAus(z);
  // Inhalt nur ändern, solange noch niemand angefangen hat – sonst passen die Abgaben nicht mehr
  if (body.aufgaben !== undefined || body.je !== undefined) {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM pruefung_abgaben WHERE pruefung_id = ?').bind(id).first();
    if (n.n) throw new Fehler(409, 'Es gibt schon Abgaben – Inhalt nicht mehr änderbar');
  }
  const p = pruefePruefung(body, alt);
  let offenBis = alt.offenBis;
  if (body.minuten !== undefined) {
    const min = Number(body.minuten);
    if (!Number.isFinite(min) || min < 0 || min > 300) throw new Fehler(400, 'Minuten: 0 bis 300');
    offenBis = min ? jetzt() + Math.round(min * 60) : 0;
  }
  const frei = body.frei === undefined ? alt.frei : body.frei === true;
  // Notenschlüssel darf sich auch nach den Abgaben noch ändern (wie bei der Ex); null = wieder Standard
  let grenzen = alt.grenzen;
  if (body.grenzen !== undefined) {
    grenzen = body.grenzen === null ? null : pruefeGrenzen(body.grenzen);
    if (body.grenzen !== null && !grenzen) throw new Fehler(400, 'Notenschlüssel ungültig');
  }
  await env.DB.prepare('UPDATE pruefungen SET titel = ?, aufgaben = ?, je = ?, offen_bis = ?, frei = ?, grenzen = ? WHERE id = ?')
    .bind(p.titel, JSON.stringify(p.aufgaben), p.je, offenBis, frei ? 1 : 0, grenzen ? JSON.stringify(grenzen) : null, id).run();
  return { id, offenBis, frei, grenzen };
}

async function pruefungLoeschen(env, id) {
  await spaltenSichern(env);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pruefung_abgaben WHERE pruefung_id = ?').bind(id),
    env.DB.prepare('DELETE FROM pruefungen WHERE id = ?').bind(id),
  ]);
  return { geloescht: true };
}

/* Für das Kind: die gerade offene Prüfung seiner Klasse (mit eigenem Stand) und freigegebene Ergebnisse */
async function pruefungFuerKind(env, schuelerId) {
  await spaltenSichern(env);
  const s = await env.DB.prepare('SELECT klasse_id FROM schueler WHERE id = ?').bind(schuelerId).first();
  if (!s) throw new Fehler(401, 'Zugang nicht gefunden');
  const { results } = await env.DB.prepare(
    `SELECT p.*, a.start, a.ende, a.punkte, a.von, a.antworten FROM pruefungen p
     LEFT JOIN pruefung_abgaben a ON a.pruefung_id = p.id AND a.schueler_id = ?
     WHERE p.klasse_id = ? ORDER BY p.erstellt DESC LIMIT 20`).bind(schuelerId, s.klasse_id).all();
  const t = jetzt();
  const offen = results.find(z => z.offen_bis > t && !z.ende);
  return {
    jetzt: t,
    offen: offen ? { ...pruefungAus(offen), frei: undefined, start: offen.start || null } : null,
    ergebnisse: results.filter(z => z.frei && z.ende).slice(0, 5)
      .map(z => ({ id: z.id, titel: z.titel, aufgaben: leseListe(z.aufgaben), je: z.je, punkte: z.punkte, von: z.von, antworten: z.antworten, ende: z.ende, grenzen: leseGrenzen(z.grenzen) })),
    abgegeben: results.filter(z => z.ende && !z.frei).map(z => z.id),
  };
}

async function pruefungStarten(env, schuelerId, id) {
  await spaltenSichern(env);
  const z = await env.DB.prepare(
    'SELECT p.offen_bis FROM pruefungen p JOIN schueler s ON s.klasse_id = p.klasse_id WHERE p.id = ? AND s.id = ?').bind(id, schuelerId).first();
  if (!z) throw new Fehler(404, 'Prüfung nicht gefunden');
  if (z.offen_bis <= jetzt()) throw new Fehler(409, 'Die Prüfung ist gerade nicht geöffnet');
  await env.DB.prepare('INSERT OR IGNORE INTO pruefung_abgaben (pruefung_id, schueler_id, start) VALUES (?, ?, ?)').bind(id, schuelerId, jetzt()).run();
  const a = await env.DB.prepare('SELECT start, ende FROM pruefung_abgaben WHERE pruefung_id = ? AND schueler_id = ?').bind(id, schuelerId).first();
  if (a.ende) throw new Fehler(409, 'Schon abgegeben');
  return { start: a.start, offenBis: z.offen_bis };
}

async function pruefungAbgeben(env, schuelerId, id, body) {
  await spaltenSichern(env);
  const z = await env.DB.prepare(
    'SELECT p.aufgaben, p.je, p.offen_bis, a.start, a.ende FROM pruefungen p JOIN pruefung_abgaben a ON a.pruefung_id = p.id WHERE p.id = ? AND a.schueler_id = ?'
  ).bind(id, schuelerId).first();
  if (!z) throw new Fehler(404, 'Prüfung nicht begonnen');
  if (z.ende) return { schonDa: true };
  if (jetzt() > z.offen_bis + PRUEF_NACHFRIST && z.start > z.offen_bis) throw new Fehler(409, 'Zu spät');
  const von = leseListe(z.aufgaben).length * z.je;
  const antworten = String(body.antworten || '');
  if (antworten.length !== von || !/^[01]*$/.test(antworten)) throw new Fehler(400, 'Antworten passen nicht zur Prüfung');
  const punkte = [...antworten].filter(c => c === '1').length;
  await env.DB.prepare('UPDATE pruefung_abgaben SET ende = ?, punkte = ?, von = ?, antworten = ? WHERE pruefung_id = ? AND schueler_id = ? AND ende IS NULL')
    .bind(jetzt(), punkte, von, antworten, id, schuelerId).run();
  return { abgegeben: true };
}

/* Die Aufgaben der Klasse eines Kindes, jede mit „erledigt“ (Zeit der ersten passenden Runde oder null) */
async function aufgabenVonKind(env, schuelerId) {
  const k = await env.DB.prepare(
    'SELECT k.aufgaben FROM klassen k JOIN schueler s ON s.klasse_id = k.id WHERE s.id = ?'
  ).bind(schuelerId).first();
  const aufgaben = leseAufgaben(k?.aufgaben);
  const teile = {};
  const stand = await aufgabenStand(env, aufgaben, { schuelerId, teile });
  return aufgaben.map(a => ({ ...a, erledigt: stand[a.id]?.[schuelerId] ?? null, ...(a.liste ? { geschafft: teile[a.id]?.[schuelerId] || [] } : {}) }));
}

async function benotungVonKind(env, schuelerId) {
  await spaltenSichern(env);
  const k = await env.DB.prepare(
    'SELECT k.benotung FROM klassen k JOIN schueler s ON s.klasse_id = k.id WHERE s.id = ?'
  ).bind(schuelerId).first();
  return leseBenotung(k?.benotung);
}

const besuch = (env, schuelerId) =>
  env.DB.prepare('INSERT OR IGNORE INTO besuche (schueler_id, tag) VALUES (?, ?)').bind(schuelerId, tagVon(jetzt()));

/* Die drei besten Runden je Spiel und Stufe (Sterne) – für „Meine Note“,
   dort zählt der Schnitt der besten drei */
async function bestenVon(env, schuelerId) {
  const { results } = await env.DB.prepare(
    'SELECT spiel, stufe, sterne FROM verlauf WHERE schueler_id = ? ORDER BY sterne DESC'
  ).bind(schuelerId).all();
  const beste = {};
  results.forEach(r => {
    const liste = (beste[r.spiel] ||= {})[r.stufe] ||= [];
    if (liste.length < 3) liste.push(r.sterne);
  });
  return beste;
}

async function fortschrittVon(env, schuelerId) {
  const { results } = await env.DB.prepare(
    'SELECT spiel, stufe, sterne, punkte FROM fortschritt WHERE schueler_id = ?'
  ).bind(schuelerId).all();
  const daten = {};
  results.forEach(r => { (daten[r.spiel] ||= {})[r.stufe] = { sterne: r.sterne, punkte: r.punkte }; });
  return daten;
}

/* Eigene Runden eines Kindes für die Seite „Mein Stand“ der Minispiele
   (greenboy87.github.io/minispiele). Die Minispiele melden ihre Runden wie die
   Spiele des music-trainers, mit Spielnamen „mini-…“. Gelesen werden nur die
   eigenen Runden mit diesem Anfang, höchstens 3000 – ein paar hundert KB. */
async function eigenerVerlauf(env, wer, praefix) {
  await spaltenSichern(env);
  const p = /^[a-z-]{1,20}$/.test(praefix || '') ? praefix : 'mini-';
  const { results } = await env.DB.prepare(
    `SELECT spiel, stufe, sterne, punkte, zeit, richtig, von, dauer FROM verlauf
     WHERE schueler_id = ? AND spiel >= ? AND spiel < ? ORDER BY zeit DESC LIMIT 3000`
  ).bind(wer.id, p, p + '~').all();
  return { verlauf: results };
}

/* ---------- Songbaukasten ---------- */

/* Nur prüfen, dass es ein kleiner Song im erwarteten Format ist; was drinsteht,
   liest allein der Songbaukasten */
function pruefeSong(daten) {
  if (!daten || typeof daten !== 'object' || daten.v !== 1 || !Array.isArray(daten.noten) || !Array.isArray(daten.drums))
    throw new Fehler(400, 'Das ist kein Song aus dem Songbaukasten');
  const json = JSON.stringify(daten);
  if (json.length > SONG_ZEICHEN) throw new Fehler(400, 'Der Song ist zu groß');
  return json;
}

/* Neu speichern unter einer freien fünfstelligen Nummer, oder – mit nummer –
   einen eigenen Song überschreiben */
async function songSpeichern(env, wer, body, nummer) {
  await spaltenSichern(env);
  const json = pruefeSong(body.daten);
  const t = jetzt();
  const da = await env.DB.prepare('SELECT id FROM schueler WHERE id = ?').bind(wer.id).first();
  if (!da) throw new Fehler(401, 'Dieses Konto gibt es nicht mehr');
  if (nummer) {
    const alt = await env.DB.prepare('SELECT schueler_id FROM songs WHERE nummer = ?').bind(nummer).first();
    if (!alt) throw new Fehler(404, 'Diesen Song gibt es nicht mehr');
    if (alt.schueler_id !== wer.id) throw new Fehler(403, 'Das ist nicht dein Song – speichere ihn als neuen Song');
    await env.DB.prepare('UPDATE songs SET daten = ?, geoeffnet = ? WHERE nummer = ?').bind(json, t, nummer).run();
    return { nummer };
  }
  // Höchstens SONGS_JE_KIND je Kind; Songs, die ein Jahr niemand geöffnet hat, ab und zu löschen
  const { anzahl } = await env.DB.prepare('SELECT COUNT(*) AS anzahl FROM songs WHERE schueler_id = ?').bind(wer.id).first();
  if (anzahl >= SONGS_JE_KIND)
    await env.DB.prepare('DELETE FROM songs WHERE nummer IN (SELECT nummer FROM songs WHERE schueler_id = ? ORDER BY geoeffnet LIMIT ?)')
      .bind(wer.id, anzahl - SONGS_JE_KIND + 1).run();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM songs WHERE geoeffnet < ?').bind(t - VERLAUF_TAGE * TAG).run();
  for (let i = 0; i < 20; i++) {
    const neu = 10000 + Math.floor(Math.random() * 90000);
    try {
      await env.DB.prepare('INSERT INTO songs (nummer, schueler_id, daten, erstellt, geoeffnet) VALUES (?, ?, ?, ?, ?)')
        .bind(neu, wer.id, json, t, t).run();
      return { nummer: neu };
    } catch (e) {
      if (!/UNIQUE|PRIMARY/i.test(String(e))) throw e;
    }
  }
  throw new Fehler(503, 'Gerade ist keine Nummer frei – bitte nochmal versuchen');
}

/* Jeder angemeldete kann jeden Song mit seiner Nummer öffnen (zum Weitergeben an Freunde) */
async function songLaden(env, wer, nummer) {
  await spaltenSichern(env);
  const s = await env.DB.prepare('SELECT nummer, schueler_id, daten FROM songs WHERE nummer = ?').bind(nummer).first();
  if (!s) throw new Fehler(404, `Einen Song mit der Nummer ${nummer} gibt es nicht`);
  await env.DB.prepare('UPDATE songs SET geoeffnet = ? WHERE nummer = ?').bind(jetzt(), nummer).run();
  return { nummer: s.nummer, eigener: s.schueler_id === wer.id, daten: JSON.parse(s.daten) };
}

/* ---------- Kinder ---------- */

async function anmelden(env, body, ip) {
  const benutzer = normName(body.benutzername);
  const passwort = String(body.passwort || '').trim();
  const her = 'ip:' + await herkunft(env, ip);
  if (!benutzer || !passwort) throw new Fehler(400, 'Bitte Benutzername und Passwort eingeben');
  if (await gesperrt(env, 'kind:' + benutzer, MAX_JE_KIND) || await gesperrt(env, her, MAX_UNBEKANNT))
    throw new Fehler(429, 'Zu viele Fehlversuche. Bitte in 10 Minuten nochmal versuchen.');

  await spaltenSichern(env);
  const s = await env.DB.prepare(
    `SELECT s.id, s.anzeige, k.name AS klasse, k.passwort, k.benotung
     FROM schueler s JOIN klassen k ON k.id = s.klasse_id WHERE s.benutzername = ?`
  ).bind(benutzer).first();
  if (!s) {
    await fehlversuch(env, her);
    throw new Fehler(401, 'Diesen Benutzernamen gibt es nicht. Er steht auf deinem Kärtchen, z. B. PandaGeige42.');
  }
  // Groß/klein beim Passwort egal – Kinder auf dem iPad tippen oft mit großem Anfangsbuchstaben
  if (!gleich(passwort.toLowerCase(), s.passwort.toLowerCase())) {
    await fehlversuch(env, 'kind:' + benutzer);
    throw new Fehler(401, 'Das Passwort stimmt nicht.');
  }
  await env.DB.batch([
    env.DB.prepare('UPDATE schueler SET zuletzt = ? WHERE id = ?').bind(jetzt(), s.id),
    besuch(env, s.id),
    // Abgelaufene Sperren (mit IP-Prüfwerten) bei jeder Anmeldung entfernen
    env.DB.prepare('DELETE FROM sperren WHERE bis < ?').bind(jetzt()),
  ]);
  return {
    token: await markeErstellen(env, { rolle: 'schueler', id: s.id }, GUELTIG_SCHUELER),
    id: s.id,
    name: s.anzeige,
    klasse: s.klasse,
    fortschritt: await fortschrittVon(env, s.id),
    beste3: await bestenVon(env, s.id),
    benotung: leseBenotung(s.benotung),
  };
}

/* Beim Bestwert zählt für richtig/von die Runde mit dem besten Anteil (über
   Kreuz multipliziert, ohne Division); Runden ohne die Angabe ändern nichts */
const BESSERER_ANTEIL = 'excluded.richtig IS NOT NULL AND (richtig IS NULL OR excluded.richtig * von > richtig * excluded.von)';

async function ergebnisseSpeichern(env, wer, body) {
  await spaltenSichern(env);
  const liste = Array.isArray(body.ergebnisse) ? body.ergebnisse.slice(0, 50) : [];
  const t = jetzt();
  const anweisungen = [];
  for (const e of liste) {
    const spiel = String(e.spiel || '');
    const stufe = Number(e.stufe), sterne = Number(e.sterne), punkte = Number(e.punkte);
    // Zeitpunkt vom Gerät, falls die Runde ohne Netz gespielt wurde – aber nie in der Zukunft
    const zeit = Number.isInteger(e.zeit) && e.zeit <= t && e.zeit > t - 30 * TAG ? e.zeit : t;
    if (!/^[a-z-]{1,30}$/.test(spiel)) continue;
    if (![stufe, sterne, punkte].every(Number.isInteger)) continue;
    if (stufe < 0 || stufe > 29 || sterne < 0 || sterne > 6 || punkte < 0 || punkte > 10000) continue;   // 6 Sterne = Note 1
    // Richtige Antworten von wie vielen Aufgaben – ältere Seiten schicken das nicht mit
    let richtig = e.richtig, von = e.von;
    if (!Number.isInteger(richtig) || !Number.isInteger(von) || richtig < 0 || richtig > 1000 || von < 1 || von > 1000) richtig = von = null;
    // Dauer der Runde in Sekunden (die Seite kappt bei 15 Minuten)
    const dauer = Number.isInteger(e.dauer) && e.dauer >= 0 && e.dauer <= 3600 ? e.dauer : null;
    anweisungen.push(env.DB.prepare(
      `INSERT INTO fortschritt (schueler_id, spiel, stufe, sterne, punkte, runden, geaendert, richtig, von)
       VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?7, ?8)
       ON CONFLICT (schueler_id, spiel, stufe) DO UPDATE SET
         sterne = MAX(sterne, excluded.sterne),
         punkte = MAX(punkte, excluded.punkte),
         runden = runden + 1,
         geaendert = excluded.geaendert,
         richtig = CASE WHEN ${BESSERER_ANTEIL} THEN excluded.richtig ELSE richtig END,
         von = CASE WHEN ${BESSERER_ANTEIL} THEN excluded.von ELSE von END`
    ).bind(wer.id, spiel, stufe, sterne, punkte, zeit, richtig, von));
    anweisungen.push(env.DB.prepare(
      'INSERT INTO verlauf (schueler_id, spiel, stufe, sterne, punkte, zeit, richtig, von, dauer) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(wer.id, spiel, stufe, sterne, punkte, zeit, richtig, von, dauer));
  }
  // Gelöschte Kinder dürfen mit einer alten Marke nichts mehr schreiben
  const da = await env.DB.prepare('SELECT id FROM schueler WHERE id = ?').bind(wer.id).first();
  if (!da) throw new Fehler(401, 'Dieses Konto gibt es nicht mehr');
  anweisungen.push(env.DB.prepare('UPDATE schueler SET zuletzt = ? WHERE id = ?').bind(t, wer.id));
  anweisungen.push(besuch(env, wer.id));
  // Löschfrist: alte Runden und Besuchstage ab und zu entfernen (Index auf zeit, kostet kaum etwas)
  if (Math.random() < 0.05) {
    anweisungen.push(env.DB.prepare('DELETE FROM verlauf WHERE zeit < ?').bind(t - VERLAUF_TAGE * TAG));
    anweisungen.push(env.DB.prepare('DELETE FROM besuche WHERE tag < ?').bind(tagVon(t) - VERLAUF_TAGE));
    anweisungen.push(env.DB.prepare('DELETE FROM pruefung_abgaben WHERE pruefung_id IN (SELECT id FROM pruefungen WHERE erstellt < ?)').bind(t - VERLAUF_TAGE * TAG));
    anweisungen.push(env.DB.prepare('DELETE FROM pruefungen WHERE erstellt < ?').bind(t - VERLAUF_TAGE * TAG));
  }
  await env.DB.batch(anweisungen);
  return { gespeichert: liste.length };
}

/* ---------- Lehrkraft ---------- */

async function lehrerAnmelden(env, body, ip) {
  if (!env.LEHRER_PASSWORT) throw new Fehler(500, 'LEHRER_PASSWORT ist im Worker nicht gesetzt');
  const her = 'lehrer:' + await herkunft(env, ip);
  if (await gesperrt(env, her, MAX_LEHRER)) throw new Fehler(429, 'Zu viele Fehlversuche. Bitte 10 Minuten warten.');
  if (!gleich(await sha256(String(body.passwort || '')), await sha256(env.LEHRER_PASSWORT))) {
    await fehlversuch(env, her);
    throw new Fehler(401, 'Passwort falsch');
  }
  return { token: await markeErstellen(env, { rolle: 'lehrer' }, GUELTIG_LEHRER) };
}

/* Pseudonyme eintragen. Ist eins schon vergeben, kommt eine Ziffer dazu.
   Antwort in derselben Reihenfolge wie die Anfrage, damit das School-Tool
   jedem Kind sein endgültiges Pseudonym zuordnen kann. */
async function kinderEintragen(env, klasseId, liste) {
  if (!Array.isArray(liste)) return [];
  const t = jetzt();
  const ergebnis = [];
  for (const k of liste.slice(0, 60)) {
    const anzeigeBasis = String(k.benutzername || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 30);
    const basis = normName(anzeigeBasis);
    if (basis.length < 3) throw new Fehler(400, 'Benutzername zu kurz (mindestens 3 Zeichen)');
    for (let n = 1; n < 100; n++) {
      const name = n === 1 ? basis : basis + n;
      const anzeige = n === 1 ? anzeigeBasis : anzeigeBasis + n;
      try {
        const r = await env.DB.prepare('INSERT INTO schueler (klasse_id, benutzername, anzeige, erstellt) VALUES (?, ?, ?, ?)')
          .bind(klasseId, name, anzeige, t).run();
        ergebnis.push({ angefragt: k.benutzername, benutzername: anzeige, id: r.meta.last_row_id });
        break;
      } catch (e) {
        if (!/UNIQUE/i.test(String(e))) throw e;
      }
    }
  }
  return ergebnis;
}

async function klasseAnlegen(env, body) {
  const name = pruefeText(body.name, 40, 'Klassenname');
  const passwort = pruefePasswort(body.passwort);
  const r = await env.DB.prepare('INSERT INTO klassen (name, passwort, erstellt) VALUES (?, ?, ?)')
    .bind(name, passwort, jetzt()).run();
  const id = r.meta.last_row_id;
  return { id, name, passwort, schueler: await kinderEintragen(env, id, body.schueler) };
}

async function klasseAendern(env, id, body) {
  await spaltenSichern(env);
  const k = await env.DB.prepare('SELECT * FROM klassen WHERE id = ?').bind(id).first();
  if (!k) throw new Fehler(404, 'Klasse nicht gefunden');
  const name = body.name === undefined ? k.name : pruefeText(body.name, 40, 'Klassenname');
  const passwort = body.passwort === undefined ? k.passwort : pruefePasswort(body.passwort);
  const benotung = body.benotung === undefined ? k.benotung : JSON.stringify(pruefeBenotung(body.benotung));
  const aufgaben = body.aufgaben === undefined ? k.aufgaben : JSON.stringify(pruefeAufgaben(body.aufgaben));
  await env.DB.prepare('UPDATE klassen SET name = ?, passwort = ?, benotung = ?, aufgaben = ? WHERE id = ?')
    .bind(name, passwort, benotung, aufgaben, id).run();
  return { id, name, passwort, benotung: leseBenotung(benotung), aufgaben: leseAufgaben(aufgaben) };
}

async function klasseLoeschen(env, id) {
  await spaltenSichern(env);
  const kinder = 'SELECT id FROM schueler WHERE klasse_id = ?';
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM verlauf WHERE schueler_id IN (${kinder})`).bind(id),
    env.DB.prepare(`DELETE FROM besuche WHERE schueler_id IN (${kinder})`).bind(id),
    env.DB.prepare(`DELETE FROM songs WHERE schueler_id IN (${kinder})`).bind(id),
    env.DB.prepare(`DELETE FROM pruefung_abgaben WHERE schueler_id IN (${kinder})`).bind(id),
    env.DB.prepare('DELETE FROM pruefungen WHERE klasse_id = ?').bind(id),
    env.DB.prepare(`DELETE FROM fortschritt WHERE schueler_id IN (${kinder})`).bind(id),
    env.DB.prepare('DELETE FROM schueler WHERE klasse_id = ?').bind(id),
    env.DB.prepare('DELETE FROM klassen WHERE id = ?').bind(id),
  ]);
  return { geloescht: true };
}

/* Alles zu einer Klasse: Pseudonyme, Bestwerte, der Verlauf seit „seit“ und die Tage,
   an denen die Kinder seitdem angemeldet waren */
async function klassenUebersicht(env, id, seit) {
  await spaltenSichern(env);
  const klasse = await env.DB.prepare('SELECT id, name, passwort, benotung, aufgaben FROM klassen WHERE id = ?').bind(id).first();
  if (!klasse) throw new Fehler(404, 'Klasse nicht gefunden');
  klasse.benotung = leseBenotung(klasse.benotung);
  klasse.aufgaben = leseAufgaben(klasse.aufgaben);
  klasse.aufgabenTeile = {};
  klasse.aufgabenStand = await aufgabenStand(env, klasse.aufgaben, { klasseId: id, teile: klasse.aufgabenTeile });
  const { results: kinder } = await env.DB.prepare(
    'SELECT id, anzeige AS benutzername, zuletzt FROM schueler WHERE klasse_id = ? ORDER BY anzeige'
  ).bind(id).all();
  // Wer gerade nach zu vielen falschen Passwörtern gesperrt ist (bis wann) – die Lehrkraft kann entsperren
  const { results: sperren } = await env.DB.prepare(
    `SELECT s.id, p.bis FROM schueler s JOIN sperren p ON p.schluessel = 'kind:' || s.benutzername
     WHERE s.klasse_id = ? AND p.bis > ? AND p.versuche >= ?`
  ).bind(id, jetzt(), MAX_JE_KIND).all();
  const gesperrtBis = Object.fromEntries(sperren.map(p => [p.id, p.bis]));
  const { results: zeilen } = await env.DB.prepare(
    `SELECT f.schueler_id, f.spiel, f.stufe, f.sterne, f.punkte, f.runden, f.geaendert, f.richtig, f.von
     FROM fortschritt f JOIN schueler s ON s.id = f.schueler_id WHERE s.klasse_id = ?`
  ).bind(id).all();
  const { results: verlauf } = await env.DB.prepare(
    `SELECT v.schueler_id, v.spiel, v.stufe, v.sterne, v.punkte, v.zeit, v.richtig, v.von, v.dauer
     FROM verlauf v JOIN schueler s ON s.id = v.schueler_id
     WHERE s.klasse_id = ? AND v.zeit >= ? ORDER BY v.zeit`
  ).bind(id, Math.max(0, Number(seit) || 0)).all();
  const { results: besuche } = await env.DB.prepare(
    `SELECT b.schueler_id, b.tag FROM besuche b JOIN schueler s ON s.id = b.schueler_id
     WHERE s.klasse_id = ? AND b.tag >= ?`
  ).bind(id, tagVon(Math.max(0, Number(seit) || 0))).all();
  const nachKind = {};
  zeilen.forEach(z => {
    ((nachKind[z.schueler_id] ||= {})[z.spiel] ||= {})[z.stufe] =
      { sterne: z.sterne, punkte: z.punkte, runden: z.runden, geaendert: z.geaendert, richtig: z.richtig, von: z.von };
  });
  return { klasse, schueler: kinder.map(k => ({ ...k, fortschritt: nachKind[k.id] || {}, ...(gesperrtBis[k.id] ? { gesperrtBis: gesperrtBis[k.id] } : {}) })), verlauf, besuche };
}

/* Sperre nach Fehlversuchen für ein Kind aufheben – dazu die der Adresse, von der die
   Lehrkraft gerade kommt (in der Schule dieselbe wie die der iPads) */
async function sperreAufheben(env, id, ip) {
  const s = await env.DB.prepare('SELECT benutzername FROM schueler WHERE id = ?').bind(id).first();
  if (!s) throw new Fehler(404, 'Zugang nicht gefunden');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sperren WHERE schluessel = ?').bind('kind:' + s.benutzername),
    env.DB.prepare('DELETE FROM sperren WHERE schluessel = ?').bind('ip:' + await herkunft(env, ip)),
  ]);
  return { entsperrt: true };
}

async function kindLoeschen(env, id) {
  await spaltenSichern(env);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM verlauf WHERE schueler_id = ?').bind(id),
    env.DB.prepare('DELETE FROM besuche WHERE schueler_id = ?').bind(id),
    env.DB.prepare('DELETE FROM songs WHERE schueler_id = ?').bind(id),
    env.DB.prepare('DELETE FROM pruefung_abgaben WHERE schueler_id = ?').bind(id),
    env.DB.prepare('DELETE FROM fortschritt WHERE schueler_id = ?').bind(id),
    env.DB.prepare('DELETE FROM schueler WHERE id = ?').bind(id),
  ]);
  return { geloescht: true };
}

/* ---------- Verteiler ---------- */

async function verteilen(request, env) {
  const url = new URL(request.url);
  const pfad = url.pathname.replace(/\/+$/, '');
  const m = request.method;
  const ip = request.headers.get('CF-Connecting-IP') || 'unbekannt';
  const body = ['POST', 'PATCH'].includes(m) ? await request.json().catch(() => ({})) : {};
  let teile;

  if (m === 'POST' && pfad === '/api/anmelden') return anmelden(env, body, ip);
  if (m === 'GET' && pfad === '/api/fortschritt') {
    const wer = await markePruefen(env, request, 'schueler');
    const benotung = await benotungVonKind(env, wer.id);     // legt auch fehlende Spalten und Tabellen an
    await besuch(env, wer.id).run();
    return { fortschritt: await fortschrittVon(env, wer.id), beste3: await bestenVon(env, wer.id), benotung,
      aufgaben: await aufgabenVonKind(env, wer.id) };
  }
  if (m === 'GET' && pfad === '/api/meinverlauf')
    return eigenerVerlauf(env, await markePruefen(env, request, 'schueler'), url.searchParams.get('praefix'));
  /* Noten geschützter Stücke nur für angemeldete Kinder (§ 60a UrhG: abgegrenzter Kreis) */
  if (m === 'GET' && (teile = pfad.match(/^\/api\/stueck\/([a-z0-9-]{1,40})$/))) {
    await markePruefen(env, request, 'schueler');
    let alle;
    try { alle = JSON.parse(env.STUECKE || '{}'); } catch { throw new Fehler(500, 'STUECKE ist kein gültiges JSON'); }
    if (!Object.prototype.hasOwnProperty.call(alle, teile[1])) throw new Fehler(404, 'Stück nicht eingerichtet');
    return { stueck: alle[teile[1]] };
  }
  if (m === 'GET' && pfad === '/api/pruefung') return pruefungFuerKind(env, (await markePruefen(env, request, 'schueler')).id);
  if (m === 'POST' && (teile = pfad.match(/^\/api\/pruefung\/(\d+)\/(start|abgabe)$/))) {
    const wer = await markePruefen(env, request, 'schueler');
    return teile[2] === 'start' ? pruefungStarten(env, wer.id, +teile[1]) : pruefungAbgeben(env, wer.id, +teile[1], body);
  }
  if (m === 'POST' && pfad === '/api/ergebnisse')
    return ergebnisseSpeichern(env, await markePruefen(env, request, 'schueler'), body);

  if (pfad === '/api/songs' && m === 'POST')
    return songSpeichern(env, await markePruefen(env, request, 'schueler'), body);
  if ((teile = pfad.match(/^\/api\/songs\/(\d{5})$/))) {
    const wer = await markePruefen(env, request, 'schueler');
    if (m === 'GET') return songLaden(env, wer, +teile[1]);
    if (m === 'PATCH') return songSpeichern(env, wer, body, +teile[1]);
  }

  if (m === 'POST' && pfad === '/api/lehrer/anmelden') return lehrerAnmelden(env, body, ip);
  if (pfad.startsWith('/api/lehrer/')) {
    await markePruefen(env, request, 'lehrer');
    if (m === 'POST' && pfad === '/api/lehrer/klassen') return klasseAnlegen(env, body);
    if ((teile = pfad.match(/^\/api\/lehrer\/klassen\/(\d+)$/))) {
      if (m === 'GET') return klassenUebersicht(env, +teile[1], url.searchParams.get('seit'));
      if (m === 'PATCH') return klasseAendern(env, +teile[1], body);
      if (m === 'DELETE') return klasseLoeschen(env, +teile[1]);
    }
    if ((teile = pfad.match(/^\/api\/lehrer\/klassen\/(\d+)\/schueler$/)) && m === 'POST') {
      const k = await env.DB.prepare('SELECT id FROM klassen WHERE id = ?').bind(+teile[1]).first();
      if (!k) throw new Fehler(404, 'Klasse nicht gefunden');
      return { schueler: await kinderEintragen(env, k.id, body.schueler) };
    }
    if ((teile = pfad.match(/^\/api\/lehrer\/schueler\/(\d+)$/)) && m === 'DELETE') return kindLoeschen(env, +teile[1]);
    if ((teile = pfad.match(/^\/api\/lehrer\/klassen\/(\d+)\/pruefungen$/))) {
      if (m === 'GET') return pruefungenDerKlasse(env, +teile[1]);
      if (m === 'POST') return pruefungAnlegen(env, +teile[1], body);
    }
    if ((teile = pfad.match(/^\/api\/lehrer\/pruefungen\/(\d+)$/))) {
      if (m === 'PATCH') return pruefungAendern(env, +teile[1], body);
      if (m === 'DELETE') return pruefungLoeschen(env, +teile[1]);
    }
    if ((teile = pfad.match(/^\/api\/lehrer\/pruefungen\/(\d+)\/abgaben\/(\d+)$/)) && m === 'DELETE') {
      await env.DB.prepare('DELETE FROM pruefung_abgaben WHERE pruefung_id = ? AND schueler_id = ?').bind(+teile[1], +teile[2]).run();
      return { geloescht: true };
    }
    if ((teile = pfad.match(/^\/api\/lehrer\/schueler\/(\d+)\/sperre$/)) && m === 'DELETE') return sperreAufheben(env, +teile[1], ip);
  }
  throw new Fehler(404, 'Unbekannte Adresse');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (!ERLAUBTE_HERKUNFT.includes(origin)) return new Response('Herkunft nicht erlaubt', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf(origin) });
    const antwort = (daten, status) => new Response(JSON.stringify(daten), {
      status, headers: { ...kopf(origin), 'Content-Type': 'application/json; charset=utf-8' },
    });
    try {
      if (!env.TOKEN_SCHLUESSEL || env.TOKEN_SCHLUESSEL.length < 32)
        throw new Fehler(500, 'TOKEN_SCHLUESSEL fehlt oder ist kürzer als 32 Zeichen');
      return antwort(await verteilen(request, env), 200);
    } catch (e) {
      if (e instanceof Fehler) return antwort({ fehler: e.message }, e.status);
      console.error(e);
      return antwort({ fehler: 'Serverfehler' }, 500);
    }
  },
};
