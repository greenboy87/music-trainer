/* Ton-Memory (Tom, 22.12.2026), Spiel aus der Kategorie „Zu zweit“ (zuzweit.js).
   Hinter jeder Karte steckt eine kleine Melodie oder ein Ton. Abwechselnd zwei Karten aufdecken; klingen beide gleich,
   behält man das Paar und ist nochmal dran. Aufgedeckt sieht man nur einen Lautsprecher (sonst wäre es ein
   Bilder-Memory) – die Noten erscheinen erst, wenn das Paar gefunden ist. */
const Tonmemory = {
  /* Melodien als Stufen (c¹ = 0), lauter gleich lange Töne */
  STUFEN: [
    { name: 'Leicht', info: '6 Melodien', paare: 6, toene: [[0, 2, 4, 7], [7, 4, 2, 0], [4, 4, 4, 4], [0, 7, 0, 7], [0, 0, 7], [4, 3, 2, 1, 0], [2, 3, 2]] },
    { name: 'Mittel', info: '8 ähnliche', paare: 8, toene: [[0, 1, 2, 0], [0, 2, 1, 0], [0, 1, 2, 4], [4, 2, 1, 0], [4, 3, 2, 4], [4, 5, 6, 7], [7, 6, 5, 4], [0, 2, 4, 2], [2, 1, 0, 2], [4, 4, 5, 4], [0, 0, 4, 4], [7, 7, 4, 4]] },
    { name: 'Schwer', info: 'einzelne Töne', paare: 8, toene: [[0], [1], [2], [3], [4], [5], [6], [7]] },
  ],
  /* Bei jedem Zug ein anderes Instrument (Tom), Klänge vom Klavier der App. Beide Karten eines Zugs klingen gleich,
     sonst würde man Klangfarben statt Tonhöhen vergleichen – und das Instrument verriete das Paar.
     Ohne Synth-Bass: der klingt eine Oktave tiefer. */
  KLAENGE: Object.keys(Ton.KLAENGE).filter(k => k !== 'synthbass'),
  TEMPO: 0.32,         // Sekunden je Ton
  NAMEN: ['Rot', 'Blau'],
  stufe: 0,

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    el.innerHTML = `<section class="card wn-schlitten">
      <div class="wn-buehne tm-buehne"><canvas aria-label="Rot und Blau spielen Ton-Memory"></canvas>
        <div class="wn-anzeige"><span></span><button type="button" class="small" id="wn-stopp">Abbrechen</button></div>
        <p class="wn-ansage" aria-live="polite"></p>
        ${this.NAMEN.map((n, s) => `<div class="tm-stand" data-seite="${s}"><strong>0</strong><span>Paare</span></div>`).join('')}</div>
      <div class="tm-feld"><div class="tm-karten"></div><div class="wn-tafel"></div></div></section>`;
    el.querySelector('#wn-stopp').addEventListener('click', () => { this.lauf++; Ton.stopp(); this.neu(); this.tafel(); });
    el.querySelector('.tm-karten').addEventListener('click', e => { const k = e.target.closest('.tm-karte'); if (k) this.aufdecken(Number(k.dataset.nr)); });
    App.beimAufraeumen(() => { this.lauf++; });
    this.neu();
    this.tafel();
    ZuZweit.leinwand(this);
  },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  sage(text) { this.el.querySelector('.wn-ansage').textContent = text; },

  /* Karten mischen und verdeckt auslegen */
  neu() {
    const st = this.STUFEN[this.stufe];
    this.karten = mische(mische(st.toene).slice(0, st.paare).flatMap(t => [t, t])).map(toene => ({ toene, art: '' }));
    this.offen = [];
    this.punkte = [0, 0];
    this.dran = 0;
    this.sieger = -1;
    this.el.querySelector('.tm-karten').innerHTML = this.karten.map((_, i) => `<button type="button" class="tm-karte" data-nr="${i}"></button>`).join('');
    this.karten.forEach((_, i) => this.karteZeigen(i));
    this.standZeigen();
  },
  /* art: '' verdeckt, 'offen' (Farbe von dem, der dran ist), 'rot'/'blau' gefunden */
  karteZeigen(i) {
    const k = this.karten[i], b = this.el.querySelector(`[data-nr="${i}"]`), weg = k.art === '0' || k.art === '1';
    b.className = `tm-karte${k.art === 'offen' ? ' offen' : ''}${weg ? ' weg' : ''}`;
    b.dataset.seite = weg ? k.art : this.dran;
    b.innerHTML = weg ? Notenbild.noten(k.toene) : Icons.raw(k.art === 'offen' ? 'volume' : 'music');
    b.setAttribute('aria-label', `Karte ${i + 1}, ${weg ? `gefunden von ${this.NAMEN[k.art]}` : k.art === 'offen' ? 'offen' : 'verdeckt'}`);
  },
  standZeigen() {
    this.el.querySelectorAll('.tm-stand').forEach((s, i) => {
      s.querySelector('strong').textContent = this.punkte[i];
      s.querySelector('span').textContent = this.punkte[i] === 1 ? 'Paar' : 'Paare';
      s.classList.toggle('dran', this.phase === 'spiel' && this.dran === i);
    });
  },

  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.sage('');
    this.standZeigen();
    this.el.querySelector('#wn-stopp').hidden = true;
    this.el.querySelector('.tm-karten').inert = true;
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${ergebnis || '<p>Deckt abwechselnd zwei Karten auf und hört genau hin. Klingen beide gleich, gehört das Paar dir und du bist nochmal dran.</p>'}
      <div class="wn-wahl">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    t.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      t.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    t.querySelector('#wn-los').addEventListener('click', () => {
      this.lauf++;
      this.phase = 'spiel';
      this.neu();
      t.hidden = true;
      this.el.querySelector('#wn-stopp').hidden = false;
      this.el.querySelector('.tm-karten').inert = false;
      Ton.audio();
      this.sage('Rot fängt an');
    });
  },

  /* Spielt die Karte und gibt die Dauer in Sekunden zurück */
  abspielen(i) {
    const { toene } = this.karten[i], t = Ton.jetzt() + 0.04, lang = toene.length === 1 ? 0.9 : this.TEMPO;
    Ton.stopp();
    toene.forEach((st, n) => Ton.anschlag(Stufe.midi(st), this.klang, t + n * lang, 1.1)(t + (n + 0.92) * lang));
    const b = this.el.querySelector(`[data-nr="${i}"]`);
    b.classList.add('klingt');
    setTimeout(() => b.classList.remove('klingt'), toene.length * lang * 1000);
    return toene.length * lang;
  },

  aufdecken(i) {
    const k = this.karten[i];
    if (this.phase !== 'spiel' || this.offen.length > 1) return;
    if (k.art === 'offen') { this.abspielen(i); return; }             // erste Karte nochmal hören
    if (k.art) return;
    if (!this.offen.length) this.klang = zufall(this.KLAENGE.filter(x => x !== this.klang));
    k.art = 'offen';
    this.karteZeigen(i);
    this.offen.push(i);
    const dauer = this.abspielen(i);
    if (this.offen.length === 1) { this.sage(`${Ton.KLAENGE[this.klang]}: Wo klingt es genauso?`); return; }
    this.spaeter(() => this.vergleichen(), dauer + 0.35);
  },
  vergleichen() {
    const [a, b] = this.offen, gleich = this.karten[a].toene.join() === this.karten[b].toene.join(), wer = this.dran;
    if (gleich) {
      this.punkte[wer]++;
      [a, b].forEach(i => { this.karten[i].art = String(wer); this.karteZeigen(i); });
      this.offen = [];
      this.standZeigen();
      this.froh = { wer, bis: performance.now() / 1000 + 1.2 };
      if (this.karten.every(k => k.art)) { this.ende(); return; }
      this.sage(`Paar! ${this.NAMEN[wer]} ist nochmal dran`);
      return;
    }
    this.sage('Leider verschieden');
    this.spaeter(() => {
      this.dran = 1 - wer;
      [a, b].forEach(i => { this.karten[i].art = ''; this.karteZeigen(i); });
      this.offen = [];
      this.standZeigen();
      this.sage(`${this.NAMEN[this.dran]} ist dran`);
    }, 0.9);
  },
  ende() {
    const [r, b] = this.punkte;
    this.phase = 'ende';
    this.sieger = r === b ? 2 : r > b ? 0 : 1;                        // 2 = unentschieden, beide jubeln
    this.standZeigen();
    const text = this.sieger === 2 ? 'Unentschieden!' : `${this.NAMEN[this.sieger]} gewinnt!`;
    this.sage(text);
    const t = Ton.jetzt() + 0.3;
    [72, 76, 79, 84].forEach((m, i) => Ton.anschlag(m, 'glockenspiel', t + i * 0.13));
    this.spaeter(() => this.tafel(`<h3>${text}</h3><p>${r} : ${b} Paare</p>`), 3);
  },

  /* ---------- Bild: die beiden Kinder schauen von unten herein, wer dran ist, reckt sich ---------- */
  zeichnen(t, dt) {
    const g = this.canvas.getContext('2d'), { b, h } = this, m = Math.min(h / 125, b / 340);
    ZuZweit.landschaft(g, b, h);
    this.reck = (this.reck || [0, 0]).map((r, s) => r + ((this.phase === 'spiel' && this.dran === s ? 1 : 0) - r) * Math.min(1, dt * 7));
    const rand = Math.max(40 * m, Math.min(b * 0.11, 120));
    [rand, b - rand].forEach((x, s) => {
      const jubel = this.sieger === s || this.sieger === 2 || (this.froh?.wer === s && t < this.froh.bis);
      const [hell, dunkel] = s === 0 ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1d4ed8'];
      g.save();
      g.translate(x, h + (30 - this.reck[s] * 12) * m - (jubel ? Math.abs(Math.sin(t * 7)) * 9 * m : 0));
      g.scale(s === 0 ? m : -m, m);
      g.lineCap = 'round';
      if (jubel) [[-15, -36], [15, 36]].forEach(([a, e]) => {
        g.strokeStyle = dunkel; g.lineWidth = 11; g.beginPath(); g.moveTo(a, -48); g.lineTo(e, -76); g.stroke();
        g.fillStyle = '#fcd7b6'; g.beginPath(); g.arc(e, -77, 7.5, 0, 7); g.fill();
      });
      g.fillStyle = hell; g.beginPath(); g.roundRect(-20, -60, 40, 60, 14); g.fill();
      ZuZweit.kopf(g, s, this.sieger !== 1 - s);
      g.restore();
    });
  },
};
