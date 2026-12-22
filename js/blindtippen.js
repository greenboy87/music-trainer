/* Blind tippen (Tom, 22.12.2026), Spiel aus der Kategorie „Zu zweit“ (zuzweit.js).
   Zwei Takte zählen in einem zufälligen Tempo ein (Tom: so fasst man das Tempo besser), dann ist es 1, 2 oder 4 Takte still, und man tippt auf die nächste 1.
   Nacheinander, in einer Runde beide im selben Tempo; wer anfängt, wechselt. Das Ergebnis erscheint erst nach beiden
   Tipps, damit der Zweite nichts daraus ablesen kann. In der Stille bewegt sich nichts im Bild, was den Takt verrät.
   Die Uhr ist der Ton (AudioContext) abzüglich der Verzögerung bis zum Lautsprecher. */
const Blindtippen = {
  PUNKTE: 5,
  VOR: 8,              // Schläge Einzähler
  KNAPP: 0.01,         // Unterschied in Sekunden, bis zu dem beide den Punkt bekommen
  NAH: 0.06,           // Trefferzonen in der Auswertung (Sekunden): „Super nah“ und „Gut“
  GUT: 0.12,
  STUFEN: [
    { name: 'Normal', info: '1 Takt Pause', pause: 1, bpm: [60, 140] },
    { name: 'Profi', info: '2 Takte Pause', pause: 2, bpm: [66, 140] },
    { name: 'Extrem', info: '4 Takte Pause', pause: 4, bpm: [80, 144] },
  ],
  NAMEN: ['Rot', 'Blau'],
  FARBEN: ['#ef4444', '#3b82f6'],
  stufe: 0,

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    el.innerHTML = `<section class="card wn-schlitten">
      <div class="wn-buehne nd-buehne"><canvas aria-label="Zwei Kinder mit verbundenen Augen am Knopf"></canvas>
        <div class="wn-anzeige"><span></span><button type="button" class="small" id="wn-stopp">Abbrechen</button></div>
        <p class="wn-ansage" aria-live="polite"></p><div class="rd-noten bt-bild" hidden></div><div class="wn-tafel"></div></div>
      <div class="wn-felder">${this.NAMEN.map((n, s) => `<div class="wn-seitenfeld rd-feld" data-seite="${s}"><strong>${n}<span class="rd-punkte"></span></strong>
        <button type="button" aria-label="${n} tippt">${Icons.raw('augeZu')}Tippen<small>Taste ${s ? 'L' : 'A'}</small></button></div>`).join('')}</div></section>`;
    this.pads = [...el.querySelectorAll('.rd-feld button')];
    this.pads.forEach((b, s) => b.addEventListener('pointerdown', e => { e.preventDefault(); this.tippen(s); }));
    el.querySelector('#wn-stopp').addEventListener('click', () => this.abbrechen());
    const taste = e => {
      const s = { a: 0, l: 1 }[e.key.toLowerCase()];
      if (s === undefined || e.repeat || e.metaKey || e.ctrlKey || this.phase === 'wahl') return;
      e.preventDefault();
      this.tippen(s);
    };
    const weg = () => { if (document.hidden && this.phase !== 'wahl') this.abbrechen(); };   // Sperrbildschirm, anderer Tab
    document.addEventListener('keydown', taste);
    document.addEventListener('visibilitychange', weg);
    this.nullen();
    this.tafel();
    ZuZweit.leinwand(this);
    App.beimAufraeumen(() => { this.lauf++; document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', weg); });
  },

  nullen() { this.punkte = [0, 0]; this.nr = 0; this.bpm = 0; this.dran = -1; this.sieger = -1; this.t0 = null; this.tippZeit = [-9, -9]; this.punkteZeigen(); this.bildWeg(); },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  /* Beim Zählen und Siegen groß in der Mitte, nur über der Auswertung klein am Rand (Tom) */
  sage(text) {
    const a = this.el.querySelector('.wn-ansage');
    if (a.textContent === text) return;
    a.textContent = text;
    a.classList.toggle('gross', this.phase !== 'ergebnis' || this.sieger >= 0);
  },
  bildWeg() { this.el.querySelector('.bt-bild').hidden = true; },
  punkteZeigen() { Rhythmusduell.punkteZeigen.call(this); },
  padsAn(wer) { this.pads.forEach((b, s) => { b.disabled = s !== wer; }); },
  abbrechen() { this.lauf++; Ton.stopp(); this.nullen(); this.tafel(); },

  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.dran = -1;
    this.sage('');
    this.bildWeg();
    this.padsAn(-1);
    this.el.querySelector('#wn-stopp').hidden = true;
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${ergebnis || '<p>Der Takt verstummt. Triff die nächste 1!</p>'}
      <div class="wn-wahl">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    t.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      t.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    t.querySelector('#wn-los').addEventListener('click', () => {
      this.lauf++;
      this.nullen();
      t.hidden = true;
      this.el.querySelector('#wn-stopp').hidden = false;
      Ton.audio();
      this.runde();
    });
  },

  runde() {
    const st = this.STUFEN[this.stufe], alt = this.bpm;
    do this.bpm = zahl(...st.bpm); while (Math.abs(this.bpm - alt) < 14);      // hörbar anderes Tempo als zuletzt
    this.schlag = 60 / this.bpm;
    this.ziel = this.VOR + 4 * st.pause;              // Schlag, auf den getippt wird (Einzähler ab 0)
    this.tipps = [null, null];                        // Abstand zur 1 in Sekunden, minus = zu früh, null = nicht getippt
    this.bildWeg();
    this.zug(this.nr++ % 2, true);
  },
  zug(s, erster) {
    this.phase = 'bereit';
    this.dran = s;
    this.erster = erster;
    this.t0 = null;
    this.padsAn(s);
    this.sage(`${this.NAMEN[s]}, bereit?`);
    this.spaeter(() => {
      this.phase = 'laeuft';
      this.t0 = Ton.jetzt() + 0.25;
      for (let b = 0; b < this.VOR; b++) Ton.klick(Math.max(0, this.t0 + b * this.schlag - Ton.jetzt() - 0.02), b % 4 === 0);   // Ton.klick legt selbst 0,02 s drauf
      const lauf = this.t0;
      this.spaeter(() => { if (this.phase === 'laeuft' && this.t0 === lauf) this.fertig(`${this.NAMEN[s]} hat nicht getippt`); },
        0.25 + Ton.verzoegerung() + this.ziel * this.schlag + Math.max(1.5, 2 * this.schlag));
    }, 1.7);
  },
  /* Schlag im Ablauf, so wie man ihn gerade hört bzw. hören würde */
  jetztSchlag() { return this.t0 === null ? -9 : (Ton.jetzt() - Ton.verzoegerung() - this.t0) / this.schlag; },

  tippen(s) {
    if (this.phase !== 'laeuft' || s !== this.dran) return;
    const b = this.jetztSchlag();
    if (b < this.VOR - 0.5) return;                            // Mitklopfen beim Einzählen zählt nicht
    this.tipps[s] = (b - this.ziel) * this.schlag;
    this.tippZeit[s] = performance.now() / 1000;
    this.pads[s].classList.add('rd-an');
    setTimeout(() => this.pads[s].classList.remove('rd-an'), 160);
    this.fertig('Getippt!');
  },
  fertig(text) {
    this.phase = 'getippt';
    this.sage(text);
    this.spaeter(() => { if (this.erster) this.zug(1 - this.dran, false); else this.auswerten(); }, 1.1);
  },

  auswerten() {
    this.phase = 'ergebnis';
    this.dran = -1;
    this.padsAn(-1);
    const [r, b] = this.tipps.map(x => (x === null ? Infinity : Math.abs(x)));
    const bekommt = r === Infinity && b === Infinity ? [] : Math.abs(r - b) <= this.KNAPP ? [0, 1] : [r < b ? 0 : 1];
    bekommt.forEach(s => { this.punkte[s]++; });
    this.punkteZeigen();
    this.sage(!bekommt.length ? 'Keiner hat getippt' : bekommt.length === 2 ? 'Punkt für beide!' : `${this.NAMEN[bekommt[0]]} punktet!`);
    this.bildZeigen();
    const [x, y] = this.punkte;
    const wer = x > y ? 0 : 1, zuEnde = Math.max(x, y) >= this.PUNKTE && x !== y;
    // Weiter geht es erst auf Knopfdruck (Tom), damit man sich das Ergebnis in Ruhe ansehen kann
    const knopf = this.el.querySelector('#bt-weiter');
    knopf.focus({ preventScroll: true });
    knopf.addEventListener('click', () => {
      if (!zuEnde) { this.runde(); return; }
      this.sieger = wer;
      this.bildWeg();
      this.sage(`${this.NAMEN[wer]} gewinnt!`);
      const a = Ton.jetzt() + 0.05;
      [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', a + i * 0.13));
      this.spaeter(() => this.tafel(`<h3>${this.NAMEN[wer]} gewinnt!</h3><p>${Math.max(x, y)} : ${Math.min(x, y)} Punkte</p>`), 2.6);
    }, { once: true });
  },

  /* Abstand in Worten: Hundertstel sagen Kindern mehr als „0,03 s“; ab einem Schlag in Schlägen */
  text(x) {
    if (x === null) return '';
    const h = Math.round(Math.abs(x) * 100), n = Math.abs(x) / this.schlag, wann = x < 0 ? 'zu früh' : 'zu spät';
    if (!h) return 'genau auf der 1';
    if (n < 1) return `${h} Hundertstel ${wann}`;
    const r = Math.round(n * 2) / 2;
    return `${String(r).replace('.', ',')} ${r === 1 ? 'Schlag' : 'Schläge'} ${wann}`;
  },
  urteil(x) {
    if (x === null) return 'Nicht getippt';
    const a = Math.abs(x);
    return a <= 0.03 ? 'Perfekt!' : a <= this.NAH ? 'Super nah!' : a <= this.GUT ? 'Gut!' : a <= this.schlag / 2 ? 'Knapp daneben' : 'Daneben';
  },
  /* Je Kind eine Spur. Der Maßstab ist IMMER gleich: Mitte = die 1, Ränder = ein ganzer Schlag davor (4) und danach (2).
     So sieht knapp auch knapp aus (vorher passte sich die Lupe dem größten Fehler an – Tom: „sau weit weg“). */
  bildZeigen() {
    const W = 460, M = W / 2, R = 200, x = s => M + s / this.schlag * R, breite = s => s / this.schlag * R;
    const spur = (t, s) => {
      const y = 78 + s * 66, f = this.FARBEN[s], dunkel = s ? '#1d4ed8' : '#c02626';
      let g = `<text x="14" y="${y - 21}" font-size="18" font-weight="800" fill="${dunkel}">${this.NAMEN[s]}: ${this.urteil(t)}</text>
        <text x="${W - 14}" y="${y - 21}" font-size="15" font-weight="600" text-anchor="end" fill="#4a3d78">${this.text(t)}</text>
        <rect x="14" y="${y - 13}" width="${W - 28}" height="26" rx="13" fill="#e6e0f8"/>
        <rect x="${M - breite(this.GUT)}" y="${y - 13}" width="${2 * breite(this.GUT)}" height="26" fill="#bfe8d3"/>
        <rect x="${M - breite(this.NAH)}" y="${y - 13}" width="${2 * breite(this.NAH)}" height="26" fill="#5fcf9b"/>
        <line x1="${M}" x2="${M}" y1="${y - 13}" y2="${y + 13}" stroke="#0b7a53" stroke-width="3"/>`;
      if (t === null) return g;
      if (Math.abs(t) <= this.schlag) return g + `<circle cx="${x(t)}" cy="${y}" r="10" fill="${f}" stroke="#fff" stroke-width="3"/>`;
      const r = t < 0 ? -1 : 1, px = M + r * 204;                     // weiter weg als ein Schlag: Pfeil am Rand
      return g + `<path d="M${px + r * 10} ${y}L${px - r * 8} ${y - 10}V${y + 10}Z" fill="${f}" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>`;
    };
    const p = this.el.querySelector('.bt-bild');
    p.innerHTML = `<svg viewBox="0 0 ${W} 166" role="img" aria-label="${this.tipps.map((t, s) => `${this.NAMEN[s]}: ${this.urteil(t)} ${this.text(t)}`).join('. ')}">
        <text x="${M}" y="24" font-size="26" font-weight="800" text-anchor="middle" fill="#0b7a53">1</text>
        <text x="${M - R}" y="22" font-size="17" font-weight="700" text-anchor="middle" fill="#8f7ccb">4</text><text x="${M + R}" y="22" font-size="17" font-weight="700" text-anchor="middle" fill="#8f7ccb">2</text>
        <text x="${M - 28}" y="22" font-size="13" text-anchor="end" fill="#6b5aa8">← zu früh</text><text x="${M + 28}" y="22" font-size="13" fill="#6b5aa8">zu spät →</text>
        ${this.tipps.map(spur).join('')}</svg>
      <button type="button" class="primary" id="bt-weiter">Weiter</button>`;
    p.hidden = false;
  },

  /* ---------- Bild ---------- */
  zeichnen(t) {
    const g = this.canvas.getContext('2d'), { b, h } = this;
    const { boden, m } = ZuZweit.landschaft(g, b, h);
    if (this.phase === 'laeuft') {
      const s = this.jetztSchlag(), zaehlt = s < this.VOR, pause = this.STUFEN[this.stufe].pause;
      if (s >= -0.05) {
        // Beim Einzählen pulst der Kreis, in der Stille steht alles still
        this.sage(zaehlt ? `${this.NAMEN[this.dran]}: zähl mit!` : `Psst … ${pause === 1 ? '1 Takt' : `${pause} Takte`} still!`);
        const puls = zaehlt ? 1 - Math.max(0, s) % 1 : 0;
        g.fillStyle = zaehlt ? 'rgba(255,255,255,.12)' : 'rgba(240,171,252,.18)';
        g.beginPath(); g.arc(b / 2, h * 0.46, h * (0.14 + puls * 0.03), 0, 7); g.fill();
        g.fillStyle = zaehlt ? '#fff' : '#f5d0fe'; g.font = `800 ${h * 0.17}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(zaehlt ? String(Math.floor(Math.max(0, s)) % 4 + 1) : '?', b / 2, h * 0.465);
        g.textBaseline = 'alphabetic';
      }
    }
    const rand = Math.max(56 * m, b * 0.14);
    [rand, b - rand].forEach((x, i) => this.kind(g, x, boden, m, i, t));
  },
  /* Kind hinter einem großen Knopf; wer dran ist, trägt eine Augenbinde */
  kind(g, x, y, m, s, t) {
    const [hell, dunkel] = s === 0 ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1d4ed8'];
    const jubel = this.sieger === s, traurig = this.sieger === 1 - s, tippt = Math.max(0, 1 - (t - this.tippZeit[s]) / 0.25);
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
    if (this.dran === s) {
      g.fillStyle = '#f5d0fe'; g.beginPath(); g.roundRect(-24, -90, 48, 15, 5); g.fill();
      g.beginPath(); g.moveTo(-22, -84); g.lineTo(-38, -92); g.lineTo(-35, -82); g.lineTo(-39, -72); g.fill();
    }
    // Säule mit Knopf
    g.fillStyle = '#8b6be8'; g.beginPath(); g.roundRect(24, -34, 32, 34, 4); g.fill();
    g.fillStyle = '#f5d0fe'; g.beginPath(); g.roundRect(20, -38, 40, 7, 3); g.fill();
    g.fillStyle = tippt ? '#fff' : hell; g.beginPath(); g.ellipse(40, -38, 14, tippt ? 4 : 9, 0, Math.PI, 0); g.fill();
    if (jubel) [[-15, -34], [15, 34]].forEach(([a, e]) => { strich(dunkel, 11, a, -50, e, -76); kreis(e, -76, 7.5, '#fcd7b6'); });
    else {
      strich(dunkel, 11, -14, -50, -22, -30); kreis(-22, -28, 7, '#fcd7b6');
      const hy = -62 + tippt * 16; strich(dunkel, 11, 14, -50, 36, hy); kreis(39, hy, 7.5, '#fcd7b6');
    }
    g.restore();
  },
};
