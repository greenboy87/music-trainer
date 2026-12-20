/* Prüfung der Klasse (Tom, 20.12.2026) – #/pruefen
   Die Lehrkraft stellt im School-Tool eine Prüfung aus Spielen und Stufen zusammen („spiel|stufe“, je Stufe
   „je“ Aufgaben) und öffnet sie in der Stunde für ein paar Minuten. Angemeldete Kinder der Klasse sehen dann
   auf der Startseite die Karte „Prüfung“. Die Aufgaben kommen aus denselben Spielen wie sonst (spiel.aufgabe),
   in der Reihenfolge der Liste, je Kind zufällig gezogen. Anders als in einer Runde:
   – kein Richtig/Falsch: nach der Antwort wird die Karte sofort verdeckt (noch bevor das Spiel seine Lösung
     zeigt) und die nächste Aufgabe kommt,
   – Hörbeispiele höchstens zweimal (einmal von selbst, einmal „Nochmal hören“),
   – „Weiß ich nicht“ geht weiter (zählt als falsch),
   – genau ein Versuch: der Stand liegt auf dem Gerät (Neuladen macht an derselben Stelle weiter), der Start
     auf dem Server; ist die Zeit um, wird automatisch abgegeben (Offenes zählt als falsch),
   – ohne Netz wartet die Abgabe auf dem Gerät und geht nach, sobald wieder Netz da ist.
   Das Ergebnis (Punkte, Note, je Spiel) sieht das Kind erst, wenn die Lehrkraft es freigibt.
   Nicht in Prüfungen: Drums, Piano (keine Spiele in SPIELE) und Rhythmus-Echo (Nachklopfen – nur Erkennen). */
const Pruefen = {
  NICHT: new Set(['rhythmus-echo']),
  WARTE_KEY: 'musiktrainer-pruef-abgaben',
  info: null,          // letzte Antwort von GET /api/pruefung
  versatz: 0,          // Serveruhr minus Geräteuhr (ms)

  /* Note aus dem Anteil richtiger Antworten – gleiche Grenzen wie im School-Tool (PRUEF_NOTEN) */
  GRENZEN: [92, 81, 67, 50, 30],
  note(punkte, von, grenzen) {
    // Hat die Lehrkraft den Notenschlüssel verschoben, gelten ihre Punktgrenzen
    if (Array.isArray(grenzen) && grenzen.length === 5) {
      const j = grenzen.findIndex(g => punkte >= g);
      return j < 0 ? 6 : j + 1;
    }
    const p = von ? punkte * 100 / von : 0;
    const i = this.GRENZEN.findIndex(g => p >= g);
    return i < 0 ? 6 : i + 1;
  },

  geeignet(spiel) { return spiel && spiel.bereich !== 'Drums' && !this.NICHT.has(spiel.id); },
  liste(p) { return p.aufgaben.flatMap(w => Array(p.je).fill(w)); },
  standKey(id) { return `musiktrainer-pruef-k${Konto.daten?.id}-${id}`; },
  standLaden(id) { try { return JSON.parse(localStorage.getItem(this.standKey(id))); } catch { return null; } },
  standMerken(id, st) { try { localStorage.setItem(this.standKey(id), JSON.stringify(st)); } catch { /* voll */ } },
  jetzt() { return Date.now() + this.versatz; },

  async holen() {
    if (!Konto.angemeldet()) { this.info = null; return null; }
    try {
      this.info = await Konto.api('/api/pruefung');
      this.versatz = this.info.jetzt * 1000 - Date.now();
    } catch (e) {
      if (e.status === 404) this.info = null;     // älterer Worker ohne Prüfungen
    }
    return this.info;
  },

  /* Karte auf der Startseite: offene Prüfung oder freigegebenes Ergebnis (das neueste) */
  startKarte() {
    const i = this.info;
    if (!i || !Konto.angemeldet()) return '';
    if (i.offen) {
      const st = this.standLaden(i.offen.id);
      return `<section class="card pruef-start">
        <h2>${Icons.raw('target')}Prüfung: ${esc(i.offen.titel)}</h2>
        <p class="hint">${this.liste(i.offen).length} Aufgaben. Kopfhörer auf, Ruhe – du hast einen Versuch.</p>
        <a class="knopf primary pruef-los" href="#/pruefen">${st ? 'Weitermachen' : 'Zur Prüfung'}${Icons.raw('next')}</a>
      </section>`;
    }
    const e = i.ergebnisse?.[0];
    if (!e) return '';
    const n = this.note(e.punkte, e.von, e.grenzen);
    return `<section class="card pruef-start">
      <h2>${Icons.raw('check')}Prüfung: ${esc(e.titel)}</h2>
      <div class="pruef-ergebnis-zeile"><span class="note-kreis pruef-note n${n}">${n}</span>
        <span><b>${e.punkte} von ${e.von} Punkten</b><span class="hint">${Math.round(e.punkte * 100 / e.von)} % richtig</span></span></div>
      <details class="pruef-teile"><summary>Je Spiel ansehen</summary>${this.teile(e)}</details>
    </section>`;
  },

  /* Ergebnis je Spiel und Stufe: „3 von 4“ */
  teile(e) {
    const zeilen = [];
    e.aufgaben.forEach((w, k) => {
      const [id, st] = w.split('|');
      const sp = SPIELE.find(s => s.id === id);
      const teil = (e.antworten || '').slice(k * e.je, (k + 1) * e.je);
      const r = [...teil].filter(c => c === '1').length;
      zeilen.push(`<li><span>${esc(sp ? `${sp.bereich}: ${sp.titel}` : id)} <span class="hint">${esc(sp?.stufen[st]?.name || '')}</span></span><b>${r} / ${e.je}</b></li>`);
    });
    return `<ul class="pruef-teil-liste">${zeilen.join('')}</ul>`;
  },

  /* ---------- Seite #/pruefen ---------- */
  async zeigen(el) {
    this.el = el;
    if (!Konto.angemeldet()) {
      el.innerHTML = `<section class="card pruef-info"><h2>Prüfung</h2><p>Für die Prüfung musst du angemeldet sein.</p>
        <a class="knopf primary" href="#/anmelden">Anmelden</a></section>`;
      return;
    }
    el.innerHTML = '<section class="card pruef-info"><p class="hint">Prüfung wird geladen …</p></section>';
    await this.holen();
    if (location.hash.split('?')[0] !== '#/pruefen') return;
    const p = this.info?.offen;
    if (!p) {
      const warten = this.info?.abgegeben?.length;
      el.innerHTML = `<section class="card pruef-info"><h2>Prüfung</h2>
        <p>${this.info ? (warten ? 'Du hast abgegeben. Dein Ergebnis siehst du, sobald deine Lehrkraft es freigibt.' : 'Gerade ist keine Prüfung geöffnet.')
          : 'Keine Verbindung – für die Prüfung brauchst du Internet.'}</p>
        <a class="knopf small" href="#/">${Icons.raw('back')}Zur Startseite</a></section>`;
      return;
    }
    const st = this.standLaden(p.id);
    const n = this.liste(p).length;
    const min = Math.max(0, Math.round((p.offenBis * 1000 - this.jetzt()) / 60000));
    el.innerHTML = `<section class="card pruef-info">
      <h2>${Icons.raw('target')}Prüfung: ${esc(p.titel)}</h2>
      <ul class="pruef-regeln">
        <li><b>${n} Aufgaben</b>, noch etwa <b>${min} Minuten</b> Zeit.</li>
        <li>Du siehst nicht, ob eine Antwort richtig war – es geht gleich weiter.</li>
        <li>Hörbeispiele kannst du höchstens <b>zweimal</b> hören. Kopfhörer auf!</li>
        <li>Weißt du etwas nicht, tippe „Weiß ich nicht“.</li>
        <li>Du hast <b>einen Versuch</b>. Ist die Zeit um, wird automatisch abgegeben.</li>
      </ul>
      <p class="pruef-fehler" id="p-fehler" hidden></p>
      <button type="button" class="primary" id="p-start">${st ? `Weitermachen (Aufgabe ${Math.min(st.a.length + 1, n)})` : 'Prüfung starten'}${Icons.raw('next')}</button>
    </section>`;
    document.getElementById('p-start').addEventListener('click', () => this.starten(p));
  },

  async starten(p) {
    Ton.audio();
    const knopf = document.getElementById('p-start');
    knopf.disabled = true;
    try {
      const r = await Konto.api(`/api/pruefung/${p.id}/start`, { methode: 'POST', body: {} });
      p.offenBis = r.offenBis;
    } catch (e) {
      const f = document.getElementById('p-fehler');
      f.hidden = false;
      f.textContent = e.status === 409 ? e.message : e.status ? `Das ging nicht: ${e.message}` : 'Keine Verbindung – bitte nochmal versuchen.';
      knopf.disabled = false;
      return;
    }
    this.p = p;
    this.stand = this.standLaden(p.id) || { a: '' };
    this.standMerken(p.id, this.stand);
    this.aufbauen();
  },

  aufbauen() {
    const el = this.el;
    el.innerHTML = `
      <div class="runde pruef-runde" style="--farbe:#a78bfa">
        <div class="runde-kopf">
          <div class="runde-titel"><strong id="p-spiel"></strong><span class="hint" id="p-stufe"></span></div>
          <div class="runde-stand"><span id="p-uhr" class="pruef-uhr"></span><span id="r-stand"></span></div>
        </div>
        <div class="bahn"><div class="balken" id="r-balken"></div></div>
        <section class="card aufgabe-karte" id="p-karte">
          <p class="frage" id="r-frage"></p>
          <div class="bild" id="r-bild"></div>
          <button type="button" id="r-hoeren" class="hoeren-btn">${Icons.raw('volume')}<span id="p-hoeren-text">Nochmal hören</span></button>
          <div id="r-eingabe"></div>
        </section>
        <div class="pruef-fuss"><button type="button" class="small" id="p-weiss">Weiß ich nicht – weiter</button></div>
      </div>`;
    document.getElementById('r-hoeren').addEventListener('click', () => this.hoeren());
    document.getElementById('p-weiss').addEventListener('click', () => this.antwort(false));
    // Uhr und Tasten gehören zur Prüfung, nicht zur einzelnen Aufgabe (App.aufraeumen räumt je Aufgabe auf)
    this.stoppen();
    this.uhr = setInterval(() => this.uhrTick(), 1000);
    this.tasten = e => this.taste(e);
    document.addEventListener('keydown', this.tasten);
    this.weg = () => { if (location.hash.split('?')[0] !== '#/pruefen') this.stoppen(); };
    window.addEventListener('hashchange', this.weg);
    this.uhrTick();
    this.frage();
  },

  stoppen() {
    clearInterval(this.uhr);
    if (this.tasten) document.removeEventListener('keydown', this.tasten);
    if (this.weg) window.removeEventListener('hashchange', this.weg);
    this.tasten = this.weg = null;
  },

  uhrTick() {
    const rest = this.p.offenBis * 1000 - this.jetzt();
    const u = document.getElementById('p-uhr');
    if (u) {
      const s = Math.max(0, Math.ceil(rest / 1000));
      u.innerHTML = `${Icons.raw('timer')}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      u.classList.toggle('knapp', s <= 60);
    }
    if (rest <= 0) this.abgeben();
  },

  frage() {
    App.aufraeumen('pruefen');       // Reste der vorigen Aufgabe (Tasten, Zeitgeber) weg
    const liste = this.liste(this.p);
    const i = this.stand.a.length;
    if (i >= liste.length) return this.abgeben();
    const [id, nr] = liste[i].split('|');
    const spiel = SPIELE.find(s => s.id === id);
    const st = spiel?.stufen[+nr];
    if (!this.geeignet(spiel) || !st) return this.antwort(false, true);   // gibt es nicht (mehr): zählt nicht als gelöst
    const vorher = this.letzte?.spiel === id ? this.letzte.a : null;
    const a = spiel.aufgabe(st, vorher);
    this.letzte = { spiel: id, a };
    this.a = a;
    this.offen = true;
    this.gehoert = 0;
    document.getElementById('p-spiel').textContent = `${spiel.titel}`;
    document.getElementById('p-stufe').textContent = `${spiel.bereich} · ${st.name}`;
    document.getElementById('r-stand').textContent = `${i + 1} / ${liste.length}`;
    document.getElementById('r-balken').style.width = `${i * 100 / liste.length}%`;
    const karte = document.getElementById('p-karte');
    karte.style.visibility = '';
    document.getElementById('r-frage').textContent = a.frage;
    document.getElementById('r-bild').innerHTML = a.bild || '';
    const hoeren = document.getElementById('r-hoeren');
    hoeren.hidden = !a.hoeren;
    hoeren.disabled = false;
    document.getElementById('p-hoeren-text').textContent = 'Nochmal hören';
    const eingabe = document.getElementById('r-eingabe');
    eingabe.innerHTML = '';
    eingabe.className = '';
    if (a.eigen) a.eigen(eingabe, ok => this.antwort(ok), a);
    else {
      eingabe.className = 'optionen' + (a.bilder ? ' bilder' : a.melodiewahl ? ' melodiewahl' : a.notenwahl ? ' notenwahl' : a.drei ? ' drei' : a.breit ? (a.lang ? ' breit lang' : ' breit') : a.optionen.length > 4 ? ' viele' : a.optionen.length <= 3 ? ' wenige' : '');
      a.optionen.forEach((o, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option';
        b.innerHTML = o;
        const kuerzel = a.tasten ? a.tasten[k].toUpperCase() : (k < 9 ? k + 1 : '');
        if (kuerzel && !a.breit && !a.bilder) b.insertAdjacentHTML('beforeend', `<kbd>${kuerzel}</kbd>`);
        b.addEventListener('click', () => this.antwort(k === a.richtig));
        eingabe.appendChild(b);
      });
    }
    if (a.hoeren) App.spaeter(() => this.hoeren(), 350);
  },

  /* Höchstens zweimal: einmal von selbst, einmal „Nochmal hören“ */
  hoeren() {
    const a = this.a;
    if (!a?.hoeren || !this.offen || this.gehoert >= 2) return;
    this.gehoert++;
    Ton.stopp();
    const knopf = document.getElementById('r-hoeren');
    knopf.classList.add('spielt');
    const dauer = a.hoeren();
    App.spaeter(() => knopf.classList.remove('spielt'), dauer * 1000);
    if (this.gehoert >= 2) { knopf.disabled = true; document.getElementById('p-hoeren-text').textContent = 'Schon zweimal gehört'; }
  },

  taste(e) {
    if (!this.offen || !this.a || this.a.eigen || e.metaKey || e.ctrlKey || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' && this.a.hoeren) { e.preventDefault(); return this.hoeren(); }
    const k = e.key.toLowerCase();
    const i = this.a.tasten ? this.a.tasten.indexOf(k) : parseInt(k, 10) - 1;
    document.querySelectorAll('#r-eingabe .option')[i]?.click();
  },

  /* Antwort merken und sofort verdecken – das Spiel hat seine Lösung dann zwar gesetzt, aber sie wird nie gezeichnet */
  antwort(ok, sofort = false) {
    if (!this.p || (!this.offen && !sofort)) return;
    this.offen = false;
    const karte = document.getElementById('p-karte');
    if (karte) karte.style.visibility = 'hidden';
    Ton.stopp();
    this.stand.a += ok ? '1' : '0';
    this.standMerken(this.p.id, this.stand);
    App.spaeter(() => this.frage(), sofort ? 0 : 350);
  },

  abgeben() {
    if (!this.p || this.stand.fertig) return;
    const p = this.p;
    const n = this.liste(p).length;
    this.stand.a = this.stand.a.padEnd(n, '0').slice(0, n);
    this.stand.fertig = true;
    this.standMerken(p.id, this.stand);
    this.stoppen();
    App.aufraeumen('pruefen');
    this.offen = false;
    const warte = this.warteliste();
    warte.push({ token: Konto.daten.token, id: p.id, antworten: this.stand.a });
    this.warteMerken(warte);
    this.el.innerHTML = `<section class="card pruef-info pruef-fertig">
      <h2>${Icons.raw('check')}Abgegeben!</h2>
      <p>Gut gemacht. Dein Ergebnis siehst du, sobald deine Lehrkraft es freigibt.</p>
      <p class="hint" id="p-sende">Wird gesendet …</p>
      <a class="knopf small" href="#/">${Icons.raw('back')}Zur Startseite</a></section>`;
    this.p = null;
    this.senden().then(() => {
      const h = document.getElementById('p-sende');
      if (h) h.textContent = this.warteliste().length ? 'Noch kein Netz – wird automatisch gesendet, sobald du wieder online bist. Lass die Seite offen oder öffne sie später nochmal.' : 'Gesendet.';
    });
  },

  warteliste() { try { return JSON.parse(localStorage.getItem(this.WARTE_KEY)) || []; } catch { return []; } },
  warteMerken(l) { try { localStorage.setItem(this.WARTE_KEY, JSON.stringify(l)); } catch { /* voll */ } },

  async senden() {
    if (this.sendet) return;
    this.sendet = true;
    try {
      for (const w of this.warteliste()) {
        try {
          await Konto.api(`/api/pruefung/${w.id}/abgabe`, { methode: 'POST', body: { antworten: w.antworten }, token: w.token });
        } catch (e) {
          if (!e.status || e.status >= 500) break;     // kein Netz: später nochmal
        }
        // angenommen oder endgültig abgelehnt (abgemeldet, zu spät): aus der Liste
        this.warteMerken(this.warteliste().filter(x => !(x.id === w.id && x.token === w.token)));
      }
    } finally {
      this.sendet = false;
    }
  },

  binden() {
    window.addEventListener('online', () => this.senden());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.senden(); });
    this.senden();
  },
};
