/* Rhythmus-Duell (Tom, 22.12.2026), Spiel aus der Kategorie „Zu zweit“ (zuzweit.js).
   Eine Runde läuft ohne Pause im Takt durch: Einzähler, Vorspielen, dann klopfen BEIDE gleichzeitig nach. Die Klopfer
   sind stumm (nur das Feld leuchtet, der Trommler schlägt), damit sich die Kinder nicht rausbringen – das Metronom
   läuft weiter. Danach Notenbild mit den Klopfern beider Seiten; wer genauer war, bekommt den Punkt.
   Die Uhr ist der Ton (AudioContext) abzüglich der Verzögerung bis zum Lautsprecher. */
const Rhythmusduell = {
  PUNKTE: 5,
  FENSTER: 0.16,       // so weit darf ein Klopfer neben der Note liegen (Sekunden)
  KNAPP: 0.012,        // bei gleich vielen Fehlern: erst ab diesem Unterschied im Schnitt ist einer genauer
  STUFEN: [
    { name: 'Leicht', info: 'Viertel, Halbe', bpm: 80, takte: 1, bausteine: ['V', 'V', 'H', 'Vp'] },
    { name: 'Mittel', info: 'mit Achteln', bpm: 84, takte: 1, bausteine: ['V', 'AA', 'H', 'Vp'] },
    { name: 'Schwer', info: 'zwei Takte', bpm: 88, takte: 2, bausteine: ['V', 'AA', 'H', 'Vp', 'pA'] },
  ],
  NAMEN: ['Rot', 'Blau'],
  FARBEN: ['#ef4444', '#3b82f6'],
  stufe: 0,

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    el.innerHTML = `<section class="card wn-schlitten">
      <div class="wn-buehne nd-buehne"><canvas aria-label="Zwei Kinder an der Trommel"></canvas>
        <div class="wn-anzeige"><span></span><button type="button" class="small" id="wn-stopp">Abbrechen</button></div>
        <p class="wn-ansage" aria-live="polite"></p><div class="rd-noten" hidden></div><div class="wn-tafel"></div></div>
      <div class="wn-felder">${this.NAMEN.map((n, s) => `<div class="wn-seitenfeld rd-feld" data-seite="${s}"><strong>${n}<span class="rd-punkte"></span></strong>
        <button type="button" aria-label="${n} klopft">${Icons.raw('drum')}Klopfen<small>Taste ${s ? 'L' : 'A'}</small></button></div>`).join('')}</div></section>`;
    this.pads = [...el.querySelectorAll('.rd-feld button')];
    this.pads.forEach((b, s) => b.addEventListener('pointerdown', e => { e.preventDefault(); this.klopfen(s); }));
    el.querySelector('#wn-stopp').addEventListener('click', () => this.abbrechen());
    const taste = e => {
      const s = { a: 0, l: 1 }[e.key.toLowerCase()];
      if (s === undefined || e.repeat || e.metaKey || e.ctrlKey || this.phase === 'wahl') return;
      e.preventDefault();
      this.klopfen(s);
    };
    const weg = () => { if (document.hidden && this.phase !== 'wahl') this.abbrechen(); };   // Sperrbildschirm, anderer Tab
    document.addEventListener('keydown', taste);
    document.addEventListener('visibilitychange', weg);
    this.nullen();
    this.tafel();
    ZuZweit.leinwand(this);
    App.beimAufraeumen(() => { this.lauf++; document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', weg); });
  },

  nullen() { this.punkte = [0, 0]; this.schlagZeit = [-9, -9]; this.hand = [0, 0]; this.sieger = -1; this.t0 = null; this.punkteZeigen(); this.notenWeg(); },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  /* Beim Zählen und Siegen groß in der Mitte, nur über der Auswertung klein am Rand (Tom) */
  sage(text) {
    const a = this.el.querySelector('.wn-ansage');
    if (a.textContent === text) return;
    a.textContent = text;
    a.classList.toggle('gross', this.phase !== 'ergebnis' || this.sieger >= 0);
  },
  notenWeg() { this.el.querySelector('.rd-noten').hidden = true; },
  punkteZeigen() {
    this.el.querySelectorAll('.rd-punkte').forEach((p, s) => {
      p.innerHTML = Array.from({ length: Math.max(this.PUNKTE, ...this.punkte) }, (_, i) => `<i class="${i < this.punkte[s] ? 'an' : ''}"></i>`).join('');
      p.setAttribute('aria-label', `${this.punkte[s]} Punkte`);
    });
  },
  abbrechen() { this.lauf++; Ton.stopp(); this.nullen(); this.tafel(); },

  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.sage('');
    this.notenWeg();
    this.pads.forEach(b => { b.disabled = true; });
    this.el.querySelector('#wn-stopp').hidden = true;
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${ergebnis || '<p>Hören, dann beide nachklopfen. Wer ist genauer?</p>'}
      <div class="wn-wahl">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    t.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      t.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    t.querySelector('#wn-los').addEventListener('click', () => {
      this.lauf++;
      this.nullen();
      this.letzter = '';
      this.el.querySelector('.wn-tafel').hidden = true;
      this.el.querySelector('#wn-stopp').hidden = false;
      this.pads.forEach(b => { b.disabled = false; });
      this.runde();
    });
  },

  /* Schläge ab t0: 0–3 Einzähler, dann n Schläge vorspielen, dann n Schläge klopfen */
  runde() {
    const st = this.STUFEN[this.stufe];
    this.notenWeg();
    let kennung;
    do {
      this.takte = Array.from({ length: st.takte }, () => Rhythmus.zufall(st.bausteine));
      kennung = this.takte.map(t => Rhythmus.kennung(t)).join();
    } while (kennung === this.letzter);
    this.letzter = kennung;
    this.einsaetze = Rhythmus.einsaetzeTakte(this.takte);
    this.schlag = 60 / st.bpm;
    this.n = st.takte * 4;
    this.klopfer = [[], []];
    this.phase = 'laeuft';
    this.t0 = Ton.jetzt() + 0.25;
    const vor = b => Math.max(0, this.t0 + b * this.schlag - Ton.jetzt() - 0.02);     // Ton.klick legt selbst 0,02 s drauf
    for (let b = 0; b < 4 + 2 * this.n; b++) Ton.klick(vor(b), b % 4 === 0);
    this.einsaetze.forEach(e => Ton.snare(vor(4 + e), e % 4 === 0 ? 1.3 : 1));
    this.spaeter(() => this.auswerten(), 0.25 + Ton.verzoegerung() + (4 + 2 * this.n) * this.schlag + 0.1);
  },
  /* Schlag im Ablauf, so wie man ihn gerade hört */
  jetztSchlag() { return this.t0 === null ? -9 : (Ton.jetzt() - Ton.verzoegerung() - this.t0) / this.schlag; },

  klopfen(s) {
    if (this.phase !== 'laeuft') return;
    this.schlagZeit[s] = performance.now() / 1000;
    this.hand[s] = 1 - this.hand[s];
    this.pads[s].classList.add('rd-an');
    setTimeout(() => this.pads[s].classList.remove('rd-an'), 90);
    const b = this.jetztSchlag() - 4 - this.n;
    if (b * this.schlag > -this.FENSTER) this.klopfer[s].push(b);        // vorher ist nur Mitklopfen
  },

  /* Jede Note bekommt den nächsten freien Klopfer im Fenster. fehler = ausgelassene Noten + Klopfer zu viel */
  werten(klopfer) {
    const frei = [...klopfer], treffer = [];
    this.einsaetze.forEach(e => {
      let i = -1;
      frei.forEach((k, j) => { if (Math.abs(k - e) * this.schlag <= this.FENSTER && (i < 0 || Math.abs(k - e) < Math.abs(frei[i] - e))) i = j; });
      treffer.push(i < 0 ? null : frei.splice(i, 1)[0]);
    });
    const da = treffer.filter(k => k !== null).length;
    const abstand = treffer.reduce((n, k, i) => n + (k === null ? 0 : Math.abs(k - this.einsaetze[i]) * this.schlag), 0) / (da || 1);
    return { treffer, zuviel: frei, fehler: treffer.length - da + frei.length, abstand, gut: da - frei.length >= treffer.length / 2 };
  },
  auswerten() {
    this.phase = 'ergebnis';
    this.t0 = null;
    const [r, b] = this.wertung = this.klopfer.map(k => this.werten(k));
    const besser = r.fehler !== b.fehler ? (r.fehler < b.fehler ? 0 : 1) : Math.abs(r.abstand - b.abstand) < this.KNAPP ? -1 : r.abstand < b.abstand ? 0 : 1;
    const bekommt = [0, 1].filter(s => this.wertung[s].gut && (besser === s || besser < 0));
    bekommt.forEach(s => { this.punkte[s]++; });
    this.punkteZeigen();
    this.sage(!bekommt.length ? 'Autsch, kein Punkt!' : bekommt.length === 2 ? 'Punkt für beide!' : `${this.NAMEN[bekommt[0]]} punktet!`);
    this.notenZeigen();
    const [x, y] = this.punkte;
    if (Math.max(x, y) < this.PUNKTE || x === y) { this.spaeter(() => this.runde(), 4.2); return; }
    const wer = x > y ? 0 : 1;
    this.spaeter(() => {
      this.sieger = wer;
      this.notenWeg();
      this.sage(`${this.NAMEN[wer]} gewinnt!`);
      const a = Ton.jetzt() + 0.05;
      [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', a + i * 0.13));
      this.spaeter(() => this.tafel(`<h3>${this.NAMEN[wer]} gewinnt!</h3><p>${Math.max(x, y)} : ${Math.min(x, y)} Punkte</p>`), 2.6);
    }, 3.6);
  },

  /* Notenbild, darunter je Kind eine Zeile: voller Punkt = getroffen (steht da, wo geklopft wurde),
     leerer Kreis = ausgelassen, Kreuz = zu viel */
  notenZeigen() {
    const x = b => 62 + 48 * b + 10 * Math.max(0, Math.min(this.takte.length - 1, Math.floor((b + 0.3) / 4)));   // wie Notenbild.rhythmus
    const zeile = (w, s) => {
      const y = 98 + s * 20, f = this.FARBEN[s];
      return `<line x1="50" x2="${x(this.n - 0.1)}" y1="${y}" y2="${y}" stroke="${f}" stroke-width="1" opacity=".35"/>` +
        w.treffer.map((k, i) => (k === null
          ? `<circle cx="${x(this.einsaetze[i])}" cy="${y}" r="5" fill="#faf8ff" stroke="${f}" stroke-width="1.5" stroke-dasharray="2.500 2"/>`
          : `<circle cx="${x(k)}" cy="${y}" r="5.500" fill="${f}"/>`)).join('') +
        w.zuviel.filter(k => k < this.n).map(k => `<path d="M${x(k) - 4} ${y - 4}l8 8M${x(k) + 4} ${y - 4}l-8 8" stroke="${f}" stroke-width="2.200"/>`).join('');
    };
    const p = this.el.querySelector('.rd-noten');
    p.innerHTML = Notenbild.rhythmus(this.takte).replace(/viewBox="0 0 (\d+) 100"/, 'viewBox="0 12 $1 118"')
      .replace('</svg>', this.wertung.map(zeile).join('') + '</svg>');
    p.classList.toggle('lang', this.takte.length > 1);
    p.hidden = false;
  },

  /* ---------- Bild ---------- */
  zeichnen(t) {
    const g = this.canvas.getContext('2d'), { b, h } = this;
    const { boden, m } = ZuZweit.landschaft(g, b, h);
    const s = this.jetztSchlag();
    if (this.phase === 'laeuft') {
      const teil = s < 4 ? 0 : s < 4 + this.n ? 1 : 2;
      this.sage(['Achtung …', 'Hört zu!', 'Jetzt ihr!'][teil]);
      if (s >= -0.05 && s < 4 + 2 * this.n) {
        const zahl = Math.floor(Math.max(0, s)) % 4 + 1, puls = 1 - Math.max(0, s) % 1;
        g.fillStyle = teil === 2 ? 'rgba(240,171,252,.22)' : 'rgba(255,255,255,.1)';
        g.beginPath(); g.arc(b / 2, h * 0.46, h * (0.14 + puls * 0.03), 0, 7); g.fill();
        g.fillStyle = teil === 2 ? '#f5d0fe' : '#fff'; g.font = `800 ${h * 0.17}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(zahl), b / 2, h * 0.465);
        g.textBaseline = 'alphabetic';
      }
    }
    const rand = Math.max(56 * m, b * 0.14);
    [rand, b - rand].forEach((x, i) => this.kind(g, x, boden, m, i, t));
  },
  kind(g, x, y, m, s, t) {
    const [hell, dunkel] = s === 0 ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1d4ed8'];
    const jubel = this.sieger === s, traurig = this.sieger === 1 - s, seit = t - this.schlagZeit[s];
    g.save();
    g.translate(x, y - (jubel ? Math.abs(Math.sin(t * 7)) * 14 * m : 0));
    g.scale(s === 0 ? m : -m, m);
    g.lineCap = 'round';
    const strich = (f, w, ...p) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    const kreis = (cx, cy, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    strich('#312e81', 13, -9, -20, -9, -5); strich('#312e81', 13, 9, -20, 9, -5);
    strich('#f5f3ff', 9, -11, -2, -4, -2); strich('#f5f3ff', 9, 8, -2, 16, -2);
    g.fillStyle = hell; g.beginPath(); g.roundRect(-20, -60, 40, 44, 14); g.fill();
    ZuZweit.kopf(g, s, !traurig);
    // Trommel vor dem Bauch
    const delle = seit < 0.12 ? 2 : 0;
    g.fillStyle = '#8b6be8'; g.beginPath(); g.moveTo(4, -36); g.lineTo(7, -6); g.quadraticCurveTo(32, 4, 57, -6); g.lineTo(60, -36); g.fill();
    strich('#f5d0fe', 2.5, 5, -32, 19, -4, 32, -30, 45, -4, 59, -32);
    g.fillStyle = seit < 0.12 ? '#fff' : '#ede9fe'; g.strokeStyle = '#f5d0fe'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(32, -36 + delle, 28, 8, 0, 0, 7); g.fill(); g.stroke();
    // Zwei Arme mit Schlägeln; abwechselnd schlägt einer
    [0, 1].forEach(i => {
      if (jubel) { const e = i ? 32 : -32; strich(dunkel, 10, i ? 15 : -15, -50, e, -78); strich('#e9c98f', 4, e, -80, e + (i ? 8 : -8), -104); kreis(e, -79, 7, '#fcd7b6'); return; }
      const schlaegt = this.hand[s] === i ? Math.max(0, 1 - seit / 0.16) : 0;
      const hx = i ? 34 : 14, hy = -54 + schlaegt * 6, sx = hx + 14, sy = -58 + schlaegt * 20;
      strich(dunkel, 10, i ? 15 : -6, -50, hx, hy); strich('#e9c98f', 4, hx, hy, sx, sy); kreis(sx, sy, 3.5, '#fff'); kreis(hx, hy, 7, '#fcd7b6');
    });
    g.restore();
  },
};
