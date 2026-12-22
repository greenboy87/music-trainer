/* music-trainer: Startseite, Anmeldung, Spielablauf, Punkte und Sterne.

   Der Fortschritt liegt immer im Browser (localStorage). Angemeldete Kinder
   gleichen ihn zusätzlich über den Worker ab (konto.js). */

const Fortschritt = {
  daten: {},

  laden() {
    try { this.daten = JSON.parse(localStorage.getItem(Konto.speicherKey())) || {}; }
    catch { this.daten = {}; }
  },

  speichern() {
    try { localStorage.setItem(Konto.speicherKey(), JSON.stringify(this.daten)); } catch { /* privates Fenster */ }
  },

  /* Stand vom Server übernehmen, ohne bessere Werte vom Gerät zu verlieren */
  zusammenfuehren(server) {
    Object.entries(server || {}).forEach(([spiel, stufen]) => {
      Object.entries(stufen).forEach(([stufe, w]) => {
        const alt = this.bester(spiel, stufe);
        (this.daten[spiel] ||= {})[stufe] = { sterne: Math.max(alt.sterne, w.sterne), punkte: Math.max(alt.punkte, w.punkte) };
      });
    });
    this.speichern();
  },

  bester(spielId, stufe) {
    return (this.daten[spielId] || {})[stufe] || { sterne: 0, punkte: 0 };
  },

  /* Die drei besten Runden je Stufe („top“, Sterne) – daraus rechnet „Meine Note“
     wie das School-Tool den Schnitt der besten drei. Vom Server kommen die Runden,
     die er kennt; dazu die, die noch auf dem Gerät warten. */
  besteSetzen(beste3) {
    if (!beste3) return;
    const offen = Konto.offene();
    Object.entries(beste3).forEach(([spiel, stufen]) => Object.entries(stufen).forEach(([stufe, liste]) => {
      const dazu = offen.filter(o => o.spiel === spiel && String(o.stufe) === stufe).map(o => o.sterne);
      const w = (this.daten[spiel] ||= {})[stufe] ||= { sterne: 0, punkte: 0 };
      w.top = [...liste, ...dazu].sort((a, b) => b - a).slice(0, 3);
    }));
    this.speichern();
  },

  /* Bei der Rhythmus-Prüfung (Endnote) zählt nur die beste, sonst der Schnitt der besten drei –
     wie im School-Tool (MT_NUR_BESTE) */
  wievieleZaehlen(spielId) { return spielId === 'rhythmus-pruefung-note' ? 1 : 3; },

  /* Schnitt der besten drei Runden in Sternen (weniger gespielt: der gespielten), null = noch nicht */
  schnitt3(spielId, stufe) {
    const w = this.bester(spielId, stufe);
    const top = (w.top || (w.sterne ? [w.sterne] : [])).slice(0, this.wievieleZaehlen(spielId));
    return top.length ? top.reduce((a, n) => a + n, 0) / top.length : null;
  },

  /* Merkt sich nur Verbesserungen. Gibt zurück, ob es ein neuer Rekord war.
     richtig/von (richtige Antworten von so vielen Aufgaben) und die Dauer in
     Sekunden gehen nur an den Server – fürs School-Tool. */
  eintragen(spielId, stufe, sterne, punkte, richtig, von, dauer) {
    const alt = this.bester(spielId, stufe);
    const neu = {
      sterne: Math.max(alt.sterne, sterne), punkte: Math.max(alt.punkte, punkte),
      top: [...(alt.top || (alt.sterne ? [alt.sterne] : [])), sterne].sort((a, b) => b - a).slice(0, 3),
    };
    this.daten[spielId] = { ...(this.daten[spielId] || {}), [stufe]: neu };
    this.speichern();
    Konto.melden({ spiel: spielId, stufe, sterne, punkte, richtig, von, dauer });
    return punkte > alt.punkte;
  },

  sterneVon(spiel) {
    return spiel.stufen.reduce((s, _, i) => s + this.bester(spiel.id, i).sterne, 0);
  },

  name() { try { return localStorage.getItem('musiktrainer-name') || ''; } catch { return ''; } },
  setzeName(n) { try { localStorage.setItem('musiktrainer-name', n); } catch { /* egal */ } },
};

/* Bewertung wie eine Schulnote: 6 Sterne = Note 1 … 1 Stern = Note 6.
   0 heißt „noch nicht gespielt“. Schlüssel nach Anteil richtiger Aufgaben:
   alle → 1 · ab 90 % → 2 · ab 70 % → 3 · ab 50 % → 4 · ab 30 % → 5 · darunter → 6.
   Bei 10 Aufgaben: 10 · 9 · 7–8 · 5–6 · 3–4 · 0–2; bei 15: 15 · 14 · 11–13 · 8–10 · 5–7 · 0–4. */
const Bewertung = {
  MAX: 6,
  NOTEN: ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend'],

  ausRichtig(r, n = 10) { return r >= n ? 6 : 10 * r >= 9 * n ? 5 : 10 * r >= 7 * n ? 4 : 10 * r >= 5 * n ? 3 : 10 * r >= 3 * n ? 2 : 1; },
  anzahl(spiel) { return spiel.anzahl || 10; },

  /* Zeitspiele (Blitzlesen): ziel[2] richtige Noten in 60 s sind die 1,
     die übrigen Stufen anteilig darunter. Gibt die Schwellen für 2 … 6 Sterne. */
  zeitSchwellen(ziel) { return [0.3, 0.5, 0.7, 0.85, 1].map(f => Math.max(1, Math.round(ziel[2] * f))); },
  ausZeit(r, ziel) { return 1 + this.zeitSchwellen(ziel).filter(z => r >= z).length; },

  note(sterne) { return sterne ? 7 - sterne : null; },
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const sterneHtml = (anzahl, von = Bewertung.MAX) =>
  Array.from({ length: von }, (_, i) =>
    `<span class="stern${i < anzahl ? ' an' : ''}">${Icons.raw('star')}</span>`).join('');

/* ---------- Klaviertastatur ---------- */
const Klavier = {
  SCHWARZ: [1, 3, 6, 8, 10],

  /* etagen: oben auf jeder weißen Taste die Farbe ihrer Oktave (Bereich Oktavlagen) */
  erzeuge(von, bis, beiTaste, { etagen = false } = {}) {
    const el = document.createElement('div');
    el.className = 'klavier' + (etagen ? ' mit-etagen' : '');
    const weisse = [];
    for (let m = von; m <= bis; m++) if (!this.SCHWARZ.includes(m % 12)) weisse.push(m);
    const breite = 100 / weisse.length;
    const tasten = {};
    let gesperrt = false, gewaehlt = null;
    const druecken = (m, info) => {
      if (gesperrt) return;
      gesperrt = true;
      el.classList.add('gesperrt');
      feld.classList.add('gesperrt');
      beiTaste(m, info);
    };
    /* Kleine Tasten (viele Oktaven, Tom 14.12.2026: „damit man nicht versehentlich falsch drückt“): Antippen wählt
       die Taste nur aus (sie klingt und leuchtet), gewertet wird erst mit „Bestätigen“ (oder Enter).
       Klein = weiße Taste schmaler als 30 px bei Fingerbedienung bzw. 18 px mit Maus. */
    const feld = document.createElement('div');
    feld.className = 'klavier-feld';
    feld.appendChild(el);
    const leiste = document.createElement('div');
    leiste.className = 'klavier-bestaetigen';
    leiste.hidden = true;
    leiste.innerHTML = `<span class="hint">Taste antippen, dann bestätigen</span>
      <button type="button" class="primary" disabled>${Icons.raw('check')}Bestätigen</button>`;
    feld.appendChild(leiste);
    const ok = leiste.querySelector('button');
    const klein = () => {
      const w = tasten[weisse[0]]?.getBoundingClientRect().width || 99;
      return w < (matchMedia('(pointer: coarse)').matches ? 30 : 18);
    };
    const pruefen = () => { if (feld.isConnected) leiste.hidden = !klein(); };
    requestAnimationFrame(pruefen);
    const beob = new ResizeObserver(pruefen);
    beob.observe(el);
    const waehlen = m => {
      if (gesperrt) return;
      if (leiste.hidden) return druecken(m);
      if (gewaehlt !== null) tasten[gewaehlt]?.classList.remove('gewaehlt');
      gewaehlt = m;
      tasten[m]?.classList.add('gewaehlt');
      Ton.klavier(m, 0, 0.6);
      ok.disabled = false;
    };
    const bestaetigen = () => {
      if (gewaehlt === null || gesperrt) return;
      tasten[gewaehlt]?.classList.remove('gewaehlt');
      druecken(gewaehlt, { bestaetigt: true });
      ok.disabled = true;
    };
    ok.addEventListener('click', bestaetigen);
    const enter = e => {
      if (!feld.isConnected) { document.removeEventListener('keydown', enter); beob.disconnect(); return; }
      if (e.key === 'Enter' && !leiste.hidden && gewaehlt !== null) { e.preventDefault(); bestaetigen(); }
    };
    document.addEventListener('keydown', enter);
    // Ein MIDI-Keyboard drückt dieselben Tasten direkt (nur, wenn MIDI eingeschaltet ist und die Klaviatur zu sehen ist)
    if (typeof Midi !== 'undefined') Midi.verbinden({ an: m => { if (el.isConnected) druecken(m); }, aus() {} });

    const taste = (m, klasse, stil) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'taste ' + klasse;
      if (stil) b.style.cssText = stil;
      if (m % 12 === 0) b.innerHTML = `<span class="taste-c">${Stufe.vollerName((m - 60) / 12 * 7)}</span>`;
      b.setAttribute('aria-label', `Taste ${m}`);
      b.addEventListener('pointerdown', e => { e.preventDefault(); waehlen(m); });
      tasten[m] = b;
      el.appendChild(b);
    };

    weisse.forEach(m => taste(m, 'weiss', `width:${breite}%` + (etagen ? `;--etage:${Oktavlage.ETAGEN[Oktavlage.etageVonMidi(m)]?.farbe || 'transparent'}` : '')));
    weisse.forEach((m, i) => {
      if (m + 1 <= bis && this.SCHWARZ.includes((m + 1) % 12))
        taste(m + 1, 'schwarz', `left:${(i + 1) * breite - breite * 0.32}%;width:${breite * 0.64}%`);
    });

    return {
      el: feld,
      markiere(m, klasse) { tasten[m]?.classList.add(klasse); },
    };
  },
};

/* ---------- Rhythmus-Echo: Vorspielen, dann nachklopfen ---------- */
const RhythmusEcho = {
  TOLERANZ: 0.25,       // in Schlägen

  starte(el, takt, tempo, antwort, aufgabe) {
    const schlag = 60 / tempo;
    el.innerHTML = `
      <div class="echo">
        <div class="echo-schlaege">${'<span></span>'.repeat(4)}</div>
        <div class="echo-phase hint">Tippe auf Start, dann zählt das Metronom vier Schläge ein.</div>
        <button type="button" class="echo-pad bereit">${Icons.raw('play')}Start</button>
        <div class="echo-zeitleiste" hidden></div>
      </div>`;
    const pad = el.querySelector('.echo-pad');
    const phase = el.querySelector('.echo-phase');
    const punkte = [...el.querySelectorAll('.echo-schlaege span')];
    const leiste = el.querySelector('.echo-zeitleiste');
    const tipps = [];
    let zustand = 'bereit', beginnDu = 0;
    /* Klopfer mit der normalen Uhr messen, nicht mit der Audio-Uhr: steht die auf dem
       iPad still (Ton „unterbrochen“), lagen sonst alle Klopfer außerhalb – „0× geklopft“ */
    const uhr = () => performance.now() / 1000;

    const tippen = () => {
      if (zustand === 'bereit') return abspielen();
      if (zustand !== 'aufnahme' && zustand !== 'gleich') return;
      Ton.snare(0, 0.8);
      tipps.push((uhr() - beginnDu) / schlag);
      pad.classList.remove('puls'); void pad.offsetWidth; pad.classList.add('puls');
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); tippen(); });
    const taste = e => { if (e.code === 'Space') { e.preventDefault(); tippen(); } };
    document.addEventListener('keydown', taste);
    App.beimAufraeumen(() => document.removeEventListener('keydown', taste));

    /* Ablauf in Schlägen: 0–3 Einzählen, 4–7 Vorspielen, 8–11 Einzählen,
       12–15 nachklopfen. */
    const abspielen = () => {
      zustand = 'hoeren';
      pad.classList.remove('bereit');
      pad.innerHTML = `${Icons.raw('ear')}Hör zu …`;
      const { beginn } = Rhythmus.abspielen(takt, tempo);
      for (let i = 8; i < 16; i++) Ton.klick(i * schlag, i % 4 === 0);
      const start = Ton.jetzt();
      // Beginn des Nachklopfens auf der normalen Uhr; die Ausgabeverzögerung kommt dazu,
      // weil die Kinder auf das hören, was später aus dem Lautsprecher kommt
      beginnDu = uhr() + (beginn + 8 * schlag - start) + Ton.verzoegerung();
      for (let i = 0; i < 16; i++) {
        App.spaeter(() => {
          punkte.forEach((p, k) => p.classList.toggle('an', k === i % 4));
          if (i === 0) phase.textContent = 'Einzählen …';
          if (i === 4) phase.textContent = 'Hör genau zu!';
          if (i === 8) { phase.textContent = 'Gleich bist du dran: 1 – 2 – 3 – 4'; pad.innerHTML = `${Icons.raw('hand')}Gleich …`; }
          if (i === 11) zustand = 'gleich';
          if (i === 12) { zustand = 'aufnahme'; phase.textContent = 'Jetzt klopfen!'; pad.classList.add('aktiv'); pad.innerHTML = `${Icons.raw('hand')}Klopf hier`; }
        }, ((beginn - 4 * schlag - start) + i * schlag) * 1000);
      }
      App.spaeter(auswerten, ((beginn + 8 * schlag - start) + 4.4 * schlag) * 1000);
    };

    const auswerten = () => {
      zustand = 'fertig';
      punkte.forEach(p => p.classList.remove('an'));
      pad.classList.remove('aktiv');
      pad.disabled = true;
      pad.innerHTML = 'Fertig';
      const soll = Rhythmus.einsaetze(takt);
      const ist = tipps.filter(t => t > -0.4 && t < 4.3);
      const frei = [...ist];
      const treffer = soll.map(s => {
        let best = -1;
        frei.forEach((t, i) => { if (Math.abs(t - s) <= this.TOLERANZ && (best < 0 || Math.abs(t - s) < Math.abs(frei[best] - s))) best = i; });
        if (best < 0) return null;
        return frei.splice(best, 1)[0];
      });
      const ok = treffer.every(t => t !== null) && ist.length === soll.length;
      const pos = b => `${Math.min(100, Math.max(0, b / 4 * 100))}%`;
      leiste.hidden = false;
      leiste.innerHTML = '<div class="zl-schlaege">' + '<span></span>'.repeat(4) + '</div>' +
        soll.map(s => `<i class="zl-soll" style="left:${pos(s)}"></i>`).join('') +
        ist.map(t => `<b class="zl-ist ${treffer.includes(t) ? 'gut' : 'daneben'}" style="left:${pos(t)}"></b>`).join('');
      phase.textContent = ok ? 'Genau im Takt!'
        : ist.length < soll.length ? `Es fehlen Schläge: ${soll.length} Töne, du hast ${ist.length}× geklopft.`
        : ist.length > soll.length ? `Zu viele Schläge: ${soll.length} Töne, du hast ${ist.length}× geklopft.`
        : 'Fast – einige Schläge lagen daneben.';
      if (!ok && aufgabe.nachLoesung && !aufgabe.bild)
        el.insertAdjacentHTML('afterbegin', `<div class="bild">${aufgabe.nachLoesung()}</div>`);
      antwort(ok);
    };
  },
};

/* ---------- Ablauf ---------- */
const App = {
  el: null,
  timer: [],
  aufraeumer: [],
  runde: null,

  init() {
    Konto.laden();
    Fortschritt.laden();
    this.el = document.getElementById('app');
    Icons.hydrate();
    Theme.updateButton();
    this.kontoLeiste();
    document.getElementById('btn-theme').addEventListener('click', () => Theme.toggle());
    Vollbild.leisteEinrichten();
    // Im Klick den Ton freigeben – auf dem iPad klingt sonst die erste Taste nicht sofort
    const leiste = document.getElementById('instrumente');
    leiste.addEventListener('click', e => { if (e.target.closest('.wechsel a')) Ton.audio(); });
    // Die Köpfe lassen so viel Platz frei, wie die feste Leiste breit ist
    const breite = () => document.documentElement.style.setProperty('--instrumente-breite', `${Math.ceil(leiste.getBoundingClientRect().width)}px`);
    const kopf = document.querySelector('.topbar');
    const kopfHoehe = () => document.documentElement.style.setProperty('--topbar-hoehe', `${Math.ceil(kopf.getBoundingClientRect().height)}px`);
    // Schriftzug mittig in der oberen Leiste: nur sichtbar, wenn er links und rechts nichts berührt
    // (visibility statt display, damit sich nichts verschiebt)
    const schriftzug = kopf.querySelector('.schriftzug');
    const zusatz = schriftzug.querySelector('.hint');
    const zuBreit = () => schriftzug.scrollWidth > schriftzug.clientWidth;
    const markePruefen = () => {   // erst „by greenboy“ weglassen, dann ganz ausblenden
      zusatz.hidden = false; schriftzug.style.visibility = '';
      if (zuBreit()) zusatz.hidden = true;
      if (zuBreit()) schriftzug.style.visibility = 'hidden';
    };
    const ro = () => { breite(); markePruefen(); };
    if (window.ResizeObserver) { new ResizeObserver(ro).observe(leiste); new ResizeObserver(kopfHoehe).observe(kopf); new ResizeObserver(markePruefen).observe(schriftzug); }
    kopfHoehe();
    window.addEventListener('resize', ro);
    if (Konto.angemeldet()) Konto.abgleichen().then(() => { if (!this.runde && Konto.angemeldet() && this.art !== 'pruefen') this.route(); });
    if (Konto.verfuegbar()) { Konto.nachsendenBinden(); Pruefen.binden(); }   // Runden ohne Netz und abgemeldeter Kinder nachschicken
    document.addEventListener('keydown', e => this.taste(e));
    window.addEventListener('hashchange', () => this.route());
    /* Eine Runde läuft unter derselben Adresse wie die Seite, von der sie gestartet wurde (#/pfad/…, #/spiel/…).
       Ein Link dorthin (Ergebnis: „Lernpfad“, „Stufen“) ändert die Adresse also nicht, und ohne hashchange passierte
       nichts (Schüler, 9.12.2026: „kommen mit dem Knopf Lernpfad nicht zurück“). Dann selbst neu aufbauen. */
    document.addEventListener('click', e => {
      const a = e.target.closest?.('.ergebnis a[href^="#"], .runde a[href^="#"]');
      if (!a || a.getAttribute('href') !== location.hash) return;
      e.preventDefault();
      this.route();
      window.scrollTo(0, 0);
    });
    /* Die Notenschrift lädt der Browser sonst erst, wenn der erste Schlüssel
       gezeichnet wird – dann fehlt er bei der ersten Aufgabe. */
    document.fonts?.load('52px "Noto Music"', '\u{1D11E}\u{1D122}').catch(() => {});
    this.route();
  },

  spaeter(fn, ms) { this.timer.push(setTimeout(fn, ms)); },
  beimAufraeumen(fn) { this.aufraeumer.push(fn); },

  /* ziel: die Seite, zu der es geht. Ein laufender Beat (Drumcomputer) spielt beim Wechsel
     zwischen Schlagzeug und Klavier weiter, ein Song (Songbaukasten) zwischen Songbaukasten
     und Klavier – zum Dazuspielen. Sonst hört alles auf. */
  aufraeumen(ziel) {
    this.timer.forEach(clearTimeout);
    this.timer = [];
    this.aufraeumer.forEach(fn => fn());
    this.aufraeumer = [];
    if (this.runde?.uhr) clearInterval(this.runde.uhr);
    this.runde = null;
    const beat = Schlagzeugseite.laeuft && (ziel === 'klavier' || ziel === 'schlagzeug');
    const song = Songbaukasten.laeuft && (ziel === 'klavier' || ziel === 'songbaukasten');
    if (!beat) Schlagzeugseite.stoppen();
    if (!song && Songbaukasten.laeuft) Songbaukasten.stoppen();
    if (!beat && !song) Ton.stopp();
  },

  route() {
    const [pfad, abfrage] = location.hash.split('?');
    const [, art, id] = pfad.split('/');
    this.vorherigeArt = this.art;   // woher man kommt (für den Knopf am Klavier)
    this.art = art;
    this.aufraeumen(art);
    this.pfad = null;      // Runde aus dem Lernpfad (setzt Lernpfad.starten)
    const spiel = SPIELE.find(s => s.id === id);
    /* Anmelde-Link aus dem QR-Code: #/anmelden?u=LenaMüller&p=… – meldet ein
       anderes Kind auf diesem iPad ab und gleich das neue an */
    const link = art === 'anmelden' && abfrage ? new URLSearchParams(abfrage) : null;
    if (link && Konto.verfuegbar()) {
      if (Konto.angemeldet()) { Konto.abmelden(); Fortschritt.laden(); this.kontoLeiste(); }
      this.zeigeAnmeldung(link.get('u'), link.get('p'));
    }
    else if (art === 'spiel' && spiel) this.zeigeSpiel(spiel);
    else if (art === 'pfad') Lernpfad.zeigen(this.el, id);
    else if (art === 'klavier') Klavierseite.zeigen(this.el);
    else if (art === 'schlagzeug') Schlagzeugseite.zeigen(this.el, id);
    else if (art === 'songbaukasten') Songbaukasten.zeigen(this.el, id);
    else if (art === 'pruefung') Pruefungsseite.zeigen(this.el, id);
    else if (art === 'pruefen') Pruefen.zeigen(this.el);
    else if (art === 'klavierpruefung') Klavierpruefung.zeigen(this.el, id);
    else if (art === 'weihnachten') Weihnachten.zeigen(this.el, id);
    else if (art === 'zuzweit') ZuZweit.zeigen(this.el, id);
    else if (art === 'drumgrooves') Drumgrooves.zeigen(this.el);
    else if (art === 'groovefill') Drumgrooves.zeigen(this.el, 'fill');
    else if (art === 'drumgrooves2') Drumgrooves.zeigen(this.el, 'part2');
    // End of Beginning nur mit Anmeldung (Tom, 15.12.2026) – ohne Anmeldung zur Anmeldung
    else if (art === 'endofbeginning') { if (Konto.angemeldet()) Drumgrooves.zeigen(this.el, 'eob'); else if (Konto.verfuegbar()) this.zeigeAnmeldung(); else this.zeigeStart(); }
    else if (art === 'anmelden' && Konto.verfuegbar() && !Konto.angemeldet()) this.zeigeAnmeldung();
    else this.zeigeStart();
    this.werkzeugKnoepfe(art, pfad);
    this.vollbildKnopf();
    window.scrollTo(0, 0);
  },

  /* Klavier, Schlagzeug, Songbaukasten: EINE feste Leiste (#instrumente, position: fixed) liegt auf
     allen Seiten am selben Punkt links oben; die obere Leiste und die Köpfe der drei Seiten lassen dort
     nur Platz frei (.instrumente-platz). Vorne ein runder Knopf: auf den drei Seiten der Zurück-Pfeil
     (dorthin, wo man vor dem ersten Instrument war, ohne Anmeldedaten), sonst das Logo zur Startseite.
     Auf anderen Seiten mit festem Bild (Klavier-Lieder, Drumgrooves, QR am Beamer) ist sie ausgeblendet. */
  /* Vollbild-Knopf oben nur bei Spielen (Tom, v223): Startseite, Lernpfad usw. scrollen – am iPad beendet
     Scrollen das Vollbild sowieso. Klavier, Schlagzeug, Songbaukasten haben ihren eigenen Knopf.
     Ist das Vollbild an, bleibt der Knopf überall sichtbar, damit man es wieder beenden kann.
     Er steht links in der Gruppe – ein-/ausblenden verschiebt nichts. */
  VOLLBILD_SEITEN: new Set(['spiel', 'pruefung', 'pruefen', 'klavierpruefung', 'drumgrooves', 'groovefill', 'drumgrooves2', 'endofbeginning', 'weihnachten', 'zuzweit']),
  vollbildKnopf() {
    const k = document.getElementById('btn-vollbild');
    if (!k || !Vollbild.moeglich()) return;
    k.hidden = !(this.VOLLBILD_SEITEN.has(this.art) || Vollbild.echt());
  },

  werkzeugKnoepfe(art, pfad) {
    const instrument = Vollbild.WECHSEL.some(w => w.art === art);
    if (!instrument) this.vorWerkzeug = art === 'anmelden' ? '#/' : pfad || '#/';
    document.body.classList.toggle('instrument-seite', instrument);
    if (!instrument) Vollbild.instrumentVerlassen();
    const leiste = document.getElementById('instrumente');
    leiste.innerHTML = (instrument
      ? `<a class="instrumente-eins" href="${this.vorWerkzeug || '#/'}" title="Zurück" aria-label="Zurück">${Icons.raw('back')}</a>`
      : `<a class="instrumente-eins logo" href="#/" title="music-trainer – zur Startseite" aria-label="music-trainer – zur Startseite">${Icons.raw('music')}</a>`)
      + Vollbild.wechsel(art)
      + (instrument ? Vollbild.instrumentKnoepfe() : '');
    if (instrument) Vollbild.instrumentBinden(leiste);
  },

  /* ---------- Anmeldung ---------- */
  kontoLeiste() {
    const ort = document.getElementById('konto-leiste');
    if (!Konto.verfuegbar()) { ort.innerHTML = ''; return; }
    if (Konto.angemeldet()) {
      ort.innerHTML = `
        <span class="konto-chip" title="Angemeldet in ${esc(Konto.daten.klasse)}">${Icons.raw('user')}<span class="konto-name">${esc(Konto.daten.name)}</span></span>
        <button type="button" id="btn-mein-qr" class="small mein-qr-knopf" aria-label="Mein Anmelde-Code" title="Dein Anmelde-Code – damit meldest du dich an einem anderen Gerät an">${Icons.raw('qr')}</button>
        <button type="button" id="btn-abmelden" class="small" title="Abmelden – wichtig auf geteilten iPads">Abmelden</button>`;
      document.getElementById('btn-abmelden').addEventListener('click', () => this.abmelden());
      document.getElementById('btn-mein-qr').addEventListener('click', () => this.meinQr());
    } else {
      ort.innerHTML = `<a class="knopf small" href="#/anmelden">${Icons.raw('user')}Anmelden</a>`;
    }
  },

  abmelden() {
    Konto.abmelden();
    Fortschritt.laden();
    this.kontoLeiste();
    location.hash = '#/anmelden';
    this.route();
  },

  /* Der Server kennt die Anmeldung nicht mehr (abgelaufen, Konto gelöscht) */
  abgemeldet(grund) {
    Fortschritt.laden();
    this.kontoLeiste();
    if (!this.runde) { location.hash = '#/anmelden'; this.route(); }
    const hinweis = document.getElementById('anmelde-fehler');
    if (hinweis) hinweis.textContent = `${grund}. Bitte melde dich neu an.`;
  },

  zeigeAnmeldung(linkName, linkPasswort) {
    this.el.innerHTML = `
      <section class="card anmeldung">
        <span class="spiel-icon gross" style="--farbe:var(--accent)">${Icons.raw('user')}</span>
        <h2>Anmelden</h2>
        <div class="regel">
          <p><strong>Am schnellsten:</strong> deinen QR-Code am Beamer mit der iPad-Kamera scannen.</p>
          <p><strong>Oder:</strong> Benutzername und Passwort von deinem Kärtchen eintippen.
             Groß/klein ist egal.</p>
        </div>
        <form id="anmelde-form" autocomplete="off">
          <label>Benutzername
            <input type="text" id="a-name" maxlength="45" required autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. PandaGeige42"></label>
          <label>Passwort
            <span class="pw-feld">
              <input type="password" id="a-pw" maxlength="30" required autocapitalize="none" autocorrect="off" spellcheck="false">
              <button type="button" class="pw-auge" id="a-pw-auge" aria-label="Passwort zeigen" title="Passwort zeigen" aria-pressed="false">${Icons.raw('auge')}</button>
            </span></label>
          <p class="fehler" id="anmelde-fehler" aria-live="polite"></p>
          <button type="submit" class="primary">Los geht's</button>
        </form>
        <a class="gast-link" href="#/">Ohne Anmeldung spielen</a>
      </section>`;
    const form = document.getElementById('anmelde-form');
    const fehler = document.getElementById('anmelde-fehler');
    document.getElementById('a-name').focus();
    // Auge: Passwort zeigen oder wieder verstecken
    const pw = document.getElementById('a-pw'), auge = document.getElementById('a-pw-auge');
    auge.addEventListener('click', () => {
      const zeigen = pw.type === 'password';
      pw.type = zeigen ? 'text' : 'password';
      auge.innerHTML = Icons.raw(zeigen ? 'augeZu' : 'auge');
      auge.setAttribute('aria-pressed', String(zeigen));
      auge.title = zeigen ? 'Passwort verstecken' : 'Passwort zeigen';
      auge.setAttribute('aria-label', auge.title);
      pw.focus();
    });
    // Name und Passwort sofort aus der Adresse nehmen, damit das Passwort nicht im Verlauf bleibt
    if (linkName) history.replaceState(null, '', location.pathname + location.search + '#/anmelden');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const knopf = form.querySelector('button[type=submit]');   // nicht das Auge, das steht davor
      knopf.disabled = true;
      fehler.textContent = '';
      try {
        const d = await Konto.anmelden(document.getElementById('a-name').value, document.getElementById('a-pw').value);
        Fortschritt.laden();
        Fortschritt.zusammenfuehren(d.fortschritt);
        Fortschritt.besteSetzen(d.beste3);
        this.kontoLeiste();
        this.willkommen = Object.keys(d.fortschritt).length ? 'zurueck' : 'neu';
        if (location.hash === '#/') this.route();
        else location.hash = '#/';
        // Aufgaben mit Frist holen; die Startseite zeigt sie dann (die Anmeldung schickt sie nicht mit)
        Konto.abgleichen().then(() => { if (!this.runde && this.art !== 'anmelden' && (location.hash || '#/') === '#/') this.zeigeStart(); });
      } catch (err) {
        fehler.textContent = err.status ? err.message : 'Keine Verbindung zum Server. Bist du im Internet?';
        knopf.disabled = false;
      }
    });
    if (linkName && linkPasswort) {
      document.getElementById('a-name').value = linkName;
      document.getElementById('a-pw').value = linkPasswort;
      form.requestSubmit();
    }
  },

  /* ---------- Startseite ---------- */
  /* Beschreibungen auf den Spielkarten: standardmäßig versteckt, ein i über allen Spielen blendet sie ein */
  beschreibungen() { try { return localStorage.getItem('musiktrainer-beschreibungen') === 'an'; } catch { return false; } },
  beschreibungenBinden() {
    const k = document.getElementById('btn-beschreibungen');
    const alle = this.el.querySelector('.spiele-alle');
    if (!k || !alle) return;
    const zeigen = an => {
      alle.classList.toggle('ohne-texte', !an);
      k.setAttribute('aria-pressed', String(an));
      k.title = an ? 'Beschreibungen ausblenden' : 'Beschreibungen der Spiele zeigen';
      k.setAttribute('aria-label', k.title);
    };
    zeigen(this.beschreibungen());
    k.addEventListener('click', () => {
      const an = !this.beschreibungen();
      try { localStorage.setItem('musiktrainer-beschreibungen', an ? 'an' : 'aus'); } catch { /* privat */ }
      zeigen(an);
    });
  },

  /* Sterne im Katalog (Karten und Kategorien): standardmäßig AUS (Tom, v198), der Stern-Knopf links vom i blendet sie aus.
     Im Lernpfad bleiben sie immer sichtbar (dort schalten 4 Sterne das nächste Level frei). */
  sterneZeigen() { try { return localStorage.getItem('musiktrainer-sterne') === 'an'; } catch { return false; } },
  sterneBinden() {
    const k = document.getElementById('btn-sterne');
    const alle = this.el.querySelector('.spiele-alle');
    if (!k || !alle) return;
    const zeigen = an => {
      alle.classList.toggle('ohne-sterne', !an);
      k.setAttribute('aria-pressed', String(an));
      k.title = an ? 'Sterne ausblenden' : 'Sterne zeigen';
      k.setAttribute('aria-label', k.title);
    };
    zeigen(this.sterneZeigen());
    k.addEventListener('click', () => {
      const an = !this.sterneZeigen();
      try { localStorage.setItem('musiktrainer-sterne', an ? 'an' : 'aus'); } catch { /* privat */ }
      zeigen(an);
    });
  },

  /* Sterne einer Kategorie: ihre Spiele, dazu die Seiten mit eigenen Sternen (Prüfungen bei Rhythmus, Trainer bei Drums) */
  /* Saison: Weihnachtliches (saison: 'weihnachten') erscheint nur von November bis Januar auf der
     Startseite und zählt nur dann bei den Sternen mit. Neue Weihnachtsspiele und -songs einfach so markieren. */
  SAISON_MONATE: { weihnachten: [10, 11, 0] },   // getMonth(): 0 = Januar
  saisonAktiv(saison) { return !saison || (this.SAISON_MONATE[saison] || []).includes(new Date().getMonth()); },
  spiele() { return SPIELE.filter(s => this.saisonAktiv(s.saison)); },
  /* Lieder der Kategorie Piano (eigene Seite #/klavierpruefung/<id>) */
  klavierLieder() {
    return [
      { id: 'in-the-end', titel: 'In the End', farbe: '#e07b2e', text: 'Das Intro auf dem Klavier – rechte und linke Hand, Schritt für Schritt oder im Tempo.' },
      { id: 'jingle-bells', titel: 'Jingle Bells', farbe: '#ef4444', saison: 'weihnachten', text: 'Mein erster Song: die Melodie mit den Tasten 1–5, die Begleitung spielt mit.' },
      { id: 'yellow-submarine', titel: 'Yellow Submarine', farbe: '#facc15', text: 'Strophe und Refrain mit zwei Handlagen – C-Lage und D-Lage wie im Unterricht.' },
      { id: 'last-christmas', titel: 'Last Christmas', farbe: '#dc2626', saison: 'weihnachten', text: 'Der Refrain in C-Dur mit drei Handlagen, die Akkorde spielen mit.' },
      { id: 'leise-rieselt', titel: 'Leise rieselt der Schnee', farbe: '#7dd3fc', saison: 'weihnachten', text: 'Weihnachtslied im 6/8-Takt mit F-Lage und C-Lage, die Begleitung spielt mit.' },
    ].filter(l => this.saisonAktiv(l.saison));
  },

  bereichSterne(b) {
    const spiele = this.spiele().filter(s => s.bereich === b);
    let hat = spiele.reduce((n, sp) => n + Fortschritt.sterneVon(sp), 0);
    let von = spiele.reduce((n, sp) => n + sp.stufen.length * Bewertung.MAX, 0);
    if (b === 'Rhythmus') { hat += Pruefungsseite.sterneSumme(); von += 60; }
    if (b === 'Piano') this.klavierLieder().forEach(l => { hat += Klavierpruefung.sterneSumme(l.id); von += Klavierpruefung.sterneMax(l.id); });
    if (b === 'Drums') {
      hat += Drumgrooves.sterneSumme() + Drumgrooves.sterneSumme('part2') + Drumgrooves.sterneSumme('fill');
      von += 30 + 30 + 48;
      if (Konto.angemeldet()) { hat += Drumgrooves.sterneSumme('eob'); von += 24; }
    }
    return `<span class="bereich-sterne" title="${hat} von ${von} Sternen in ${esc(b)}">${Icons.raw('star')}${hat} / ${von}</span>`;
  },

  spielKarte(s) {
    return `
            <a class="card spiel-karte" href="#/spiel/${s.id}" style="--farbe:${s.farbe}">
              <span class="spiel-icon">${Icons.raw(s.icon)}</span>
              <span class="spiel-titel">${s.titel}</span>
              <span class="hint">${s.text}</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Fortschritt.sterneVon(s)} / ${s.stufen.length * Bewertung.MAX}</span>
            </a>`;
  },

  /* Kategorie „Drums“: Unterkategorien mit je einem Trainer (eigene Seite) und den Spielen dazu */
  drumsKarten() {
    const unter = [
      { name: 'Drumgrooves', info: 'Grooves und Fills mit Hi-Hat, Snare, Bassdrum und Toms.', trainer: `
            <a class="card spiel-karte" href="#/drumgrooves" style="--farbe:#fb923c">
              <span class="spiel-icon">${Icons.raw('drum')}</span>
              <span class="spiel-titel">Drumgrooves</span>
              <span class="hint">Die fünf Grooves auf den Pads oder am Drumset mitspielen – Schritt für Schritt aufgebaut.</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Drumgrooves.sterneSumme()} / 30</span>
            </a>
            <a class="card spiel-karte" href="#/drumgrooves2" style="--farbe:#f472b6">
              <span class="spiel-icon">${Icons.raw('drum')}</span>
              <span class="spiel-titel">Drumgrooves Part II</span>
              <span class="hint">Fünf Level mit mehr Bassdrum – Level 5 mit zwei Takten.</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Drumgrooves.sterneSumme('part2')} / 30</span>
            </a>
            <a class="card spiel-karte" href="#/groovefill" style="--farbe:#818cf8">
              <span class="spiel-icon">${Icons.raw('drum')}</span>
              <span class="spiel-titel">Groove + Fill</span>
              <span class="hint">1 Takt Groove, 1 Takt Fill auf Snare und Toms – insgesamt 4×. Fills in Vierteln und Achteln.</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Drumgrooves.sterneSumme('fill')} / 48</span>
            </a>` },
    ];
    // Songs aus dem Unterricht nur für angemeldete Schülerinnen und Schüler (Tom, 15.12.2026)
    if (Konto.angemeldet()) unter.push({ name: 'Songs', info: 'Drumstimmen aus Songs im Unterricht – nur mit Anmeldung.', trainer: `
            <a class="card spiel-karte" href="#/endofbeginning" style="--farbe:#4f5bd5">
              <span class="spiel-icon">${Icons.raw('drum')}</span>
              <span class="spiel-titel">End of Beginning</span>
              <span class="hint">Die Drumstimme von Djo aus dem Tiny-Band-Projekt mitspielen – vom Groove bis zum ganzen Song.</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Drumgrooves.sterneSumme('eob')} / 24</span>
            </a>` });
    // Nur eine Untergruppe: keine eigene Überschrift „Drumgrooves“ (Tom, v201)
    return unter.map(u => `${unter.length > 1 ? `
        <h4 class="drums-unter">${u.name}</h4>` : ''}
        <div class="spiele-raster${u.name === 'Songs' ? ' wenige' : ''}">${u.trainer}
          ${this.spiele().filter(s => s.bereich === 'Drums' && s.unter === u.name).map(s => this.spielKarte(s)).join('')}
        </div>`).join('');
  },

  /* Eigene Handschrift (Tom, v216): ein Wort als durchgehender, selbst gezeichneter Strich im Glas-Look
     (weicher Schein, Strich im Farbverlauf, heller Lichtreflex). Mit .malen zieht der „Stift“ den Strich nach.
     „willkommen“: Gruß auf der Startseite, einmal pro Seitenaufruf; der i-Punkt ist das letzte Stück des Pfads.
     Weitere Wörter: Pfad in HANDSCHRIFT ergänzen (x-Höhe y 30–60, Oberlänge bis 0, Unterlänge bis ~88). */
  HANDSCHRIFT: {
    willkommen: { box: '-16 -4 352 72', d: `M-10 58 C-9 46 -2 31 8 33 C13 34 12 44 12 48 C12 54 14 60 19 60 C25 60 27 50 28 36 C28 50 30 60 36 60 C43 60 46 48 46 38 C46 34 48 33 52 35
      C55 37 57 34 58 31 C57 40 55 50 56 56 C57 61 62 60 67 53
      C74 42 83 22 81 9 C79 1 71 4 71 17 C71 32 71 50 75 57 C77 61 83 60 88 53
      C95 42 104 22 102 9 C100 1 92 4 92 17 C92 32 92 50 96 57 C98 61 104 60 109 53
      C116 42 125 22 123 9 C121 1 113 4 113 17 C113 33 112 48 112 60 C114 46 122 34 128 37 C133 40 127 47 117 46 C124 48 126 60 134 58 C137 57 139 55 141 51
      C143 40 152 32 158 33 C150 30 140 40 142 52 C144 62 158 60 160 48 C161 40 158 33 158 33 C160 36 166 36 170 34
      C172 40 172 50 171 60 C172 44 176 32 182 32 C188 32 188 44 187 60 C188 44 192 32 198 32 C204 32 204 44 203 56 C203 60 207 61 211 55
      C214 48 216 40 216 34 C216 44 216 52 215 60 C216 44 220 32 226 32 C232 32 232 44 231 60 C232 44 236 32 242 32 C248 32 248 44 247 56 C247 60 251 61 255 56
      C262 52 272 46 271 39 C270 33 260 33 259 44 C258 54 264 61 272 59 C276 58 279 55 281 51
      C284 46 285 40 285 34 C285 44 285 52 284 60 C285 44 289 32 295 32 C301 32 301 44 300 56 C300 61 306 63 314 56 C323 48 330 36 324 27 M58.6 20.4 C59.6 19.2 61 18.2 62.6 17.6` },
  },
  handschrift(wort, klasse, malen) {
    const { box, d } = this.HANDSCHRIFT[wort];
    const farbe = `hs-${wort}`;
    const strich = cls => `<path class="${cls}" pathLength="1" d="${d}"${cls === 'hs-licht' ? '' : ` stroke="url(#${farbe})"`}/>`;
    return `<svg class="handschrift ${klasse}${malen ? ' malen' : ''}" viewBox="${box}" aria-hidden="true">
      <defs><linearGradient id="${farbe}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${box.split(' ')[2]}" y2="0">
        <stop offset="0" class="g1"/><stop offset=".55" class="g2"/><stop offset="1" class="g3"/></linearGradient></defs>
      <g transform="translate(10 0) skewX(-13)">${strich('hs-schein')}${strich('hs-strich')}${strich('hs-licht')}</g></svg>`;
  },

  zeigeStart() {
    // Die Rhythmus-Prüfung (Sterne sammeln, eigene Seite) zählt mit – sonst wäre ihre Kachel größer als „gesamt“
    const lieder = this.klavierLieder();
    const gesamt = this.spiele().reduce((s, sp) => s + Fortschritt.sterneVon(sp), 0) + Pruefungsseite.sterneSumme() + lieder.reduce((n, l) => n + Klavierpruefung.sterneSumme(l.id), 0) + Drumgrooves.sterneSumme() + Drumgrooves.sterneSumme('fill') + Drumgrooves.sterneSumme('part2') + (Konto.angemeldet() ? Drumgrooves.sterneSumme('eob') : 0);
    const moeglich = this.spiele().reduce((s, sp) => s + sp.stufen.length * Bewertung.MAX, 0) + 60 + lieder.reduce((n, l) => n + Klavierpruefung.sterneMax(l.id), 0) + 30 + 48 + 30;
    // Piano hat (noch) keine Spiele in SPIELE, nur eigene Seiten – steht hinter Drums
    const bereiche = [...new Set([...this.spiele().map(s => s.bereich), 'Piano'])];
    const konto = Konto.angemeldet() ? Konto.daten : null;
    const name = konto ? konto.name : '';   // Gäste ohne Namensfeld (Tom, v200)
    const willkommen = this.willkommen;
    const malen = !this.gegruesst;   // „willkommen“ wird nur beim ersten Öffnen der Seite geschrieben
    this.gegruesst = true;
    this.willkommen = null;
    const pfad = Lernpfad.an();
    this.el.innerHTML = `
      <section class="card held">
        <div>
          <h2 class="held-titel"><span class="sr-only">Willkommen</span>${this.handschrift('willkommen', 'gruss', malen)}<span>${name ? `${willkommen === 'zurueck' ? 'zurück, ' : ''}${esc(name)}!` : 'beim music-trainer!'}</span></h2>
          <p class="hint held-text">Trainiere Gehör, Noten und Rhythmus – pro Runde bis zu sechs Sterne, sechs Sterne sind eine 1.</p>
          ${konto ? ''   // angemeldet: Name steht schon im Gruß (Tom, v221)
          : `<div class="gast-zeile">
              ${Konto.verfuegbar() ? `<a class="knopf primary" href="#/anmelden">Anmelden</a>` : ''}
              <button type="button" class="beamer-qr-knopf" id="btn-beamer-qr" aria-label="QR-Code am Beamer zeigen" title="QR-Code am Beamer – die Klasse scannt und spielt ohne Anmeldung">${Icons.raw('qr')}</button>
            </div>`}
        </div>
        <div class="gesamt">
          <div class="gesamt-zahl">${Icons.raw('star')}${gesamt}</div>
          <div class="hint">von ${moeglich} Sternen</div>
          <div class="bahn"><div class="balken" style="width:${gesamt / moeglich * 100}%"></div></div>
        </div>
      </section>
      ${konto ? Pruefen.startKarte() + this.meineAufgaben() + this.meineNote() : ''}
      <div class="spiele-kopf">
        ${pfad ? '' : `<button type="button" class="kp-i sterne-knopf" id="btn-sterne" aria-pressed="false" title="Sterne zeigen" aria-label="Sterne zeigen">${Icons.raw('star')}</button>
        <button type="button" class="kp-i" id="btn-beschreibungen" aria-pressed="false" title="Beschreibungen der Spiele zeigen" aria-label="Beschreibungen der Spiele zeigen">i</button>`}
        <div class="ansicht-wahl" role="group" aria-label="Ansicht">
          <button type="button" data-ansicht="pfad" aria-pressed="${pfad}" title="Lernpfad: Kategorie wählen und ein Level nach dem anderen spielen">Lernpfad</button>
          <button type="button" data-ansicht="frei" aria-pressed="${!pfad}" title="Freie Wahl: alle Spiele zum freien Auswählen">Freie Wahl</button>
        </div>
      </div>
      ${pfad ? '' : Weihnachten.startKarten() + this.kategorienLeiste(bereiche)}
      ${pfad ? `<h2 class="bereich-titel">Wähle eine Kategorie</h2>${Lernpfad.kacheln()}` : `
      <div class="spiele-alle${this.beschreibungen() ? '' : ' ohne-texte'}${this.sterneZeigen() ? '' : ' ohne-sterne'}">
      ${bereiche.map(b => `<section class="bereich-block" id="${this.katId(b)}" style="--farbe:${Lernpfad.schritte(b)[0]?.farbe || 'var(--accent)'}">
        <h2 class="bereich-titel">${b}${this.bereichSterne(b)}${typeof BEREICH_INFO !== 'undefined' && BEREICH_INFO[b] ? `<span class="bereich-info">${BEREICH_INFO[b]}</span>` : ''}</h2>
        ${b === 'Drums' ? this.drumsKarten() : b === 'Piano' ? `<div class="spiele-raster">${lieder.map(l => `
            <a class="card spiel-karte" href="#/klavierpruefung/${l.id}" style="--farbe:${l.farbe}">
              <span class="spiel-icon">${Icons.raw('piano')}</span>
              <span class="spiel-titel">${l.titel}</span>
              <span class="hint">${l.text}</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Klavierpruefung.sterneSumme(l.id)} / ${Klavierpruefung.sterneMax(l.id)}</span>
            </a>`).join('')}</div>` : `<div class="spiele-raster">
          ${this.spiele().filter(s => s.bereich === b).map(s => this.spielKarte(s)).join('')}
          ${b === 'Rhythmus' ? `
            <a class="card spiel-karte" href="#/pruefung" style="--farbe:#5eead4">
              <span class="spiel-icon">${Icons.raw('drum')}</span>
              <span class="spiel-titel">Prüfungen</span>
              <span class="hint">Rhythmus-Zeilen auf den Pads – Klasse 5 und 6.</span>
              <span class="spiel-sterne">${Icons.raw('star')} ${Pruefungsseite.sterneSumme()} / 60</span>
            </a>` : ''}
        </div>`}</section>`).join('')}
      ${ZuZweit.abschnitt()}
      </div>`}`;
    this.beschreibungenBinden();
    this.sterneBinden();
    this.kategorienBinden();
    Weihnachten.schnee();
    // Ansicht: [Lernpfad | Freie Wahl] – zwei gleich breite Knöpfe, nichts springt (Tom, v203)
    this.el.querySelectorAll('.ansicht-wahl button').forEach(k => k.addEventListener('click', () => {
      const pfadAn = k.dataset.ansicht === 'pfad';
      if (pfadAn !== Lernpfad.an()) { Lernpfad.setzen(pfadAn); this.zeigeStart(); }
    }));
    document.getElementById('btn-beamer-qr')?.addEventListener('click', () => this.beamerQr());
    this.aufgabenBinden();
  },

  /* Leiste mit allen Kategorien über den Spielen (Lernpfad und Katalog): Antippen scrollt zur Kategorie
     und lässt sie kurz aufleuchten. Klebt beim Scrollen unter der oberen Leiste (--topbar-hoehe). */
  katId(b) { return b === ZuZweit.NAME ? 'kat-zu-zweit' : `kat-${Lernpfad.bereiche().indexOf(b)}`; },
  /* Eigenes Symbol je Kategorie (Leiste und Lernpfad-Kacheln): Schlüssel und ♯ aus der Notenschrift
     (fonts/noto-music-noten.woff2 hat genau diese Zeichen), sonst aus icons.js. Kurzname für die Leiste. */
  KATEGORIEN: {
    'Stammtöne': { zeichen: '<i class="z-violin">\u{1D11E}</i>' },
    'Vorzeichen': { zeichen: '<i class="z-kreuz">\u266F</i>' },
    'Bassschlüssel': { zeichen: '<i class="z-bass">\u{1D122}</i>', kurz: 'Bass' },
    'Bassschlüssel Vorzeichen': { zeichen: '<i class="z-bass">\u{1D122}</i><i class="z-kreuz klein">\u266F</i>', kurz: 'Bass ♯♭' },
    'Klaviersystem': { zeichen: '<i class="z-violin">\u{1D11E}</i><i class="z-bass">\u{1D122}</i>' },
    'Oktavlagen': { icon: 'stairs' },
    'Hören': { icon: 'ear' },
    'Rhythmus': { icon: 'metronom' },
    'Drums': { icon: 'drumset' },
    'Piano': { icon: 'piano' },
  },
  katSymbol(b) {
    const k = this.KATEGORIEN[b] || { icon: Lernpfad.schritte(b)[0]?.icon || 'music' };
    return k.zeichen ? `<span class="kat-zeichen" aria-hidden="true">${k.zeichen}</span>` : Icons.raw(k.icon);
  },
  /* Kategorie-Leiste als Filter (Test seit 3.12.2026, Katalog und Lernpfad gleich): „Alle“ oder genau eine
     Kategorie; darunter wechselt nur der Inhalt, über der Leiste bewegt sich nichts. Nochmal auf die gewählte
     tippen = „Alle“. Die Wahl merkt sich das Gerät (`musiktrainer-kat-filter`, Name der Kategorie). */
  katFilter() {
    let f = '';
    try { f = localStorage.getItem('musiktrainer-kat-filter') || ''; } catch { /* privat */ }
    return Lernpfad.bereiche().includes(f) || f === ZuZweit.NAME ? f : '';
  },
  kategorienLeiste(bereiche) {
    const gewaehlt = this.katFilter();
    const chip = (ziel, farbe, symbol, name, titel) => `<button type="button" class="kat-chip" data-ziel="${esc(ziel)}" style="--farbe:${farbe}" title="${esc(titel)}" aria-pressed="${gewaehlt === ziel || (ziel === 'alle' && !gewaehlt)}">
        ${symbol}<span>${esc(name)}</span></button>`;
    return `<nav class="kat-leiste" aria-label="Kategorien">${chip('alle', 'var(--accent)', Icons.raw('liste'), 'Alle', 'Alle Kategorien zeigen')}${bereiche.map(b => {
      const erstes = Lernpfad.schritte(b)[0];
      return erstes ? chip(b, erstes.farbe, this.katSymbol(b), this.KATEGORIEN[b]?.kurz || b, b) : '';
    }).join('')}${chip(ZuZweit.NAME, ZuZweit.FARBE, Icons.raw('zwei'), ZuZweit.NAME, 'Spaßspiele für ein oder zwei Kinder an einem Gerät')}</nav>`;
  },
  /* Katalog: Abschnitte, Lernpfad: Kacheln – beide mit id = katId */
  katFiltern(f) {
    this.el.querySelectorAll('.bereich-block, .pfad-kachel').forEach(s => { s.hidden = !!f && s.id !== this.katId(f); });
  },
  kategorienBinden() {
    const leiste = this.el.querySelector('.kat-leiste');
    if (!leiste) return;
    this.katFiltern(this.katFilter());
    leiste.querySelectorAll('.kat-chip').forEach(k => k.addEventListener('click', () => {
      const f = k.dataset.ziel === 'alle' || k.dataset.ziel === this.katFilter() ? '' : k.dataset.ziel;
      try { localStorage.setItem('musiktrainer-kat-filter', f); } catch { /* privat */ }
      leiste.querySelectorAll('.kat-chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.ziel === (f || 'alle'))));
      this.katFiltern(f);
      // Stand man schon tiefer: an den Anfang des Inhalts direkt unter die klebende Leiste – ohne Gleiten
      const inhalt = this.el.querySelector('.spiele-alle, .pfad-bereiche');
      const kopf = document.querySelector('.topbar').getBoundingClientRect().height;
      const start = inhalt.getBoundingClientRect().top + scrollY - kopf - leiste.offsetHeight - 12;
      if (scrollY > start) window.scrollTo(0, start);
    }));
  },

  /* QR-Code am Beamer: die Klasse scannt und spielt ohne Anmeldung. Die QR-Bibliothek
     liegt im Projekt (js/vendor, wie im School-Tool) und wird erst beim ersten Öffnen geladen. */
  OEFFENTLICH: 'https://greenboy87.github.io/music-trainer/',
  KURZ: 'is.gd/rsamusik',
  qrLaden() {
    if (window.QRCode) return Promise.resolve();
    return this.qrLaedt ||= new Promise((ok, fehler) => {
      const sk = document.createElement('script');
      sk.src = 'js/vendor/qrcode.min.js';
      sk.onload = ok;
      sk.onerror = fehler;
      document.head.appendChild(sk);
    });
  },

  async beamerQr() {
    document.querySelector('.beamer-qr')?.remove();
    const ebene = document.createElement('div');
    ebene.className = 'beamer-qr';
    ebene.setAttribute('role', 'dialog');
    ebene.setAttribute('aria-label', 'QR-Code zum music-trainer');
    ebene.innerHTML = `
      <button type="button" class="beamer-qr-zu" aria-label="Schließen (Esc)" title="Schließen (Esc)">${Icons.raw('x')}</button>
      <button type="button" class="beamer-qr-voll"${Vollbild.moeglich() ? '' : ' hidden'}></button>
      <h2>${Icons.raw('music')}music-trainer</h2>
      <p>QR-Code scannen oder die Adresse eintippen – und los. Eine Anmeldung brauchst du nicht.</p>
      <div class="beamer-qr-bild"></div>
      <div class="beamer-qr-adresse">${this.KURZ}</div>`;
    document.body.appendChild(ebene);
    document.body.classList.add('hat-vollbild');
    // Vollbild-Knopf (Tom, v218): echtes Vollbild ohne Adress- und Tableiste, z. B. am Beamer.
    // Wer es hier eingeschaltet hat, verlässt es beim Schließen wieder; war die Seite schon im Vollbild, bleibt sie es.
    const voll = ebene.querySelector('.beamer-qr-voll');
    let selbstAn = false;
    const vollZeigen = () => {
      const an = !!Vollbild.echt();
      voll.innerHTML = Icons.raw(an ? 'shrink' : 'expand');
      voll.title = an ? 'Vollbild beenden' : 'Vollbild';
      voll.setAttribute('aria-label', voll.title);
      voll.setAttribute('aria-pressed', String(an));
    };
    vollZeigen();
    voll.addEventListener('click', () => {
      if (Vollbild.echt()) { Vollbild.raus(); selbstAn = false; } else { Vollbild.rein(); selbstAn = true; }
    });
    document.addEventListener('fullscreenchange', vollZeigen);
    document.addEventListener('webkitfullscreenchange', vollZeigen);
    const zu = () => {
      ebene.remove(); document.body.classList.remove('hat-vollbild'); document.removeEventListener('keydown', esc);
      document.removeEventListener('fullscreenchange', vollZeigen);
      document.removeEventListener('webkitfullscreenchange', vollZeigen);
      if (selbstAn) Vollbild.raus();
    };
    const esc = e => { if (e.key === 'Escape') zu(); };
    document.addEventListener('keydown', esc);
    ebene.querySelector('.beamer-qr-zu').addEventListener('click', zu);
    this.beimAufraeumen(zu);
    try {
      await this.qrLaden();
      new QRCode(ebene.querySelector('.beamer-qr-bild'), { text: this.OEFFENTLICH, width: 720, height: 720, correctLevel: QRCode.CorrectLevel.M });
    } catch {
      ebene.querySelector('.beamer-qr-bild').textContent = 'Der QR-Code konnte nicht geladen werden – die Adresse unten geht trotzdem.';
    }
  },

  /* „Dein Anmelde-Code“ (Tom, 12.2026): QR mit Benutzername und Passwort, z. B. am Schul-iPad abfotografieren
     und zu Hause am Handy scannen. Zum Screenshotten oder Drucken. Wer vor dieser Version angemeldet war,
     hat kein Passwort auf dem Gerät – der muss sich einmal neu anmelden. */
  async meinQr() {
    document.querySelector('.mein-qr')?.remove();
    const z = Konto.daten?.zugang;
    const ebene = document.createElement('div');
    ebene.className = 'mein-qr';
    ebene.setAttribute('role', 'dialog');
    ebene.setAttribute('aria-label', 'Dein Anmelde-Code');
    ebene.innerHTML = `<div class="mein-qr-karte">
      <h2>greenboys music-trainer</h2>
      ${z ? `<div class="mein-qr-bild"></div>
      <div class="mein-qr-zeilen">
        <div><span>Adresse</span><b>${esc(this.KURZ)}</b></div>
        <div><span>Benutzername</span><b>${esc(z.u)}</b></div>
        <div><span>Passwort</span><b>${esc(z.p)}</b></div>
      </div>
      <div class="mein-qr-hinweis">${Icons.raw('schloss')}<span>Nur für dich. Wer den Code scannt, ist als du angemeldet.</span></div>`
      : `<p>Melde dich einmal ab und wieder an – dann steht hier dein Code.</p>`}
      <div class="mein-qr-knoepfe">
        ${z ? `<button type="button" class="primary" data-q="drucken">${Icons.raw('drucker')}Drucken</button>` : ''}
        <button type="button" data-q="zu">${Icons.raw('x')}Schließen</button>
      </div></div>
      ${z ? `<div class="mein-qr-druck" aria-hidden="true">
        <div class="mqd-logo"><b>music-trainer</b><i>by greenboy</i></div>
        <div class="mqd-qr"></div>
        <div class="mqd-name">${esc(Konto.daten.klasse || '')}</div>
        <div class="mqd-daten">
          <div><span>Benutzer</span><b>${esc(z.u)}</b></div>
          <div><span>Passwort</span><b>${esc(z.p)}</b></div>
        </div>
        <div class="mqd-adresse">${esc(this.KURZ)}</div>
      </div>` : ''}`;
    document.body.appendChild(ebene);
    document.body.classList.add('mein-qr-offen');
    const zu = () => { ebene.remove(); document.body.classList.remove('mein-qr-offen'); document.removeEventListener('keydown', taste); };
    const taste = e => { if (e.key === 'Escape') zu(); };
    document.addEventListener('keydown', taste);
    ebene.addEventListener('click', e => {
      if (e.target === ebene || e.target.closest('[data-q="zu"]')) zu();
      else if (e.target.closest('[data-q="drucken"]')) window.print();
    });
    this.beimAufraeumen(zu);
    if (!z) return;
    try {
      await this.qrLaden();
      const link = `${this.OEFFENTLICH}#/anmelden?u=${encodeURIComponent(z.u)}&p=${encodeURIComponent(z.p)}`;
      new QRCode(ebene.querySelector('.mein-qr-bild'), { text: link, width: 480, height: 480, correctLevel: QRCode.CorrectLevel.M });
      // Druckfassung wie die Schülerkärtchen aus dem School-Tool (Entwurf A2)
      new QRCode(ebene.querySelector('.mqd-qr'), { text: link, width: 400, height: 400, correctLevel: QRCode.CorrectLevel.M });
    } catch {
      ebene.querySelector('.mein-qr-bild').textContent = 'Der QR-Code konnte nicht geladen werden – Benutzername und Passwort unten gehen trotzdem.';
    }
  },

  /* „Deine Aufgaben“ (Tom, 12.2026): Aufgaben mit Frist, die die Lehrkraft im School-Tool stellt – Spiel, Stufe,
     wie viele Sterne, bis wann. Antippen startet genau diese Stufe. Offene zuerst (nach Frist), dann erledigte.
     Aufgaben, deren Frist mehr als 14 Tage vorbei ist, verschwinden. */
  meineAufgaben() {
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const tagAus = bis => { const [j, m, t] = bis.split('-').map(Number); return new Date(j, m - 1, t); };
    const liste = (Konto.daten?.aufgaben || []).map(a => {
      const tage = Math.round((tagAus(a.bis) - heute) / 86400000);
      // Auswahl aus mehreren Stufen: die Stufen, die es gibt; Antippen startet die erste noch nicht geschaffte
      if (a.liste) {
        const teile = a.liste.map(w => { const [id, st] = w.split('|'); const sp = this.spiele().find(s => s.id === id); return sp?.stufen[+st] ? { w, spiel: sp, stufe: +st } : null; }).filter(Boolean);
        if (!teile.length) return null;
        const geschafft = teile.filter(t => (a.geschafft || []).includes(t.w)).length;
        const naechste = teile.find(t => !(a.geschafft || []).includes(t.w)) || teile[0];
        return { ...a, teile, geschafftN: geschafft, spiel: naechste.spiel, stufe: naechste.stufe, tage };
      }
      const spiel = this.spiele().find(s => s.id === a.spiel);
      if (!spiel?.stufen[a.stufe]) return null;
      return { ...a, spiel, tage };
    }).filter(a => a && a.tage >= -14)
      .sort((x, y) => !!x.erledigt - !!y.erledigt || x.tage - y.tage);
    if (!liste.length) return '';
    this.aufgabenListe = liste;
    const offen = liste.filter(a => !a.erledigt).length;
    const datum = a => tagAus(a.bis).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
    const frist = a => (a.erledigt ? 'erledigt'
      : a.tage < 0 ? `Frist vorbei<br>${datum(a)}`
        : a.tage === 0 ? 'bis heute' : a.tage === 1 ? 'bis morgen' : `bis ${datum(a)}`);
    const art = a => (a.erledigt ? ' erledigt' : a.tage < 0 ? ' vorbei' : a.tage <= 2 ? ' bald' : '');
    return `
      <section class="card meine-aufgaben">
        <h2>${Icons.raw('target')}Deine Aufgaben</h2>
        <p class="hint">${offen ? `Noch ${offen === 1 ? 'eine Aufgabe' : `${offen} Aufgaben`} offen. Tipp drauf und spiel los!` : 'Alles erledigt – stark!'}</p>
        <ul class="aufgaben-liste">
          ${liste.map((a, i) => `<li>
            <button type="button" class="aufgabe${art(a)}" data-aufgabe="${i}">
              <span class="aufgabe-haken">${a.erledigt ? Icons.raw('check') : ''}</span>
              <span class="note-aufgabe">${a.teile ? `${esc(a.titel || 'Aufgabe')}<span class="hint">${a.geschafftN} von ${a.teile.length} Stufen geschafft · ${a.ziel ? `je mindestens ${a.ziel} ${a.ziel === 1 ? 'Stern' : 'Sterne'}` : 'je einmal spielen'}${a.erledigt ? '' : ` · weiter mit ${esc(a.spiel.titel)}, ${esc(a.spiel.stufen[a.stufe].name)}`}</span>`
                : `${esc(a.spiel.titel)}<span class="hint">${esc(a.spiel.bereich)} · ${esc(a.spiel.stufen[a.stufe].name)} · ${a.ziel ? `mindestens ${a.ziel} ${a.ziel === 1 ? 'Stern' : 'Sterne'}` : 'einmal spielen'}</span>`}</span>
              <span class="aufgabe-frist">${frist(a)}</span>
            </button></li>`).join('')}
        </ul>
      </section>`;
  },

  /* Antippen: zur Seite des Spiels (für „Stufen“ und „Nochmal“ im Ergebnis) und gleich die Stufe starten */
  aufgabenBinden() {
    this.el.querySelectorAll('[data-aufgabe]').forEach(k => k.addEventListener('click', () => {
      const a = this.aufgabenListe?.[+k.dataset.aufgabe];
      if (!a) return;
      Ton.audio();
      const ziel = '#/spiel/' + a.spiel.id;
      if (location.hash === ziel) return this.starteRunde(a.spiel, a.stufe);
      window.addEventListener('hashchange', () => this.starteRunde(a.spiel, a.stufe), { once: true });
      location.hash = ziel;
    }));
  },

  /* „Meine Note“: die Aufgaben, die die Lehrkraft für die Note ausgewählt hat.
     Dieselbe Rechnung wie im School-Tool: Note je Aufgabe = 7 − Schnitt der Sterne
     der drei besten Runden, davon der Durchschnitt; nicht Gespieltes zählt nur
     mit, wenn die Lehrkraft „zählt als 6“ gewählt hat. */
  meineNote() {
    const b = Konto.daten?.benotung;
    const aufgaben = (b?.liste || []).map(w => {
      const [id, i] = w.split('|');
      const spiel = SPIELE.find(s => s.id === id);
      const sterne = Fortschritt.schnitt3(id, +i);
      return spiel?.stufen[+i] ? { spiel, stufe: +i, top: Fortschritt.bester(id, +i).top, note: sterne ? 7 - sterne : null } : null;
    }).filter(Boolean).sort((x, y) => SPIELE.indexOf(x.spiel) - SPIELE.indexOf(y.spiel)
      || stufenReihe(x.spiel).indexOf(x.stufe) - stufenReihe(y.spiel).indexOf(y.stufe));
    if (!aufgaben.length) return '';
    const zaehlen = aufgaben.map(a => a.note ?? (b.fehltAls6 ? 6 : null)).filter(n => n !== null);
    const schnitt = zaehlen.length ? zaehlen.reduce((s, n) => s + n, 0) / zaehlen.length : null;
    const komma = x => x.toFixed(1).replace('.', ',');
    const kurz = x => komma(x).replace(',0', '');
    const offen = aufgaben.filter(a => !a.note);
    const schlechteste = aufgaben.reduce((x, a) => (a.note > (x?.note ?? 1) ? a : x), null);
    const name = a => `„${a.spiel.titel} (${a.spiel.bereich}) – ${a.spiel.stufen[a.stufe].name}“`;
    // Was eine Runde mit 6 Sternen aus der schlechtesten Aufgabe machen würde
    const mitSechs = a => {
      const top = [...(a.top || [7 - a.note]), 6].sort((x, y) => y - x).slice(0, Fortschritt.wievieleZaehlen(a.spiel.id));
      return 7 - top.reduce((s, n) => s + n, 0) / top.length;
    };
    const tipp = offen.length
      ? `Noch ${offen.length === 1 ? 'eine Aufgabe' : `${offen.length} Aufgaben`} offen${b.fehltAls6 ? ' – was du nicht spielst, zählt als 6' : ''}. Tipp drauf und spiel los!`
      : schlechteste
        ? `Am meisten bringt dir ${name(schlechteste)}: Mit einer Runde mit 6 Sternen wird aus ${kurz(schlechteste.note)} eine ${kurz(mitSechs(schlechteste))}.`
        : 'Überall eine 1 – stark!';
    return `
      <section class="card meine-note">
        <div class="meine-note-kopf">
          <div>
            <h2>${Icons.raw('star')}Meine Note</h2>
            <p class="hint">Diese ${aufgaben.length === 1 ? 'Aufgabe zählt' : `${aufgaben.length} Aufgaben zählen`} für deine Note.
              Je Aufgabe zählt der Schnitt deiner drei besten Runden – du kannst so oft üben, wie du willst.${aufgaben.some(a => a.spiel.id === 'rhythmus-pruefung-note') ? ' Bei der Rhythmus-Prüfung zählt deine beste Prüfung.' : ''}</p>
          </div>
          <div class="note-gross${schnitt ? ` n${Math.round(schnitt)}` : ''}" title="Durchschnitt deiner Aufgaben">${schnitt ? komma(schnitt) : '–'}</div>
        </div>
        <ul class="note-liste">
          ${aufgaben.map(a => `
            <li><a href="#/spiel/${a.spiel.id}">
              <span class="note-aufgabe">${esc(a.spiel.titel)}<span class="hint">${esc(a.spiel.bereich)} · ${esc(a.spiel.stufen[a.stufe].name)}</span></span>
              ${a.note ? `<span class="note-kreis n${Math.round(a.note)}${Number.isInteger(a.note) ? '' : ' dezimal'}"
                  title="Deine besten Runden: ${(a.top || [7 - a.note]).join(', ')} Sterne">${kurz(a.note)}</span>`
                : '<span class="note-kreis offen">offen</span>'}
            </a></li>`).join('')}
        </ul>
        <p class="note-tipp">${Icons.raw('next')}${tipp}</p>
      </section>`;
  },

  /* ---------- Spielseite mit Stufenwahl ---------- */
  zeigeSpiel(spiel) {
    this.el.innerHTML = `
      <a class="zurueck" href="#/">${Icons.raw('back')}Alle Spiele</a>
      <section class="card spiel-intro" style="--farbe:${spiel.farbe}">
        <span class="spiel-icon gross">${Icons.raw(spiel.icon)}</span>
        <h2>${spiel.titel}</h2>
        <p class="hint">${spiel.text}</p>
        <div class="stufen">
          ${stufenReihe(spiel).map((i, platz, reihe) => {
            const st = spiel.stufen[i];
            const b = Fortschritt.bester(spiel.id, i);
            // Stufen wie „Klasse 5 · 3“ (Rhythmus-Detektiv): vor jeder neuen Gruppe eine Überschrift mit Trennlinie
            const gruppe = n => (st.info && / · /.test(spiel.stufen[n].name) ? spiel.stufen[n].name.split(' · ')[0] : '');
            const g = gruppe(i);
            const kopf = g && (platz === 0 || gruppe(reihe[platz - 1]) !== g) ? `<h3 class="stufen-gruppe">${esc(g)}</h3>` : '';
            return `${kopf}<button type="button" class="stufe" data-stufe="${i}">
              <span class="stufe-nr">${st.info ? st.name : `Stufe ${platz + 1}`}</span>
              <span class="stufe-name">${st.info || st.name}</span>
              <span class="stufe-sterne">${sterneHtml(b.sterne)}</span>
              <span class="hint">${b.sterne ? `Beste Note ${Bewertung.note(b.sterne)} · ${b.punkte} Punkte` : spiel.zeit ? `${spiel.zeit} Sekunden` : `${Bewertung.anzahl(spiel)} Aufgaben`}</span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
    this.el.querySelectorAll('.stufe').forEach(b =>
      b.addEventListener('click', () => this.starteRunde(spiel, +b.dataset.stufe)));
  },

  /* ---------- Runde ---------- */
  starteRunde(spiel, stufeIdx) {
    this.aufraeumen();
    Ton.audio();      // im Klick entsperren – iPad spielt sonst keinen Ton
    const st = spiel.stufen[stufeIdx];
    this.el.innerHTML = `
      <div class="runde" style="--farbe:${spiel.farbe}">
        <div class="runde-kopf">
          <button type="button" class="small" id="r-abbruch">${Icons.raw('back')}Beenden</button>
          <div class="runde-titel"><strong>${spiel.titel}</strong><span class="hint">${st.info ? `${st.name} · ${st.info}` : `Stufe ${stufenReihe(spiel).indexOf(stufeIdx) + 1} · ${st.name}`}</span></div>
          <div class="runde-stand"><span id="r-stand"></span><span class="punkte" id="r-punkte">0</span></div>
        </div>
        <div class="bahn"><div class="balken" id="r-balken"></div></div>
        <section class="card aufgabe-karte">
          <p class="frage" id="r-frage"></p>
          <div class="bild" id="r-bild"></div>
          <button type="button" id="r-hoeren" class="hoeren-btn">${Icons.raw('volume')}Nochmal hören</button>
          <div id="r-eingabe"></div>
          <div class="rueckmeldung" id="r-rueck" aria-live="polite"></div>
          <button type="button" class="primary weiter-btn" id="r-weiter" hidden>Weiter${Icons.raw('next')}</button>
        </section>
      </div>`;
    this.runde = { spiel, stufeIdx, st, nr: 0, richtig: 0, punkte: 0, serie: 0, aufgabe: null, offen: false, daneben: {}, fehler: [], start: Date.now() };
    document.getElementById('r-abbruch').addEventListener('click', () => this.route());
    document.getElementById('r-hoeren').addEventListener('click', () => this.hoeren());
    document.getElementById('r-weiter').addEventListener('click', () => this.naechste());

    if (spiel.zeit) {
      const r = this.runde;
      r.ende = Date.now() + spiel.zeit * 1000;
      r.uhr = setInterval(() => this.uhrTick(), 200);
      this.uhrTick();
    }
    this.naechste();
  },

  uhrTick() {
    const r = this.runde;
    const rest = Math.max(0, r.ende - Date.now());
    // Zeitspiele: Restzeit und wie viele schon richtig sind
    document.getElementById('r-stand').innerHTML = `${Icons.raw('timer')}${Math.ceil(rest / 1000)} s<span class="r-richtig">${Icons.raw('check')}${r.richtig}</span>`;
    document.getElementById('r-balken').style.width = `${rest / (r.spiel.zeit * 10)}%`;
    if (rest <= 0) this.zeigeErgebnis();
  },

  hoeren() {
    const a = this.runde?.aufgabe;
    if (!a?.hoeren) return;
    Ton.stopp();
    const knopf = document.getElementById('r-hoeren');
    knopf.classList.add('spielt');
    const dauer = a.hoeren();
    this.spaeter(() => knopf.classList.remove('spielt'), dauer * 1000);
  },

  naechste() {
    const r = this.runde;
    if (!r) return;
    if (!r.spiel.zeit && r.nr >= Bewertung.anzahl(r.spiel)) return this.zeigeErgebnis();
    Ton.stopp();
    r.nr++;
    const a = r.spiel.aufgabe(r.st, r.aufgabe);
    r.aufgabe = a;
    r.offen = true;
    if (!r.spiel.zeit) {
      document.getElementById('r-stand').textContent = `${r.nr} / ${Bewertung.anzahl(r.spiel)}`;
      document.getElementById('r-balken').style.width = `${(r.nr - 1) * 100 / Bewertung.anzahl(r.spiel)}%`;
    }
    document.getElementById('r-frage').textContent = a.frage;
    document.getElementById('r-bild').innerHTML = a.bild || '';
    document.getElementById('r-rueck').textContent = '';
    document.getElementById('r-rueck').className = 'rueckmeldung';
    document.getElementById('r-weiter').hidden = true;
    document.getElementById('r-hoeren').hidden = !a.hoeren;

    const eingabe = document.getElementById('r-eingabe');
    eingabe.innerHTML = '';
    eingabe.className = '';
    if (a.eigen) {
      a.eigen(eingabe, ok => this.beantworte(ok, null), a);
    } else {
      eingabe.className = 'optionen' + (a.bilder ? ' bilder' : a.melodiewahl ? ' melodiewahl' : a.notenwahl ? ' notenwahl' : a.drei ? ' drei' : a.breit ? (a.lang ? ' breit lang' : ' breit') : a.optionen.length > 4 ? ' viele' : a.optionen.length <= 3 ? ' wenige' : '');
      a.optionen.forEach((o, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option';
        b.innerHTML = o;
        const kuerzel = a.tasten ? a.tasten[i].toUpperCase() : (i < 9 ? i + 1 : '');
        if (kuerzel && !a.breit && !a.bilder) b.insertAdjacentHTML('beforeend', `<kbd>${kuerzel}</kbd>`);
        b.addEventListener('click', () => this.beantworte(i === a.richtig, b));
        eingabe.appendChild(b);
      });
    }
    if (a.hoeren) this.spaeter(() => this.hoeren(), 350);
  },

  beantworte(ok, knopf) {
    const r = this.runde;
    if (!r || !r.offen) return;
    r.offen = false;
    const a = r.aufgabe;
    const optionen = [...document.querySelectorAll('#r-eingabe .option')];
    optionen.forEach(b => (b.disabled = true));
    if (knopf) knopf.classList.add(ok ? 'richtig' : 'falsch');
    if (!ok && optionen[a.richtig]) optionen[a.richtig].classList.add('richtig');
    // Notenspiele: den richtigen Namen groß unter die Note schreiben
    if (!ok && a.bild && (a.bildLoesung || a.ton)) document.getElementById('r-bild').insertAdjacentHTML('beforeend', `<div class="bild-loesung">${a.bildLoesung || Tonname.vonTon(a.ton)}</div>`);

    if (ok) {
      // Notenspiele: eine schwache Note richtig gelesen – kommt künftig wieder seltener
      if (a.ton) Schwaechen.richtig(r.st, a.ton);
      r.richtig++;
      r.serie++;
      r.punkte += 10 + (r.spiel.zeit ? 0 : Math.min(r.serie - 1, 5) * 2);
    } else {
      r.serie = 0;
      // Für den Rückblick im Ergebnis: Aufgabe, richtige Antwort, Lösungssatz, zum Anhören
      r.fehler.push({ nr: r.nr, frage: a.frage, bild: a.bild || '', richtig: a.optionen ? a.optionen[a.richtig] : '',
        loesung: a.loesung || '', hoeren: a.hoeren || null, ton: a.ton || null,
        // Noten schreiben, Note → Taste: kein Bild in der Aufgabe – dann die richtige Note zeigen
        notenbild: !a.bild && a.ton ? this.rueckblickNote(r.st, a.ton) : '' });
      // Notenspiele: falsche Töne kommen öfter wieder und stehen am Ende in der Übersicht
      (a.beiFehler?.() || []).forEach(n => { r.daneben[n] = (r.daneben[n] || 0) + 1; });
    }
    document.getElementById('r-punkte').textContent = r.punkte;

    const rueck = document.getElementById('r-rueck');
    rueck.className = 'rueckmeldung ' + (ok ? 'gut' : 'schlecht');
    rueck.innerHTML = ok
      ? `${Icons.raw('check')}${r.serie >= 3 && !r.spiel.zeit ? `Richtig! ${r.serie} in Folge` : 'Richtig!'}`
      : `${Icons.raw('x')}${a.loesung || 'Leider falsch.'}`;
    a.nachher?.();

    // Kein Klingel-Signal: es beißt sich mit dem Ton, der gerade erklingt
    if (r.spiel.zeit) {
      this.spaeter(() => this.naechste(), ok ? 250 : 1800);   // nach Fehler Zeit zum Lesen der Lösung
      return;
    }
    if (ok) this.spaeter(() => this.naechste(), a.wartezeit || (a.eigen ? 2200 : 1000));
    else {
      const w = document.getElementById('r-weiter');
      w.hidden = false;
      w.focus();
    }
  },

  taste(e) {
    const r = this.runde;
    if (!r || e.metaKey || e.ctrlKey || e.target.tagName === 'INPUT') return;
    const a = r.aufgabe;
    if (e.key === 'Enter' && !document.getElementById('r-weiter').hidden) { e.preventDefault(); return this.naechste(); }
    if (!r.offen || !a || a.eigen) return;
    if (e.code === 'Space' && a.hoeren) { e.preventDefault(); return this.hoeren(); }
    const k = e.key.toLowerCase();
    const i = a.tasten ? a.tasten.indexOf(k) : parseInt(k, 10) - 1;
    const knopf = document.querySelectorAll('#r-eingabe .option')[i];
    if (knopf) knopf.click();
  },

  /* ---------- Ergebnis ---------- */
  /* Sechs leere Sterne füllen sich nacheinander bis zur erreichten Zahl, mit
     einem aufsteigenden Ton je Stern; danach erscheint die Note. */
  /* Rückblick (Tom, 19.12.2026): die falsch beantworteten Aufgaben unter dem Ergebnis, aufklappbar
     (unter den Knöpfen – beim Aufklappen verschiebt sich oben nichts). Je Aufgabe Bild, richtige
     Antwort und Lösungssatz, dazu Anhören (die Aufgabe selbst oder die Note). Höchstens RUECKBLICK_MAX. */
  RUECKBLICK_MAX: 10,
  rueckblick(r) {
    if (!r.fehler.length) return '';
    const liste = r.fehler.slice(0, this.RUECKBLICK_MAX);
    const rest = r.fehler.length - liste.length;
    return `<details class="rueckblick">
      <summary>${Icons.raw('lupe')}Deine Fehler ansehen (${r.fehler.length})</summary>
      <ol>${liste.map((f, i) => `
        <li>
          <div class="rk-kopf"><span class="rk-nr">${f.nr}</span><span class="rk-frage">${esc(f.frage || '')}</span>
            ${f.hoeren || f.ton ? `<button type="button" class="small rk-hoeren" data-i="${i}" title="Anhören" aria-label="Anhören">${Icons.raw('volume')}</button>` : ''}</div>
          ${f.bild || f.notenbild ? `<div class="rk-bild">${f.bild || f.notenbild}</div>` : ''}
          ${f.richtig ? `<div class="rk-richtig"><span>Richtig:</span><span class="rk-antwort">${f.richtig}</span></div>` : ''}
          ${this.rueckblickSatz(f.loesung) ? `<p class="rk-loesung">${this.rueckblickSatz(f.loesung)}</p>` : ''}
        </li>`).join('')}</ol>
      ${rest > 0 ? `<p class="hint">… und ${rest} ${rest === 1 ? 'weiterer' : 'weitere'}.</p>` : ''}
    </details>`;
  },
  /* Die richtige Note als Bild, im Schlüssel des Bereichs */
  rueckblickNote(st, ton) {
    const schluessel = st.schluessel || (typeof NOTEN_ARTEN !== 'undefined' && NOTEN_ARTEN[st.merk]?.schluessel) || 'violin';
    if (schluessel === 'klavier')
      return Notenbild.klaviersystem([{ ...ton, schluessel: ton.schluessel || (ton.stufe >= 0 ? 'violin' : 'bass') }]);
    return Notenbild.noten([ton], schluessel);
  },
  /* Sätze, die sich auf die Markierung in der Aufgabe beziehen, passen im Rückblick nicht */
  rueckblickSatz(t) {
    return String(t).replace(/ – grün daneben\.?/, '.').replace(/ – jetzt grün markiert\.?/, '.')
      .replace('die markierte Zeile', 'diese Zeile').replace(', wo er sich von deinem unterscheidet', '')
      .replace(/[^.]*(markiert|grün)[^.]*\.\s*/g, '').trim();
  },
  rueckblickBinden(r) {
    this.el.querySelectorAll('.rueckblick .rk-hoeren').forEach(k => k.addEventListener('click', () => {
      const f = r.fehler[+k.dataset.i];
      Ton.audio();
      Ton.stopp();
      if (f.hoeren) f.hoeren();
      else Ton.klavier(Stufe.midi(f.ton.stufe) + (f.ton.vz || 0), 0, 0.6, 0.2);
    }));
  },

  zeigeErgebnis() {
    const r = this.runde;
    if (!r) return;
    const { spiel, stufeIdx, st } = r;
    const sterne = spiel.zeit ? Bewertung.ausZeit(r.richtig, st.ziel) : Bewertung.ausRichtig(r.richtig, Bewertung.anzahl(spiel));
    const note = Bewertung.note(sterne);
    const vorher = Fortschritt.bester(spiel.id, stufeIdx);
    // Bei Zeitspielen zählt als „von“ das Ziel für die Note 1 – mehr Richtige gehen also über 100 %
    const von = spiel.zeit ? st.ziel?.[2] : Bewertung.anzahl(spiel);
    // Übungszeit fürs School-Tool; höchstens 15 Minuten, falls das iPad offen liegen bleibt
    const dauer = Math.min(900, Math.round((Date.now() - r.start) / 1000));
    const pfad = this.pfad;
    const pf = pfad && Lernpfad.ergebnis(pfad, sterne, vorher.sterne >= Lernpfad.GESCHAFFT);
    const rekord = Fortschritt.eintragen(spiel.id, stufeIdx, sterne, r.punkte, r.richtig, von, dauer);
    this.aufraeumen();
    const lob = ['', 'Nicht aufgeben – nochmal!', 'Weiter üben!', 'Da geht noch mehr!', 'Gut gemacht!', 'Super!', 'Perfekt!'][sterne];
    const reihe = stufenReihe(spiel);
    const weiter = reihe[reihe.indexOf(stufeIdx) + 1];
    const naechste = weiter !== undefined && sterne >= 4;
    const schwellen = spiel.zeit ? Bewertung.zeitSchwellen(st.ziel) : null;
    const daneben = Object.entries(r.daneben).sort((x, y) => y[1] - x[1]);
    this.el.innerHTML = `
      <section class="card ergebnis" style="--farbe:${spiel.farbe}">
        <div class="ergebnis-sterne">${sterneHtml(0)}</div>
        <div class="ergebnis-text">
          <p class="ergebnis-note">Note ${note} <span>${Bewertung.NOTEN[note]}</span></p>
          <h2>${lob}</h2>
          <p class="ergebnis-zahl">${spiel.zeit ? `${r.richtig} Noten richtig` : `${r.richtig} von ${Bewertung.anzahl(spiel)} richtig`} · ${r.punkte} Punkte</p>
          ${rekord && vorher.punkte ? '<p class="rekord">Neuer Bestwert!</p>' : ''}
          ${daneben.length ? `<p class="daneben">Daneben: ${daneben.map(([n, k]) => `<strong>${n}</strong>${k > 1 ? ` ${k}×` : ''}`).join(', ')}
            <span class="hint">– ${daneben.length === 1 ? 'diese Note kommt' : 'diese Noten kommen'} jetzt öfter dran, auch beim nächsten Mal.</span></p>` : ''}
          ${schwellen && sterne < Bewertung.MAX ? `<p class="hint">Für ${sterne + 1} Sterne brauchst du ${schwellen[sterne - 1]} richtige Noten.</p>` : ''}
          ${pf ? `${pf.satz ? `<p class="pfad-satz">${pf.satz}</p>` : ''}
          <div class="btn-row mitte">
            <button type="button" id="e-nochmal" class="${pf.weiter ? '' : 'primary'}">${Icons.raw('reset')}Nochmal</button>
            ${pf.weiter ? `<button type="button" id="e-pfad-weiter" class="primary">Level ${pf.weiter.nr + 1}: ${esc(pf.weiter.titel)}${Icons.raw('next')}</button>` : ''}
            <a class="knopf" href="${pf.zurueck}">Lernpfad</a>
          </div>` : `
          <div class="btn-row mitte">
            <button type="button" id="e-nochmal" class="${naechste ? '' : 'primary'}">${Icons.raw('reset')}Nochmal</button>
            ${naechste ? `<button type="button" id="e-weiter" class="primary">${spiel.stufen[weiter].info ? spiel.stufen[weiter].name : `Stufe ${reihe.indexOf(weiter) + 1}`}${Icons.raw('next')}</button>` : ''}
            <a class="knopf" href="#/spiel/${spiel.id}">Stufen</a>
            <a class="knopf" href="#/">Alle Spiele</a>
          </div>`}
          ${this.rueckblick(r)}
        </div>
      </section>`;
    this.rueckblickBinden(r);
    document.getElementById('e-nochmal').addEventListener('click', () => this.starteRunde(spiel, stufeIdx));
    document.getElementById('e-weiter')?.addEventListener('click', () => this.starteRunde(spiel, weiter));
    document.getElementById('e-pfad-weiter')?.addEventListener('click', () => Lernpfad.starten(pfad.bereich, pf.weiter.nr));

    Ton.audio();
    const leiter = [72, 74, 76, 79, 81, 84];
    const felder = [...this.el.querySelectorAll('.ergebnis-sterne .stern')];
    const takt = 380;
    for (let i = 0; i < sterne; i++) {
      this.spaeter(() => { felder[i].classList.add('an'); Ton.klavier(leiter[i], 0, 0.4, 0.16); }, 400 + i * takt);
    }
    this.spaeter(() => {
      this.el.querySelector('.ergebnis-text').classList.add('da');
      if (sterne >= 5) [72, 76, 79, 84].forEach((m, i) => Ton.klavier(m, i * 0.1, 0.5, 0.13));
    }, 500 + sterne * takt);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
