/* Notenschach (Tom, 22.12.2026: „meine Kids lieben Schach“), Spiel für einen Spieler, Kategorie „Extras“ (zuzweit.js).
   Die Linien des Schachbretts heißen a–h wie die Noten. Eine Note erscheint, gesucht ist der Bauer auf dieser Linie,
   den die eigene Figur mit einem ERLAUBTEN Zug schlagen kann – das ist immer genau einer. Falsche Bauern stehen auf
   der richtigen Linie, sind aber nicht erreichbar, oder sind erreichbar, stehen aber auf der falschen Linie.
   Die Linie b ist das B (♭) und kommt nur in „Meister“ vor, damit niemand B und H verwechselt. */
const Notenschach = {
  RUNDEN: 10,
  STRAFE: 5,           // Sekunden je Fehler
  STUFEN: [
    { name: 'Leicht', info: 'Turm + Hilfe', figuren: ['turm'], bis: 6, hilfe: true, buchstaben: true },
    { name: 'Mittel', info: 'Läufer', figuren: ['laeufer'], bis: 9, buchstaben: true },
    { name: 'Schwer', info: 'Springer', figuren: ['springer'], bis: 12, buchstaben: true },
    { name: 'Meister', info: 'alle, ohne a–h', figuren: ['turm', 'laeufer', 'springer', 'dame'], bis: 12, b: true },
  ],
  FIGUR: { turm: 'der Turm', laeufer: 'der Läufer', springer: 'der Springer', dame: 'die Dame' },
  LINIEN: 'abcdefgh',
  /* Eigene Zeichnungen, 45 × 45 */
  BILDER: {
    turm: '<path d="M13 34v-3l3-3V18l-3-3V7h5v3h3V7h5v3h3V7h4v8l-3 3v10l3 3v3z"/>',
    laeufer: '<circle cx="22.500" cy="7" r="2.800"/><path d="M22.500 9.500c5.500 4 8.500 8.500 8.500 13 0 4-2.500 6-4 8.500l1 3H17l1-3c-1.500-2.500-4-4.500-4-8.500 0-4.500 3-9 8.500-13z"/><path class="ns-innen" d="M22.500 16v8M18.500 20h8"/>',
    springer: '<path d="M14 34c0-6 6-8 6.500-13-2 1.500-4 1.500-6 2.500l-3 2.500c-2 1-4.500-1.500-3.500-4 1-3 4-5 5-8 .8-2.500 2-4 4-5l.5-4 4 3.200c8 1.500 12.500 8.300 12.500 17.300 0 3-.5 6-1 8.500z"/><circle class="ns-auge" cx="18" cy="14.500" r="1.500"/><path class="ns-innen" d="M25.500 11.500c4 2.500 6 7 5.500 13"/>',
    dame: '<circle cx="9.500" cy="12" r="2.400"/><circle cx="17.500" cy="8" r="2.400"/><circle cx="27.500" cy="8" r="2.400"/><circle cx="35.500" cy="12" r="2.400"/><path d="M9.500 13l5 8 3-12 5 11 5-11 3 12 5-8-4 21h-18z"/>',
    koenig: '<path class="ns-kreuz" d="M22.500 4v9M18.500 7.500h8"/><path d="M14 34l-1-4c-6-6-5-15 3-15 3 0 5.500 1.500 6.500 4 1-2.500 3.500-4 6.500-4 8 0 9 9 3 15l-1 4z"/>',
    bauer: '<circle cx="22.500" cy="15" r="7"/><path d="M18 21h9c0 5 1.500 8.500 5 13H13c3.500-4.500 5-8 5-13z"/><circle class="ns-auge" cx="20" cy="14.500" r="1.300"/><circle class="ns-auge" cx="25" cy="14.500" r="1.300"/>',
  },
  stufe: 0,

  bild(art) { return `<svg viewBox="0 0 45 45" aria-hidden="true">${this.BILDER[art]}<rect x="10.500" y="34" width="24" height="5" rx="2"/></svg>`; },
  merker() { try { return JSON.parse(localStorage.getItem('musiktrainer-notenschach')) || {}; } catch { return {}; } },

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    el.innerHTML = `<section class="card ns-spiel">
      <div class="ns-brettrand"><div class="ns-brett"></div><div class="wn-tafel"></div></div>
      <div class="ns-seite"><div class="ns-note"></div><p class="ns-ansage" aria-live="polite"></p>
        <div class="ns-stand"></div><button type="button" class="small" id="wn-stopp">Abbrechen</button></div></section>`;
    this.brett = el.querySelector('.ns-brett');
    // Feld = Linie + 8 · Reihe (a1 = 0), oben liegt die 8. Reihe
    this.brett.innerHTML = Array.from({ length: 64 }, (_, i) => {
      const f = i % 8 + 8 * (7 - (i >> 3));
      return `<button type="button" class="ns-feld${(f % 8 + (f >> 3)) % 2 ? ' hell' : ''}" data-feld="${f}"></button>`;
    }).join('') + '<div class="ns-figuren"></div>';
    this.brett.addEventListener('click', e => { const b = e.target.closest('.ns-feld'); if (b) this.tippen(Number(b.dataset.feld)); });
    el.querySelector('#wn-stopp').addEventListener('click', () => { this.lauf++; Ton.stopp(); this.leeren(); this.tafel(); });
    const uhr = setInterval(() => { if (this.phase === 'spiel') this.standZeigen(); }, 250);
    App.beimAufraeumen(() => { this.lauf++; clearInterval(uhr); });
    this.leeren();
    this.tafel();
  },
  spaeter(fn, s) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, s * 1000); },
  sage(text) { this.el.querySelector('.ns-ansage').textContent = text; },
  zeit(s) { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  sekunden() { return (performance.now() - this.start) / 1000 + this.fehler * this.STRAFE; },
  standZeigen() {
    this.el.querySelector('.ns-stand').innerHTML = this.phase === 'wahl' ? '' :
      `<span>${this.bild('bauer')}${this.geschlagen} / ${this.RUNDEN}</span><span>${Icons.raw('timer')}${this.zeit(this.phase === 'spiel' ? this.sekunden() : this.endzeit)}</span>`;
  },

  leeren() {
    this.phase = 'wahl';
    this.bauern = [];
    this.pos = 3;
    this.geschlagen = 0;
    this.figur = this.STUFEN[this.stufe].figuren[0];
    this.punkteWeg();
    this.stellen();
    this.sage('');
    this.standZeigen();
    this.el.querySelector('.ns-note').innerHTML = '';
  },
  tafel(ergebnis = '') {
    this.phase = 'wahl';
    this.el.querySelector('#wn-stopp').hidden = true;
    const t = this.el.querySelector('.wn-tafel'), rekord = i => this.merker()[i];
    t.hidden = false;
    t.innerHTML = `${ergebnis || '<p>Note = Linie. Schlag den Bauern!</p>'}
      <div class="wn-wahl wn-vier">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${s.name}<small>${s.info}</small>${rekord(i) ? `<small>Rekord ${this.zeit(rekord(i))}</small>` : ''}</button>`).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal' : 'Los geht’s'}</button>`;
    t.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      t.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    t.querySelector('#wn-los').addEventListener('click', () => {
      this.lauf++;
      this.leeren();
      t.hidden = true;
      this.el.querySelector('#wn-stopp').hidden = false;
      this.brett.classList.toggle('ohne', !this.STUFEN[this.stufe].buchstaben);
      this.fehler = 0;
      this.start = performance.now();
      this.phase = 'spiel';
      this.aufgabe();
    });
  },

  /* Alle Felder, auf die die Figur ziehen kann; besetzt = Menge der Bauernfelder (schlagen ja, darüber hinweg nein) */
  zuege(figur, von, besetzt = new Set()) {
    const x = von % 8, y = von >> 3, ziele = [];
    const gerade = [[1, 0], [-1, 0], [0, 1], [0, -1]], schraeg = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (figur === 'springer') {
      [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].forEach(([a, b]) => {
        if (x + a >= 0 && x + a < 8 && y + b >= 0 && y + b < 8) ziele.push(x + a + 8 * (y + b));
      });
      return ziele;
    }
    (figur === 'turm' ? gerade : figur === 'laeufer' ? schraeg : [...gerade, ...schraeg]).forEach(([a, b]) => {
      for (let i = x + a, j = y + b; i >= 0 && i < 8 && j >= 0 && j < 8; i += a, j += b) {
        ziele.push(i + 8 * j);
        if (besetzt.has(i + 8 * j)) break;
      }
    });
    return ziele;
  },

  aufgabe() {
    const st = this.STUFEN[this.stufe], erlaubt = l => st.b || l !== 1, eigene = this.pos % 8;
    this.figur = zufall(st.figuren.length > 1 ? st.figuren.filter(f => f !== this.figur) : st.figuren);
    const frei = this.zuege(this.figur, this.pos).filter(f => erlaubt(f % 8) && f % 8 !== eigene);
    // Erst die Linie losen, dann das Feld – sonst kämen Linien mit vielen Feldern öfter dran
    this.linie = zufall([...new Set(frei.map(f => f % 8))]);
    this.ziel = zufall(frei.filter(f => f % 8 === this.linie));
    const richtige = f => f % 8 === this.linie;
    for (let versuch = 0; ; versuch++) {
      const alle = mische(Array.from({ length: 64 }, (_, i) => i)).filter(f => f !== this.pos && f !== this.ziel && erlaubt(f % 8));
      const locker = new Set([this.ziel, ...alle.filter(f => richtige(f) && !frei.includes(f)).slice(0, 2),
        ...alle.filter(f => !richtige(f) && frei.includes(f)).slice(0, 2), ...alle.filter(f => !richtige(f) && !frei.includes(f)).slice(0, 1)]);
      const treffer = this.zuege(this.figur, this.pos, locker).filter(f => locker.has(f) && richtige(f));
      if (treffer.length === 1 && treffer[0] === this.ziel) { this.bauern = [...locker]; break; }
      if (versuch > 200) { this.bauern = [this.ziel]; break; }
    }
    // Note zur Linie: b = H mit ♭, sonst eine Lage bis zur höchsten Note der Stufe
    const stufe0 = Stufe.NAMEN.indexOf(this.LINIEN[this.linie === 1 ? 7 : this.linie].toUpperCase());
    const stufe = zufall([stufe0, stufe0 + 7].filter(s => s <= st.bis));
    this.ton = this.linie === 1 ? { stufe, vz: -1 } : stufe;
    this.midi = Stufe.midi(stufe) - (this.linie === 1 ? 1 : 0);
    this.el.querySelector('.ns-note').innerHTML = Notenbild.noten([this.ton]);
    this.stellen(true);
    if (st.hilfe) this.punkteZeigen();
    const wer = this.FIGUR[this.figur];
    this.sage(`${wer.slice(4)}, schlag zu!`);
    this.wartet = false;
  },

  /* Figuren aufstellen. Die eigene Figur bleibt dasselbe Element, damit sie sichtbar zieht */
  stellen(neu) {
    const ebene = this.brett.querySelector('.ns-figuren');
    let ich = ebene.querySelector('.ns-ich');
    if (!ich) { ebene.innerHTML = '<div class="ns-figur ns-ich"></div>'; ich = ebene.firstChild; }
    ich.innerHTML = this.bild(this.figur);
    this.setzen(ich, this.pos);
    ebene.querySelectorAll('.ns-gegner').forEach(e => e.remove());
    this.bauern.forEach(f => {
      const d = document.createElement('div');
      d.className = `ns-figur ns-gegner${neu ? ' neu' : ''}`;
      d.dataset.f = f;
      d.innerHTML = this.bild('bauer');
      this.setzen(d, f);
      ebene.appendChild(d);
    });
    this.brett.querySelectorAll('.ns-feld').forEach(b => {
      const f = Number(b.dataset.feld), was = f === this.pos ? ', deine Figur' : this.bauern.includes(f) ? ', Bauer' : '';
      b.setAttribute('aria-label', `${this.LINIEN[f % 8]}${(f >> 3) + 1}${was}`);
      b.classList.toggle('waehlbar', this.bauern.includes(f));
      if (f < 8) b.dataset.linie = this.LINIEN[f];
    });
  },
  setzen(e, f) { e.style.left = `${f % 8 * 12.5}%`; e.style.top = `${(7 - (f >> 3)) * 12.5}%`; },
  punkteWeg() { this.brett.querySelectorAll('.ziel').forEach(b => b.classList.remove('ziel')); },
  punkteZeigen() {
    this.punkteWeg();
    this.zuege(this.figur, this.pos, new Set(this.bauern)).forEach(f => this.brett.querySelector(`[data-feld="${f}"]`).classList.add('ziel'));
  },

  tippen(f) {
    if (this.phase !== 'spiel' || this.wartet || !this.bauern.includes(f)) return;
    const st = this.STUFEN[this.stufe];
    const gegner = this.brett.querySelector(`.ns-gegner[data-f="${f}"]`);
    if (f !== this.ziel) {
      this.fehler++;
      this.standZeigen();
      Ton.klavier(43, 0, 0.25, 0.2);
      gegner.classList.remove('wackelt'); void gegner.offsetWidth; gegner.classList.add('wackelt');
      const geht = this.zuege(this.figur, this.pos, new Set(this.bauern)).includes(f), ohne = this.zuege(this.figur, this.pos).includes(f);
      this.sage(geht ? `Das ist ${this.LINIEN[f % 8].toUpperCase()}!`
        : ohne ? 'Weg versperrt!'
          : f % 8 === this.linie ? 'Linie stimmt, Zug nicht!' : 'Falscher Zug!');
      if (!geht && !st.hilfe) { this.punkteZeigen(); const l = this.geschlagen; this.spaeter(() => { if (l === this.geschlagen) this.punkteWeg(); }, 1.6); }
      return;
    }
    this.wartet = true;
    this.punkteWeg();
    this.geschlagen++;
    this.pos = f;
    const ich = this.brett.querySelector('.ns-ich');
    ich.classList.toggle('springt', this.figur === 'springer');
    this.setzen(ich, f);
    Ton.klavier(this.midi, 0, 0.8);
    this.sage(`${this.linie === 1 ? 'B' : this.LINIEN[f % 8].toUpperCase()}! Geschlagen!`);
    const fertig = this.geschlagen >= this.RUNDEN;
    if (fertig) { this.endzeit = this.sekunden(); this.phase = 'ende'; }
    this.standZeigen();
    this.spaeter(() => gegner.classList.add('weg'), 0.18);
    this.spaeter(() => { ich.classList.remove('springt'); if (fertig) this.matt(); else this.aufgabe(); }, 0.75);
  },

  /* Zum Schluss fällt der schwarze König um */
  matt() {
    this.bauern = [];
    this.stellen();
    const d = document.createElement('div'), feld = this.pos % 8 < 4 ? this.pos + 2 : this.pos - 2;
    d.className = 'ns-figur ns-gegner neu';
    d.innerHTML = this.bild('koenig');
    this.setzen(d, feld);
    this.brett.querySelector('.ns-figuren').appendChild(d);
    this.sage('Schachmatt!');
    this.spaeter(() => d.classList.add('faellt'), 0.6);
    const t = Ton.jetzt() + 0.7;
    [60, 64, 67, 72].forEach((m, i) => Ton.anschlag(m, 'klavier', t + i * 0.13));
    const alt = this.merker(), rekord = !alt[this.stufe] || this.endzeit < alt[this.stufe];
    if (rekord) try { localStorage.setItem('musiktrainer-notenschach', JSON.stringify({ ...alt, [this.stufe]: Math.round(this.endzeit) })); } catch { /* privat */ }
    const n = this.fehler;
    this.spaeter(() => this.tafel(`<h3>Schachmatt!</h3><p>${this.zeit(this.endzeit)}${n ? ` · ${n} Fehler` : ' · fehlerfrei!'}${rekord ? '<br>Neuer Rekord!' : ''}</p>`), 2.2);
  },
};
