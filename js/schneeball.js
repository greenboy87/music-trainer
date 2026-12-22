/* Schneeballschlacht (Tom, 22.12.2026): höher, gleich oder tiefer? Zwei Kinder an einem iPad oder eins gegen den Wichtel.
   Zwei Töne erklingen; wer zuerst richtig tippt, trifft den anderen. Wer falsch tippt, wird selbst getroffen – raten
   lohnt sich also nicht. Nach TREFFER Treffern ist man ein Schneemann. Rahmen und Regeln: weihnachten.js. */
const Schneeball = {
  TREFFER: 5,
  STUFEN: [{ name: 'Leicht', info: 'große Sprünge', von: 7, bis: 12 }, { name: 'Mittel', info: 'kleine Sprünge', von: 3, bis: 5 }, { name: 'Schwer', info: 'ganz nah', von: 1, bis: 2 }],
  /* Wichtel: Reaktionszeit in Sekunden nach dem zweiten Ton und wie oft er richtig liegt */
  WICHTEL: { von: 1.3, bis: 2.8, richtig: 0.8 },
  /* Richtung des zweiten Tons: 1 höher, 0 gleich, -1 tiefer */
  WORT: { 1: 'höher', '-1': 'tiefer' },
  stufe: 0,
  zuZweit: true,
  FLUG: 0.55,

  /* Ein Pfeil für alle drei Antworten, per CSS gedreht: hoch, geradeaus, runter. Steht still, Bewegung verwirrt (Tom) */
  PFEIL: '<span class="sb-pfeil" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 12.500h11V8.200c0-2.200 2.500-3.300 4.100-1.800l8.300 7.900c1 1 1 2.500 0 3.500l-8.300 7.900c-1.600 1.500-4.100.4-4.100-1.800v-4.400H5c-1.400 0-2.500-1.100-2.500-2.500v-2c0-1.400 1.100-2.500 2.500-2.500z"/></svg></span>',

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    const feld = (s, name) => `<div class="wn-seitenfeld" data-seite="${s}"><strong>${name}</strong>
      <button type="button" data-richtung="1" aria-label="${name}: höher">${this.PFEIL}<span>Höher</span></button>
      <button type="button" data-richtung="0" aria-label="${name}: gleich">${this.PFEIL}<span>Gleich</span></button>
      <button type="button" data-richtung="-1" aria-label="${name}: tiefer">${this.PFEIL}<span>Tiefer</span></button></div>`;
    el.innerHTML = `<section class="card wn-schlitten">
      <div class="wn-buehne wn-schlacht"><canvas aria-label="Zwei Kinder bei der Schneeballschlacht"></canvas>
        <div class="wn-anzeige"><span></span><button type="button" class="small" id="wn-stopp">Abbrechen</button></div>
        <p class="wn-ansage" aria-live="polite"></p><div class="wn-tafel"></div></div>
      <div class="wn-felder">${feld(0, 'Rot')}${feld(1, 'Blau')}</div></section>`;
    this.canvas = el.querySelector('canvas');
    this.buehne = el.querySelector('.wn-buehne');
    const groesse = () => {
      const r = this.buehne.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      this.b = r.width; this.h = r.height;
      this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
      this.canvas.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
    };
    groesse();
    window.addEventListener('resize', groesse);
    el.querySelectorAll('[data-richtung]').forEach(b => {
      const tipp = () => this.antwort(Number(b.closest('[data-seite]').dataset.seite), Number(b.dataset.richtung));
      b.addEventListener('pointerdown', e => { e.preventDefault(); tipp(); });
      b.addEventListener('click', e => { if (e.detail === 0) tipp(); });
    });
    el.querySelector('#wn-stopp').addEventListener('click', () => this.abbrechen());
    const TASTEN = { w: [0, 1], a: [0, 0], s: [0, -1], arrowup: [1, 1], arrowleft: [1, 0], arrowdown: [1, -1] };
    const taste = e => {
      const t = TASTEN[e.key.toLowerCase()];
      if (!t || e.repeat || e.metaKey || e.ctrlKey || this.phase === 'wahl') return;
      e.preventDefault();
      this.antwort(this.zuZweit ? t[0] : 0, t[1]);
    };
    document.addEventListener('keydown', taste);
    this.flocken = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, v: 0.03 + Math.random() * 0.06 }));
    let bild = 0;
    const schritt = () => { this.zeichnen(); bild = requestAnimationFrame(schritt); };
    App.beimAufraeumen(() => {
      this.lauf++; cancelAnimationFrame(bild);
      window.removeEventListener('resize', groesse);
      document.removeEventListener('keydown', taste);
    });
    this.nullen();
    this.tafel();
    schritt();
  },

  nullen() { this.treffer = [0, 0]; this.wurf = null; this.getroffen = [-9, -9]; this.noten = null; this.sieger = -1; },
  jetzt() { return performance.now() / 1000; },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  sage(text) { this.el.querySelector('.wn-ansage').textContent = text; },
  name(s) { return s === 0 ? 'Rot' : this.zuZweit ? 'Blau' : 'Der Wichtel'; },
  felder() {
    this.el.querySelectorAll('.wn-seitenfeld').forEach((f, s) => {
      const wichtel = s === 1 && !this.zuZweit;
      f.querySelector('strong').textContent = s === 0 ? (this.zuZweit ? 'Rot' : 'Du') : wichtel ? 'Wichtel' : 'Blau';
      f.classList.toggle('wichtel', wichtel);
      f.querySelectorAll('button').forEach(b => { b.disabled = wichtel || this.phase === 'wahl'; });
    });
  },

  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.sage('');
    this.felder();
    this.el.querySelector('#wn-stopp').hidden = true;
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${ergebnis || `<p>Höher, gleich, tiefer? Schnell tippen und werfen!</p>`}
      <div class="wn-wahl">${['Zu zweit', 'Gegen den Wichtel'].map((n, i) => `<button type="button" data-modus="${i}" aria-pressed="${(i === 0) === this.zuZweit}">${n}</button>`).join('')}</div>
      <div class="wn-wahl">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    const gruppe = (attr, setzen) => t.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener('click', () => {
      setzen(Number(b.dataset[attr]));
      t.querySelectorAll(`[data-${attr}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      this.felder();
    }));
    gruppe('modus', i => { this.zuZweit = i === 0; });
    gruppe('stufe', i => { this.stufe = i; });
    t.querySelector('#wn-los').addEventListener('click', () => this.start());
  },
  start() {
    this.lauf++;
    this.nullen();
    this.phase = 'pause';
    this.el.querySelector('.wn-tafel').hidden = true;
    this.el.querySelector('#wn-stopp').hidden = false;
    this.felder();
    Ton.audio();
    this.sage('Achtung …');
    this.spaeter(() => this.runde(), 0.9);
  },
  abbrechen() { this.lauf++; Ton.stopp(); this.nullen(); this.tafel(); },

  runde() {
    const s = this.STUFEN[this.stufe], weit = zahl(s.von, s.bis);
    this.richtung = [1, 1, 0, -1, -1][zahl(0, 4)];      // gleich kommt etwas seltener
    const erster = this.richtung > 0 ? zahl(60, 79 - weit) : this.richtung < 0 ? zahl(60 + weit, 79) : zahl(60, 79);
    this.toene = [erster, erster + this.richtung * weit];
    this.vorspielen();
  },
  /* Antworten zählen erst ab dem zweiten Ton. Traut sich 7 Sekunden keiner, erklingen die Töne noch einmal */
  vorspielen() {
    Ton.stopp();
    this.phase = 'hoeren';
    this.sage('Hör zu …');
    const t0 = Ton.jetzt() + 0.06, start = this.jetzt() + 0.06;
    this.toene.forEach((m, i) => Ton.anschlag(m, 'klavier', t0 + i * 0.8, 1.2)(t0 + i * 0.8 + 0.7));
    this.noten = { start, loesung: false };
    const runde = this.nr = (this.nr || 0) + 1;
    const wenn = fn => () => { if (this.nr === runde && this.phase === 'offen') fn(); };
    this.spaeter(() => { if (this.nr === runde) { this.phase = 'offen'; this.sage('Wirf!'); } }, 0.9);
    if (!this.zuZweit) {
      const w = this.WICHTEL;
      this.spaeter(wenn(() => this.antwort(1, Math.random() < w.richtig ? this.richtung : mische([1, 0, -1].filter(r => r !== this.richtung))[0], true)), 0.9 + w.von + Math.random() * (w.bis - w.von));
    }
    this.spaeter(wenn(() => this.vorspielen()), 7.9);
  },

  antwort(seite, richtung, vomWichtel = false) {
    if (this.phase !== 'offen' || (seite === 1 && !this.zuZweit && !vomWichtel)) return;
    this.phase = 'wurf';
    this.noten.loesung = true;
    const richtig = richtung === this.richtung, werfer = richtig ? seite : 1 - seite, ziel = 1 - werfer;
    const war = this.richtung ? `Der Ton war ${this.WORT[this.richtung]}.` : 'Die Töne waren gleich.';
    this.sage(richtig ? `${this.name(seite)} trifft! ${war}` : `Daneben, ${this.name(seite)}! ${war}`);
    this.wurf = { start: this.jetzt(), werfer };
    this.spaeter(() => {
      this.treffer[ziel]++;
      this.getroffen[ziel] = this.jetzt();
      this.wurf = null;
      this.platsch();
      if (this.treffer[ziel] < this.TREFFER) { this.spaeter(() => this.runde(), 1.7); return; }
      this.sieger = werfer;
      Ton.stopp();
      const t = Ton.jetzt() + 0.25;
      [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', t + i * 0.13));
      this.sage(`${this.name(ziel)} ist ein Schneemann!`);
      this.spaeter(() => this.tafel(`<h3>${this.zuZweit ? `${this.name(werfer)} gewinnt!` : werfer === 0 ? 'Du gewinnst!' : 'Der Wichtel gewinnt!'}</h3><p>${this.treffer[1]} : ${this.treffer[0]} Treffer</p>`), 2.6);
    }, this.FLUG);
  },
  platsch() {
    const c = Ton.audio(), t = c.currentTime, q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    q.buffer = Ton.rauschen();
    f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.18);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    q.connect(f).connect(g).connect(Ton.ausgang);
    q.start(t); q.stop(t + 0.23);
  },

  /* ---------- Bild ---------- */
  zeichnen() {
    const g = this.canvas.getContext('2d'), { b, h } = this, t = this.jetzt();
    if (!b) return;
    const boden = h * 0.84, m = Math.min(h / 250, b / 400, 1.5);
    const himmel = g.createLinearGradient(0, 0, 0, h);
    himmel.addColorStop(0, '#0b1033'); himmel.addColorStop(0.6, '#2c2a6b'); himmel.addColorStop(1, '#6d5bb0');
    g.fillStyle = himmel; g.fillRect(0, 0, b, h);
    g.fillStyle = '#4a4590'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= b + 12; x += 12) g.lineTo(x, h * 0.62 + Math.sin(x / 160 + 1) * h * 0.06);
    g.lineTo(b, h); g.fill();
    for (let i = 0; i < b / 95; i++) Schlittenfahrt.tanne(g, i * 95 + 30, boden + 3, (0.6 + (i * 7) % 5 * 0.1) * Math.max(0.8, m), '#2f5d57');
    g.fillStyle = '#f3f5ff'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, boden);
    g.quadraticCurveTo(b * 0.25, boden - 8, b * 0.5, boden + 4); g.quadraticCurveTo(b * 0.75, boden + 12, b, boden - 2); g.lineTo(b, h); g.fill();

    const xs = [Math.max(48 * m, b * 0.15), b - Math.max(48 * m, b * 0.15)], fuss = boden + h * 0.09;
    [0, 1].forEach(s => this.kind(g, xs[s], fuss, m, s, t));
    this.toeneMalen(g, b, h, t);

    if (this.wurf) {
      const p = Math.min(1, (t - this.wurf.start) / this.FLUG), w = this.wurf.werfer, r = s => (s === 0 ? 1 : -1);
      const x0 = xs[w] + 26 * m * r(w), x1 = xs[1 - w], y0 = fuss - 92 * m, y1 = fuss - 74 * m;
      const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * h * 0.22;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10 * m, 0, 7); g.fill();
      g.fillStyle = '#c7d2fe'; g.beginPath(); g.arc(x + 2.5 * m, y + 3 * m, 5 * m, 0, 7); g.fill();
    }
    [0, 1].forEach(s => {
      const v = t - this.getroffen[s];
      if (v > 0.6) return;
      g.fillStyle = `rgba(255,255,255,${1 - v / 0.6})`;
      for (let i = 0; i < 12; i++) { const a = i * 0.524; g.beginPath(); g.arc(xs[s] + Math.cos(a) * v * 130 * m, fuss - 74 * m + Math.sin(a) * v * 90 * m + v * v * 120 * m, (6 - v * 6) * m + 1, 0, 7); g.fill(); }
    });
    g.fillStyle = 'rgba(255,255,255,.85)';
    this.flocken.forEach(f => { g.beginPath(); g.arc((f.x * b + Math.sin(t + f.y * 9) * 8 + b) % b, (f.y + t * f.v) % 1 * h, f.r, 0, 7); g.fill(); });
  },
  /* Zwei Noten in der Mitte: beim Hören gleich hoch, erst nach der Antwort zeigt die zweite, wohin es ging */
  toeneMalen(g, b, h, t) {
    if (!this.noten || this.phase === 'wahl') return;
    const v = t - this.noten.start, r = Math.min(20, b * 0.035);
    [0, 1].forEach(i => {
      const an = v > i * 0.8 && v < i * 0.8 + 0.6;
      const y = h * 0.42 + (i && this.noten.loesung ? -this.richtung * h * 0.13 : 0), x = b / 2 + (i ? 1 : -1) * r * 2;
      g.fillStyle = an ? '#fde047' : v > i * 0.8 ? '#e9d5ff' : 'rgba(233,213,255,.3)';
      g.strokeStyle = g.fillStyle; g.lineWidth = r * 0.22;
      g.beginPath(); g.ellipse(x, y, r * (an ? 1.15 : 0.95), r * (an ? 0.9 : 0.72), -0.35, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x + r * 0.82, y - r * 0.2); g.lineTo(x + r * 0.82, y - r * 2.6); g.stroke();
    });
  },
  /* Kopf und Mütze, Blick nach rechts, Kopfmitte bei (0, -80) – nutzt auch die Schlittenfahrt */
  gesicht(g, froh = true) {
    const kreis = (cx, cy, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    kreis(0, -80, 23, '#fcd7b6');
    if (!froh) return;
    kreis(1, -82, 3, '#1e293b'); kreis(14, -82, 3, '#1e293b');
    kreis(-6, -73, 4, 'rgba(244,114,114,.45)'); kreis(18, -73, 3.5, 'rgba(244,114,114,.45)');
    g.lineCap = 'round'; g.strokeStyle = '#9f3a38'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(8, -76, 7, 0.35, Math.PI - 0.35); g.stroke();
  },
  muetze(g, farbe, wichtel = false) {
    g.fillStyle = farbe; g.beginPath(); g.moveTo(-23, -96); g.bezierCurveTo(-22, -126, 4, -132, wichtel ? -4 : 8, wichtel ? -142 : -128); g.bezierCurveTo(16, -124, 23, -112, 23, -96); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-26, -102, 52, 11, 5.5); g.fill();
    g.beginPath(); g.arc(wichtel ? -4 : 8, wichtel ? -143 : -130, 7, 0, 7); g.fill();
  },
  /* Kind (0 = rot links, 1 = blau rechts bzw. grüner Wichtel). Mit jedem Treffer mehr Schnee, am Schluss Schneemann */
  kind(g, x, y, m, s, t) {
    const n = this.treffer[s], v = t - this.getroffen[s];
    const wichtel = s === 1 && !this.zuZweit;
    const [hell, dunkel] = s === 0 ? ['#ef4444', '#b91c1c'] : wichtel ? ['#22c55e', '#15803d'] : ['#3b82f6', '#1d4ed8'];
    const jubel = this.sieger === s ? Math.abs(Math.sin(t * 7)) * 14 : 0;
    g.save();
    g.translate(x + (v < 0.4 ? (s === 0 ? -1 : 1) * Math.sin(v / 0.4 * Math.PI) * 9 * m : 0), y - jubel * m);
    g.scale(s === 0 ? m : -m, m);                 // Blau ist gespiegelt, beide schauen zur Mitte
    g.lineCap = 'round';
    const kreis = (cx, cy, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    const muetze = () => this.muetze(g, hell, wichtel);
    if (n >= this.TREFFER) {
      g.strokeStyle = '#a5b4fc'; g.lineWidth = 1.5;
      [[-24, 30], [-74, 23]].forEach(([cy, r]) => { kreis(0, cy, r, '#fff'); g.stroke(); });
      [-34, -22, -10].forEach(cy => kreis(6, cy, 2.6, '#1e293b'));
      kreis(3, -80, 2.8, '#1e293b'); kreis(14, -80, 2.8, '#1e293b');
      g.fillStyle = '#f97316'; g.beginPath(); g.moveTo(9, -76); g.lineTo(32, -71); g.lineTo(9, -69); g.fill();
      g.strokeStyle = '#1e293b'; g.lineWidth = 2; g.beginPath(); g.arc(9, -62, 6, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.strokeStyle = '#78350f'; g.lineWidth = 4; g.beginPath(); g.moveTo(-26, -36); g.lineTo(-46, -56); g.moveTo(26, -36); g.lineTo(46, -52); g.stroke();
      g.strokeStyle = dunkel; g.lineWidth = 8; g.beginPath(); g.moveTo(-16, -53); g.lineTo(16, -53); g.stroke();
      muetze();
      g.restore();
      return;
    }
    // Beine, Jacke, Arme
    g.strokeStyle = '#312e81'; g.lineWidth = 13; g.beginPath(); g.moveTo(-9, -20); g.lineTo(-9, -5); g.moveTo(9, -20); g.lineTo(9, -5); g.stroke();
    g.strokeStyle = '#78350f'; g.lineWidth = 10; g.beginPath(); g.moveTo(-10, -2); g.lineTo(-3, -2); g.moveTo(8, -2); g.lineTo(16, -2); g.stroke();
    g.fillStyle = hell; g.beginPath(); g.roundRect(-21, -60, 42, 44, 15); g.fill();
    const wirft = this.wurf?.werfer === s, a = wirft ? Math.min(1, (t - this.wurf.start) / 0.18) : 0;
    const arm = (x0, x1, y1) => { g.strokeStyle = dunkel; g.lineWidth = 11; g.beginPath(); g.moveTo(x0, -49); g.lineTo(x1, y1); g.stroke(); kreis(x1, y1, 7.5, '#fde68a'); };
    if (jubel) { arm(-16, -32, -78); arm(16, 32, -78); } else { arm(-16, -29, -30); arm(16, wirft ? 20 + a * 18 : 31, wirft ? -86 + a * 34 : -40); }
    // Kopf
    const autsch = v < 0.9;
    this.gesicht(g, !autsch);
    if (autsch) {
      g.strokeStyle = '#1e293b'; g.lineWidth = 2.6;
      [[1, 1], [14, -1]].forEach(([cx, r]) => { g.beginPath(); g.moveTo(cx - 3 * r, -86); g.lineTo(cx + 3 * r, -82.500); g.lineTo(cx - 3 * r, -79); g.stroke(); });
      kreis(8, -69, 4, '#7f1d1d');
    } else {
    }
    if (wichtel) { g.fillStyle = '#fcd7b6'; g.beginPath(); g.moveTo(-20, -86); g.lineTo(-37, -92); g.lineTo(-20, -74); g.fill(); }
    g.strokeStyle = '#facc15'; g.lineWidth = 9; g.beginPath(); g.moveTo(-14, -57); g.lineTo(14, -57); g.stroke();
    muetze();
    // Schnee bleibt hängen
    [[[-8, -104, 10], [8, -106, 9]], [[-19, -55, 8], [18, -53, 8]], [[-6, -36, 10], [10, -28, 9]], [[-17, -82, 9], [-12, -70, 7], [0, -24, 11]]].slice(0, n).flat().forEach(k => kreis(...k, '#fff'));
    if (n) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 1, 18 + n * 6, 4 + n * 3, 0, Math.PI, 0); g.fill(); }
    g.restore();
  },
};
