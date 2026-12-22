/* Spaßspiele, meist zu zweit an einem iPad (Tom, 22.12.2026), eigene Seite #/zuzweit/<spiel>, Kategorie „Extras“ am Ende der
   Freien Wahl (nicht im Lernpfad). Zählen bewusst NICHT mit: keine Sterne, keine Note, nichts wird gespeichert oder
   übertragen. Rahmen, Bühne und Seitenfelder teilen sich die Klassen .wn-* mit den Weihnachtsspielen. */
const ZuZweit = {
  NAME: 'Extras',
  FARBE: '#c4b5fd',
  SPIELE: {                              // allein: true = für einen Spieler
    notenschach: { titel: 'Notenschach', icon: 'springer', allein: true, text: 'Lies die Note, schlag den Bauern!', zeigen: el => Notenschach.zeigen(el) },
    notenduell: { titel: 'Notenduell', icon: 'seil', text: 'Seilziehen mit Noten!', zeigen: el => Notenduell.zeigen(el) },
    rhythmusduell: { titel: 'Rhythmus-Duell', icon: 'drum', text: 'Hören, klopfen, punkten!', zeigen: el => Rhythmusduell.zeigen(el) },
    tonmemory: { titel: 'Ton-Memory', icon: 'karten', text: 'Finde die Klang-Paare!', zeigen: el => Tonmemory.zeigen(el) },
    blindtippen: { titel: 'Blind tippen', icon: 'augeZu', text: 'Triff die 1 im Blindflug!', zeigen: el => Blindtippen.zeigen(el) },
  },

  /* Abschnitt in der Freien Wahl; die Schneeballschlacht steht in der Saison mit dabei */
  abschnitt() {
    const karte = (ziel, s) => `<a class="card spiel-karte" href="${ziel}"><span class="spiel-icon">${Icons.raw(s.icon)}</span>
      <span class="spieler-zahl" title="${s.allein ? 'Für einen Spieler' : 'Für zwei Spieler'}">${Icons.raw(s.allein ? 'user' : 'zwei')}</span>
      <span class="spiel-titel">${s.titel}</span><span class="hint">${s.text}</span></a>`;
    return `<section class="bereich-block" id="${App.katId(this.NAME)}" style="--farbe:${this.FARBE}">
      <h2 class="bereich-titel">${this.NAME}<span class="bereich-info">Nur zum Spaß, ohne Sterne.</span></h2>
      <div class="spiele-raster wenige">${Object.entries(this.SPIELE).map(([id, s]) => karte(`#/zuzweit/${id}`, s)).join('')}${
        App.saisonAktiv('weihnachten') ? karte('#/weihnachten/schneeball', { ...Weihnachten.SPIELE.schneeball, icon: 'schnee' }) : ''}</div></section>`;
  },

  zeigen(el, id) {
    const s = this.SPIELE[id];
    if (!s) { location.hash = '#/'; return; }
    el.innerHTML = `<div class="wn-seite" style="--farbe:${this.FARBE}">
      <div class="wn-kopf"><a class="zurueck" href="#/">${Icons.raw('back')}Startseite</a><h2>${s.titel}</h2></div>
      <div id="wn-spiel"></div></div>`;
    s.zeigen(document.getElementById('wn-spiel'));
  },

  /* Gemeinsam für die Duelle: Leinwand in Bühnengröße, ruft je Bild spiel.zeichnen(Zeit, Abstand) in Sekunden */
  leinwand(spiel) {
    const buehne = spiel.el.querySelector('.wn-buehne'), c = spiel.canvas = buehne.querySelector('canvas');
    const groesse = () => {
      const r = buehne.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      spiel.b = r.width; spiel.h = r.height;
      c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
      c.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
    };
    groesse();
    window.addEventListener('resize', groesse);
    let bild = 0, alt = performance.now();
    const schritt = jetzt => {
      const dt = Math.min(0.1, Math.max(0, jetzt - alt) / 1000); alt = jetzt;
      if (spiel.b) spiel.zeichnen(performance.now() / 1000, dt);
      bild = requestAnimationFrame(schritt);
    };
    bild = requestAnimationFrame(schritt);
    App.beimAufraeumen(() => { cancelAnimationFrame(bild); window.removeEventListener('resize', groesse); });
  },
  landschaft(g, b, h) {
    const boden = h * 0.88, m = Math.min(h / 320, b / 430, 1.35);
    const himmel = g.createLinearGradient(0, 0, 0, boden);
    himmel.addColorStop(0, '#1a1546'); himmel.addColorStop(0.6, '#433690'); himmel.addColorStop(1, '#8f7ad6');
    g.fillStyle = himmel; g.fillRect(0, 0, b, h);
    [['#3d3283', 0.6, 170, 0], ['#4d409c', 0.72, 120, 2]].forEach(([f, y, w, p]) => {
      g.fillStyle = f; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= b + 12; x += 12) g.lineTo(x, h * y + Math.sin(x / w + p) * h * 0.05);
      g.lineTo(b, h); g.fill();
    });
    g.fillStyle = '#2f2668'; g.fillRect(0, boden - 6 * m, b, h);
    g.fillStyle = '#6a58c0'; g.fillRect(0, boden - 6 * m, b, 4 * m);
    return { boden, m };
  },
  /* Kopf mit Haaren und Stirnband: 0 = Rot (braune Locken), 1 = Blau (blonder Zopf); Gesicht aus der Schneeballschlacht */
  kopf(g, s, froh = true) {
    const [band, haar] = s === 0 ? ['#ef4444', '#6b3f22'] : ['#3b82f6', '#e8b64c'];
    const kreis = (cx, cy, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    if (s === 1) { g.fillStyle = haar; g.beginPath(); g.moveTo(-18, -92); g.bezierCurveTo(-46, -92, -42, -66, -34, -58); g.bezierCurveTo(-32, -70, -28, -76, -18, -78); g.fill(); }
    Schneeball.gesicht(g, froh);
    if (!froh) {
      g.lineCap = 'round'; g.strokeStyle = '#1e293b'; g.lineWidth = 2.6;
      [[-2, 6], [17, -6]].forEach(([x, w]) => { g.beginPath(); g.moveTo(x, -86); g.lineTo(x + w, -82.5); g.lineTo(x, -79); g.stroke(); });
      kreis(8, -69, 4, '#7f1d1d');
    }
    g.fillStyle = haar; g.beginPath(); g.arc(0, -81, 25, Math.PI * 1.08, Math.PI * 1.92); g.fill();
    if (s === 0) [[-14, -102], [0, -107], [13, -102]].forEach(([a, c]) => kreis(a, c, 6, haar));
    g.fillStyle = band; g.beginPath(); g.roundRect(-25, -95, 50, 7, 3); g.fill();
  },
};

/* ---------- Notenduell ----------
   Eine Note erscheint, beide haben die Namen C bis H. Der erste Tipp zählt: richtig = ein Schritt am Seil zu sich,
   falsch = ein Schritt zum anderen (raten lohnt sich nicht). Wer ZIEL Schritte Vorsprung hat, gewinnt. */
const Notenduell = {
  ZIEL: 4,
  SCHLUESSEL: [['Violin', ['violin']], ['Bass', ['bass']], ['Beide', ['violin', 'bass']]],
  /* Stufen (c¹ = 0) je Schlüssel, höchstens zwei Hilfslinien */
  STUFEN: [
    { name: 'Leicht', info: 'eine Oktave', violin: [0, 7], bass: [-7, 0] },
    { name: 'Mittel', info: 'mehr Töne', violin: [0, 12], bass: [-12, 0] },
    { name: 'Schwer', info: 'mit Hilfslinien', violin: [-3, 14], bass: [-15, 2] },
  ],
  schluessel: 0,
  stufe: 0,
  NAMEN: ['Rot', 'Blau'],

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    el.innerHTML = `<section class="card wn-schlitten">
      <div class="wn-buehne nd-buehne"><canvas aria-label="Zwei Kinder beim Seilziehen"></canvas>
        <div class="wn-anzeige"><span></span><button type="button" class="small" id="wn-stopp">Abbrechen</button></div>
        <p class="wn-ansage" aria-live="polite"></p><div class="nd-note"></div><div class="wn-tafel"></div></div>
      <div class="wn-felder">${this.NAMEN.map((n, s) => `<div class="wn-seitenfeld nd-feld" data-seite="${s}"><strong>${n}</strong>
        <div class="nd-namen">${Stufe.NAMEN.map((t, i) => `<button type="button" data-ton="${i}" aria-label="${n}: ${t}">${t}</button>`).join('')}</div></div>`).join('')}</div></section>`;
    el.querySelectorAll('[data-ton]').forEach(b => {
      const tipp = () => this.antwort(Number(b.closest('[data-seite]').dataset.seite), Number(b.dataset.ton));
      b.addEventListener('pointerdown', e => { e.preventDefault(); tipp(); });
      b.addEventListener('click', e => { if (e.detail === 0) tipp(); });     // Tastatur
    });
    el.querySelector('#wn-stopp').addEventListener('click', () => { this.lauf++; Ton.stopp(); this.nullen(); this.tafel(); });
    App.beimAufraeumen(() => { this.lauf++; });
    this.nullen();
    this.tafel();
    ZuZweit.leinwand(this);
  },

  /* stand: Schritte am Seil, minus = Rot führt (zieht nach links), plus = Blau; lage läuft weich hinterher */
  nullen() { this.stand = 0; this.lage = 0; this.sieger = -1; this.note = null; this.noteZeigen(); this.farben(); },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  sage(text) { this.el.querySelector('.wn-ansage').textContent = text; },
  farben(seite = -1, ton = -1) {
    this.el.querySelectorAll('[data-ton]').forEach(b => {
      const i = Number(b.dataset.ton), soll = seite >= 0 && i === this.name();
      b.classList.toggle('nd-gut', soll);
      b.classList.toggle('nd-falsch', !soll && i === ton && Number(b.closest('[data-seite]').dataset.seite) === seite);
    });
  },
  name() { return ((this.note.stufe % 7) + 7) % 7; },
  noteZeigen() {
    const p = this.el.querySelector('.nd-note');
    p.classList.toggle('leer', !this.note);
    p.innerHTML = this.note ? Notenbild.noten([this.note.stufe], this.note.schluessel) : '';
  },

  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.sage('');
    this.el.querySelectorAll('[data-ton]').forEach(b => { b.disabled = true; });
    this.el.querySelector('#wn-stopp').hidden = true;
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${ergebnis || '<p>Schnellster Tipp zieht. Falsch? Du rutschst!</p>'}
      <div class="wn-wahl">${this.SCHLUESSEL.map(([n], i) => `<button type="button" data-schluessel="${i}" aria-pressed="${i === this.schluessel}">${n}</button>`).join('')}</div>
      <div class="wn-wahl">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    for (const feld of ['schluessel', 'stufe'])
      t.querySelectorAll(`[data-${feld}]`).forEach(b => b.addEventListener('click', () => {
        this[feld] = Number(b.dataset[feld]);
        t.querySelectorAll(`[data-${feld}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      }));
    t.querySelector('#wn-los').addEventListener('click', () => this.start());
  },
  start() {
    this.lauf++;
    this.nullen();
    this.letzte = null;
    this.el.querySelector('.wn-tafel').hidden = true;
    this.el.querySelector('#wn-stopp').hidden = false;
    this.el.querySelectorAll('[data-ton]').forEach(b => { b.disabled = false; });
    Ton.audio();
    this.runde();
  },

  /* Die Note kommt nach einer zufälligen Pause, damit niemand vorher tippt */
  runde() {
    this.phase = 'pause';
    this.note = null;
    this.noteZeigen();
    this.farben();
    this.sage('Achtung …');
    this.spaeter(() => {
      this.note = this.neueNote();
      this.letzte = this.note;
      this.noteZeigen();
      this.sage('Wie heißt die Note?');
      this.phase = 'offen';
    }, 0.8 + Math.random() * 0.9);
  },
  neueNote() {
    const arten = this.SCHLUESSEL[this.schluessel][1];
    for (;;) {
      const schluessel = arten[zahl(0, arten.length - 1)], stufe = zahl(...this.STUFEN[this.stufe][schluessel]);
      if (stufe !== this.letzte?.stufe) return { schluessel, stufe };
    }
  },

  antwort(seite, ton) {
    if (this.phase !== 'offen') return;
    this.phase = 'zug';
    const richtig = ton === this.name(), zieht = richtig ? seite : 1 - seite;
    this.stand += zieht === 0 ? -1 : 1;
    this.farben(seite, ton);
    this.sage(`${richtig ? `${this.NAMEN[seite]} zieht!` : `${this.NAMEN[seite]} rutscht!`} Das ist ${Stufe.name(this.note.stufe)}.`);
    const t = Ton.jetzt() + 0.03;
    Ton.anschlag(Stufe.midi(this.note.stufe), 'klavier', t, 1.1)(t + 0.9);
    if (Math.abs(this.stand) < this.ZIEL) { this.spaeter(() => this.runde(), richtig ? 1.5 : 2.2); return; }
    this.spaeter(() => {
      this.sieger = zieht;
      this.note = null;
      this.noteZeigen();
      this.sage(`${this.NAMEN[zieht]} gewinnt!`);
      const a = Ton.jetzt() + 0.05;
      [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', a + i * 0.13));
      this.spaeter(() => this.tafel(`<h3>${this.NAMEN[zieht]} gewinnt!</h3>`), 2.4);
    }, 1.3);
  },

  /* ---------- Bild ---------- */
  zeichnen(t, dt) {
    const g = this.canvas.getContext('2d'), { b, h } = this;
    const { boden, m } = ZuZweit.landschaft(g, b, h), mitte = b / 2;
    this.lage += (this.stand - this.lage) * Math.min(1, dt * 5);

    // Ziellinien links (Rot) und rechts (Blau): kommt das Tuch dort an, ist das Spiel gewonnen
    const abstand = Math.min(b * 0.3, 210 * m), weg = Math.min(b / 2 - abstand - 48 * m, 130 * m);
    const dx = this.lage / this.ZIEL * weg, seilY = boden - 48 * m;
    for (let i = -this.ZIEL; i <= this.ZIEL; i++) {
      const rand = Math.abs(i) === this.ZIEL;
      g.fillStyle = rand ? (i < 0 ? '#ef4444' : '#3b82f6') : i ? 'rgba(255,255,255,.35)' : '#fff';
      g.fillRect(mitte + i / this.ZIEL * weg - (rand ? 2.5 : 1.5) * m, boden - 6 * m, (rand ? 5 : 3) * m, (rand ? 20 : 12) * m);
    }
    const xs = [mitte - abstand + dx, mitte + abstand + dx], aus = this.sieger >= 0;
    if (!aus) {
      g.strokeStyle = '#e9c98f'; g.lineWidth = 5 * m; g.lineCap = 'round';
      g.beginPath(); g.moveTo(xs[0] + 14 * m, seilY); g.lineTo(xs[1] - 14 * m, seilY); g.stroke();
      g.fillStyle = '#f0abfc'; g.beginPath(); g.moveTo(mitte + dx - 6 * m, seilY - 4 * m); g.lineTo(mitte + dx + 6 * m, seilY - 4 * m);
      g.lineTo(mitte + dx + 5 * m, seilY + 22 * m); g.lineTo(mitte + dx, seilY + 16 * m); g.lineTo(mitte + dx - 5 * m, seilY + 22 * m); g.fill();
    }
    const zug = this.stand - this.lage;                // wer gerade zieht, lehnt sich weiter zurück
    this.kind(g, xs[0], boden, m, 0, t, zug);
    this.kind(g, xs[1], boden, m, 1, t, -zug);
  },
  /* 0 = Rot (links, braune Haare), 1 = Blau (rechts, gespiegelt, blonder Zopf). Kopf wie in der Schneeballschlacht */
  kind(g, x, y, m, s, t, zug) {
    const [hell, dunkel] = s === 0 ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1d4ed8'];
    const jubel = this.sieger === s, faellt = this.sieger === 1 - s;
    const lehnt = jubel ? 0 : faellt ? -1.45 : 0.24 + Math.sin(t * 2.2 + s * 2) * 0.03 - Math.max(-0.4, Math.min(0.3, zug * 0.3));
    g.save();
    g.translate(x, y - (jubel ? Math.abs(Math.sin(t * 7)) * 14 * m : faellt ? 12 * m : 0));
    g.scale(s === 0 ? m : -m, m);
    g.lineCap = 'round';
    g.save();
    g.rotate(-lehnt);
    const strich = (f, w, ...p) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    const kreis = (cx, cy, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    strich('#312e81', 13, -8, -20, -9, -5); strich('#312e81', 13, 8, -20, 11, -5);
    strich('#f5f3ff', 9, -10, -2, -3, -2); strich('#f5f3ff', 9, 10, -2, 18, -2);
    g.fillStyle = hell; g.beginPath(); g.roundRect(-20, -60, 40, 44, 14); g.fill();
    if (jubel || faellt) [[-15, -34], [15, 34]].forEach(([a, e]) => { strich(dunkel, 11, a, -50, e, -76); kreis(e, -76, 7.5, '#fcd7b6'); });
    ZuZweit.kopf(g, s, !faellt);
    g.restore();
    if (!jubel && !faellt) {                          // Arme ungedreht, damit die Hände am Seil bleiben
      const sx = Math.cos(lehnt) * 8 - Math.sin(lehnt) * 48, sy = -Math.sin(lehnt) * 8 - Math.cos(lehnt) * 48;
      strich(dunkel, 11, sx, sy, 34, -48); kreis(34, -48, 7.5, '#fcd7b6');
      strich(dunkel, 11, sx, sy + 3, 20, -47); kreis(20, -48, 7.5, '#fcd7b6');
    }
    g.restore();
  },
};
