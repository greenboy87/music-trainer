/* Blind tippen (Tom, 22.12.2026), Spiel aus der Kategorie „Zu zweit“ (zuzweit.js).
   Zwei Takte zählen in einem zufälligen Tempo ein (Tom: so fasst man das Tempo besser), dann ist es 1, 2 oder 4 Takte still, und man tippt auf die nächste 1.
   Nacheinander, in einer Runde beide im selben Tempo; wer anfängt, wechselt. Das Ergebnis erscheint erst nach beiden
   Tipps, damit der Zweite nichts daraus ablesen kann. In der Stille bewegt sich nichts im Bild, was den Takt verrät.
   Die Uhr ist der Ton (AudioContext) abzüglich der Verzögerung bis zum Lautsprecher. */
const Blindtippen = {
  PUNKTE: 5,
  VOR: 8,              // Schläge Einzähler
  KNAPP: 0.01,         // Unterschied in Sekunden, bis zu dem beide den Punkt bekommen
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
  sage(text) { const a = this.el.querySelector('.wn-ansage'); if (a.textContent !== text) a.textContent = text; },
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
    t.innerHTML = `${ergebnis || '<p>Zwei Takte zählen ein, dann ist es still. Zähl im Kopf weiter und tippe genau auf die nächste 1. Ihr seid nacheinander dran, wer näher dran ist, bekommt den Punkt.</p>'}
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
    this.sage(`${this.NAMEN[s]}, mach dich bereit!`);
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
    this.sage(!bekommt.length ? 'Keiner hat getippt' : bekommt.length === 2 ? 'Gleich nah, Punkt für beide!' : `${this.NAMEN[bekommt[0]]} war näher dran!`);
    this.bildZeigen();
    const [x, y] = this.punkte;
    if (Math.max(x, y) < this.PUNKTE || x === y) { this.spaeter(() => this.runde(), 5.5); return; }
    const wer = x > y ? 0 : 1;
    this.spaeter(() => {
      this.sieger = wer;
      this.bildWeg();
      this.sage(`${this.NAMEN[wer]} gewinnt!`);
      const a = Ton.jetzt() + 0.05;
      [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', a + i * 0.13));
      this.spaeter(() => this.tafel(`<h3>${this.NAMEN[wer]} gewinnt!</h3><p>${Math.max(x, y)} : ${Math.min(x, y)} Punkte</p>`), 2.6);
    }, 4.8);
  },

  text(x) {
    if (x === null) return 'nicht getippt';
    const s = Math.abs(x).toFixed(2).replace('.', ',');
    return s === '0,00' ? 'genau auf der 1' : `${s} s zu ${x < 0 ? 'früh' : 'spät'}`;
  },
  /* Oben der ganze Ablauf (Einzähler, stille Takte, die 1 zum Tippen), unten vergrößert die Umgebung der 1 */
  bildZeigen() {
    const W = 400, xs = b => 16 + b / (this.ziel + 1.2) * (W - 32), kurz = this.ziel <= this.VOR + 4;
    let g = `<rect x="${xs(this.VOR) - 3}" y="22" width="${xs(this.ziel) - xs(this.VOR) - 3}" height="26" rx="6" fill="#e4dcfb"/>`;
    for (let b = 0; b <= this.ziel; b++) {
      const ziel = b === this.ziel, still = b >= this.VOR && !ziel;
      g += `<line x1="${xs(b)}" x2="${xs(b)}" y1="${b % 4 ? 30 : 24}" y2="46" stroke="${ziel ? '#0f9f6e' : still ? '#a897dc' : '#1e1633'}" stroke-width="${ziel ? 4 : 2}"/>`;
      if (!still || kurz || b % 4 === 0) g += `<text x="${xs(b)}" y="16" text-anchor="middle" font-size="${ziel ? 16 : 13}" font-weight="${ziel || !still ? 800 : 500}" fill="${ziel ? '#0f9f6e' : still ? '#8f7ccb' : '#1e1633'}">${b % 4 + 1}</text>`;
    }
    this.tipps.forEach((x, s) => {
      if (x === null) return;
      const px = Math.min(W - 6, xs(this.ziel + x / this.schlag));
      g += `<path d="M${px} 47l-5 9h10z" fill="${this.FARBEN[s]}"/>`;
    });
    // Lupe: links zu früh, rechts zu spät
    const weit = Math.max(0.2, ...this.tipps.map(x => Math.abs(x || 0))) * 1.12, xl = x => W / 2 + x / weit * (W / 2 - 26);
    g += `<path d="M${xs(this.ziel) - 6} 60L20 72M${xs(this.ziel) + 6} 60L${W - 20} 72" stroke="#cfc4fb" stroke-width="1.5"/>
      <rect x="10" y="72" width="${W - 20}" height="82" rx="10" fill="#efeafd"/>
      <text x="20" y="88" font-size="12" fill="#6b5aa8">zu früh</text><text x="${W - 20}" y="88" font-size="12" text-anchor="end" fill="#6b5aa8">zu spät</text>
      <line x1="${W / 2}" x2="${W / 2}" y1="76" y2="150" stroke="#0f9f6e" stroke-width="4"/>`;
    this.tipps.forEach((x, s) => {
      const y = 107 + s * 28, f = this.FARBEN[s];
      g += `<line x1="24" x2="${W - 24}" y1="${y}" y2="${y}" stroke="${f}" opacity=".3"/>`;
      if (x !== null) g += `<line x1="${W / 2}" x2="${xl(x)}" y1="${y}" y2="${y}" stroke="${f}" stroke-width="3"/><circle cx="${xl(x)}" cy="${y}" r="8" fill="${f}" stroke="#fff" stroke-width="2"/>`;
    });
    const p = this.el.querySelector('.bt-bild');
    p.innerHTML = `<svg viewBox="0 0 ${W} 158" role="img" aria-label="Rot ${this.text(this.tipps[0])}, Blau ${this.text(this.tipps[1])}">${g}</svg>
      <div class="bt-werte">${this.tipps.map((x, s) => `<span style="color:${s ? '#1d4ed8' : '#c02626'}">${this.NAMEN[s]}: ${this.text(x)}</span>`).join('')}</div>`;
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
        this.sage(zaehlt ? `${this.NAMEN[this.dran]}: zähl mit!` : `Psst … ${pause === 1 ? '1 Takt' : `${pause} Takte`} Pause, dann auf die 1!`);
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
