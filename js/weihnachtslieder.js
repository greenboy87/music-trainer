/* Weihnachtslieder als Notentext und drei Spiele damit (Tom, 22.12.2026), Rahmen und Regeln in weihnachten.js:
     detektiv  – Liedanfang nur als Noten sehen und den Titel wählen
     baum      – Noten benennen, jede richtige hängt eine Kugel an den Christbaum
     verrueckt – ein verfremdetes Lied erkennen (Beamer und iPad)
   Alle Lieder sind gemeinfrei und stehen hier in C-Dur (Leise rieselt in F-Dur, ohne b). */
const Weihnachtslieder = {
  /* takte: „Stufe:Dauer in Vierteln“ (Stufe wie in notenbild.js, 0 = c¹), Takte mit | getrennt.
     art: Taktart; auftakt: erster Takt ist ein Auftakt; grund: Stufe des Grundtons */
  LISTE: {
    jingle: { titel: 'Jingle Bells', art: [4, 4], bpm: 150, grund: 0, takte: '2:1 2:1 2:2|2:1 2:1 2:2|2:1 4:1 0:1.5 1:.5|2:4' },
    morgen: { titel: 'Morgen kommt der Weihnachtsmann', art: [4, 4], bpm: 125, grund: 0, takte: '0:1 0:1 4:1 4:1|5:1 5:1 4:2|3:1 3:1 2:1 2:1|1:1 1:1 0:2' },
    kinderlein: { titel: 'Ihr Kinderlein, kommet', art: [2, 4], bpm: 80, grund: 0, auftakt: true, takte: '4:.5|4:1 2:.5 4:.5|4:1 2:.5 4:.5|3:1 1:.5 3:.5|2:1.5' },
    stille: { titel: 'Stille Nacht', art: [6, 8], bpm: 72, grund: 0, takte: '4:.75 5:.25 4:.5 2:1.5|4:.75 5:.25 4:.5 2:1.5|8:1 8:.5 6:1.5|7:1 7:.5 4:1.5' },
    tannenbaum: { titel: 'O Tannenbaum', art: [3, 4], bpm: 104, grund: 7, auftakt: true, takte: '4:.5|7:.75 7:.25 7:1.5 8:.5|9:.75 9:.25 9:1.5 9:.5|8:.5 9:.5 10:1 6:1|8:1 7:1' },
    leise: { titel: 'Leise rieselt der Schnee', art: [6, 8], bpm: 66, grund: 3, takte: '5:1 5:.5 4:.5 5:.5 4:.5|3:3|3:1 1:.5 3:.5 2:.5 1:.5|0:3' },
    glaeubige: { titel: 'Herbei, o ihr Gläub’gen', art: [4, 4], bpm: 116, grund: 7, auftakt: true, takte: '7:1|7:2 4:1 7:1|8:2 4:2|9:1 8:1 9:1 10:1|9:2 8:1' },
    wish: { titel: 'We Wish You a Merry Christmas', art: [3, 4], bpm: 150, grund: 7, auftakt: true, takte: '4:1|7:1 7:.5 8:.5 7:.5 6:.5|5:1 5:1 5:1|8:1 8:.5 9:.5 8:.5 7:.5|6:1 4:1' },
    joy: { titel: 'Joy to the World', art: [2, 4], bpm: 84, grund: 0, takte: '7:1 6:.75 5:.25|4:1.5 3:.5|2:1 1:1|0:2' },
    deck: { titel: 'Deck the Halls', art: [4, 4], bpm: 150, grund: 0, takte: '4:1.5 3:.5 2:1 1:1|0:1 1:1 2:1 0:1|1:.5 2:.5 3:.5 1:.5 2:1.5 1:.5|0:1 -1:1 0:2' },
  },
  takte(id) { return this.LISTE[id].takte.split('|').map(t => t.split(' ').map(x => { const [s, d] = x.split(':').map(Number); return { s, d }; })); },
  noten(id) { return this.takte(id).flat(); },

  /* Drei bzw. vier Titel zur Auswahl, der richtige irgendwo dazwischen */
  auswahl(id, n) { return mische([id, ...mische(Object.keys(this.LISTE).filter(x => x !== id)).slice(0, n - 1)]); },

  /* Folge abspielen: spiele(midi, zeit, dauer, note). Gibt die Länge in Sekunden zurück */
  abspielen(noten, bpm, spiele = (m, t, d) => Ton.anschlag(m, 'klavier', t, 1)(t + d * 0.95)) {
    Ton.stopp();
    let t = 0;
    const t0 = Ton.jetzt() + 0.08;
    noten.forEach(n => { const d = n.d * 60 / bpm; spiele(Stufe.midi(n.s), t0 + t, d, n); t += d; });
    return t;
  },

  /* Notenbild mit Rhythmus: Achtel und Sechzehntel je Schlag mit Balken, punktierte Noten, Taktstriche.
     reihen = 2 teilt für schmale Bildschirme in zwei Zeilen */
  bild(id, reihen = 1) {
    const l = this.LISTE[id], alle = this.takte(id), vor = l.auftakt ? 1 : 0;
    const schnitt = reihen === 2 ? vor + Math.ceil((alle.length - vor) / 2) : alle.length;
    const zeilen = [alle.slice(0, schnitt), alle.slice(schnitt)].filter(z => z.length).map((z, i) => this.zeile(z, l, i === 0, schnitt >= alle.length || i === 1));
    // Zwei Zeilen: beide gleich groß gezeichnet, die kürzere entsprechend schmaler
    const breit = Math.max(...zeilen.map(z => z.x));
    return zeilen.map(z => z.svg.replace('style="', `style="width:${(z.x / breit * 100).toFixed(1)}%;`)).join('');
  },
  zeile(takte, l, erste, letzte) {
    const U = 80, gruppe = l.art[1] === 8 ? 1.5 : 1;
    let x = erste ? 92 : 58, s = '';
    if (erste) s += `<text x="58" y="58" class="nt nt-takt" text-anchor="middle">${l.art[0]}</text><text x="58" y="79" class="nt nt-takt" text-anchor="middle">${l.art[1]}</text>`;
    takte.forEach((takt, ti) => {
      const soll = l.art[0] * 4 / l.art[1], hat = takt.reduce((a, n) => a + n.d, 0);
      let zeit = erste && ti === 0 && l.auftakt ? soll - hat : 0, balken = [], nr = -1;
      const fertig = () => { s += this.balkengruppe(balken, U); balken = []; };
      takt.forEach(n => {
        const g = Math.floor(zeit / gruppe + 0.001);
        if (g !== nr || n.d >= 1) fertig();
        nr = g;
        const y = Notenbild.yVon(n.s, 'violin', U), hohl = n.d >= 2;
        s += Notenbild.hilfslinien(x, y, U) + Notenbild.kopf(x, y, hohl);
        if ([0.75, 1.5, 3].includes(n.d)) s += `<circle cx="${x + 12}" cy="${n.s % 2 ? y : y - 4}" r="2" class="nk"/>`;
        if (n.d < 1) balken.push({ x, y, d: n.d });
        else if (n.d < 4) s += this.hals(x, y, y > U - 20, U);
        x += 26 + Math.min(n.d, 2.5) * 11;
        zeit += n.d;
      });
      fertig();
      s += `<line x1="${x - 8}" x2="${x - 8}" y1="${U - 40}" y2="${U}" class="nh"/>`;
      if (letzte && ti === takte.length - 1) s += `<line x1="${x - 4}" x2="${x - 4}" y1="${U - 40}" y2="${U}" class="nh" style="stroke-width:3"/>`;
      else x += 10;
    });
    const svg = `<svg class="notenbild wn-noten" viewBox="0 12 ${x} 112" style="max-width:${Math.round(x * 1.5)}px" role="img" aria-label="Noten eines Liedanfangs">${Notenbild.linien(4, x - 4, U)}${Notenbild.schluessel('violin', U)}${s}</svg>`;
    return { svg, x };
  },
  hals(x, y, hoch, U, bis) {
    const hx = x + (hoch ? 5.8 : -5.8);
    return `<line x1="${hx}" x2="${hx}" y1="${y + (hoch ? -1 : 1)}" y2="${bis ?? y + (hoch ? -34 : 34)}" class="nh"/>`;
  },
  balkengruppe(b, U) {
    if (!b.length) return '';
    const mitte = U - 20, hoch = b.reduce((a, n) => a + n.y, 0) / b.length > mitte, r = hoch ? 1 : -1;
    if (b.length === 1) {
      const { x, y } = b[0], hx = x + 5.8 * r, e = y - 34 * r;
      return this.hals(x, y, hoch, U) + `<path d="M${hx} ${e} q1.5 ${8 * r} 8 ${12 * r} q3 ${4 * r} .5 ${10 * r}" class="nh" fill="none"/>`;
    }
    const e = hoch ? Math.min(...b.map(n => n.y)) - 30 : Math.max(...b.map(n => n.y)) + 30;
    const hx = n => n.x + 5.8 * r, oben = hoch ? e : e - 4.5;
    let s = b.map(n => this.hals(n.x, n.y, hoch, U, e)).join('') + `<rect x="${hx(b[0]) - 0.8}" y="${oben}" width="${hx(b.at(-1)) - hx(b[0]) + 1.6}" height="4.5" class="nb"/>`;
    b.forEach((n, i) => { if (n.d === 0.25) s += `<rect x="${i ? hx(n) - 9 : hx(n)}" y="${oben + 7 * r}" width="9" height="4.5" class="nb"/>`; });
    return s;
  },
};

/* Gemeinsamer Ablauf von Lieder-Detektiv und Verrücktem Weihnachtslied: 8 Runden, je Lied höchstens einmal.
   Antworten und Weiter-Knopf stehen immer am selben Platz. */
const Liederraten = {
  RUNDEN: 8,
  ARTEN: {
    detektiv: {
      wahl: 3, frage: 'Welches Weihnachtslied ist das?',
      stufen: [['Leicht', 'Den Anfang darfst du anhören'], ['Schwer', 'Nur Noten, kein Ton']],
      text: 'Du siehst nur die Noten. Achte auf Tonhöhe, Rhythmus und Taktart.',
    },
    verrueckt: {
      wahl: 4, frage: 'Welches Lied steckt dahinter?',
      stufen: [['Leicht', 'Zeitlupe, Brummbär, Mäusechor, Moll'], ['Schwer', 'Rückwärts, geklatscht, Raketentempo']],
      text: 'Ein Weihnachtslied wurde verdreht. Wer erkennt es trotzdem?',
    },
  },
  /* spiel(lied) → Länge in Sekunden */
  VERDREHT: {
    zeitlupe: { stufe: 0, name: 'In Zeitlupe', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm * 0.4, (m, t, d) => Ton.anschlag(m, 'streicher', t, 0.9)(t + d * 0.95)) },
    brumm: { stufe: 0, name: 'Vom Brummbären', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm * 0.8, (m, t, d) => Ton.anschlag(m - 24, 'blech', t, 1.5)(t + d * 0.8)) },
    maus: { stufe: 0, name: 'Vom Mäusechor', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm * 1.7, (m, t, d) => Ton.anschlag(m + 24, 'floete', t, 0.9)(t + d * 0.7)) },
    moll: { stufe: 0, name: 'Traurig in Moll', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm * 0.75, (m, t, d, x) => {
      const ton = (((x.s - l.grund) % 7) + 7) % 7;              // 3., 6. und 7. Ton der Leiter einen Halbton tiefer
      Ton.anschlag(m - (ton === 2 || ton === 5 || ton === 6 ? 1 : 0), 'streicher', t, 0.9)(t + d * 0.95);
    }) },
    rueckwaerts: { stufe: 1, name: 'Rückwärts', spiel: (n, l) => Weihnachtslieder.abspielen([...n].reverse(), l.bpm) },
    klatschen: { stufe: 1, name: 'Nur geklatscht', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm, (m, t) => Drums.klatschen(Ton.audio(), t, Ton.ausgang, 0.9)) },
    rakete: { stufe: 1, name: 'Mit Raketentempo', spiel: (n, l) => Weihnachtslieder.abspielen(n, l.bpm * 4, (m, t, d) => Ton.anschlag(m, 'cembalo', t, 1)(t + d * 0.9)) },
  },

  zeigen(el, art) {
    this.el = el; this.art = art; this.a = this.ARTEN[art]; this.stufe = 0; this.lauf = 0;
    const taste = e => { if (!e.repeat && !e.metaKey && !e.ctrlKey && e.key >= '1' && e.key <= '4') this.el.querySelectorAll('.wn-antwort')[Number(e.key) - 1]?.click(); };
    document.addEventListener('keydown', taste);
    App.beimAufraeumen(() => { this.lauf++; document.removeEventListener('keydown', taste); });
    this.wahl();
  },
  wahl(ergebnis = '') {
    this.lauf++;
    this.el.innerHTML = `<section class="card wn-raten wn-mitte">${ergebnis || `<p class="wn-gross">${this.a.text}</p>`}
      <div class="wn-wahl">${this.a.stufen.map(([n, t], i) => {
        const best = Weihnachten.merker()[`${this.art}-${i}`];
        return `<button type="button" data-stufe="${i}" aria-pressed="${i === this.stufe}">${n}<small>${t}</small><small>${best === undefined ? 'noch nicht gespielt' : `Rekord ${best} von ${this.RUNDEN}`}</small></button>`;
      }).join('')}</div>
      <button type="button" class="primary" id="wn-los">${ergebnis ? 'Nochmal spielen' : 'Los geht’s'}</button></section>`;
    this.el.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      this.el.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    this.el.querySelector('#wn-los').addEventListener('click', () => {
      this.lieder = mische(Object.keys(Weihnachtslieder.LISTE)).slice(0, this.RUNDEN);
      this.nr = 0; this.punkte = 0;
      const arten = Object.keys(this.VERDREHT).filter(k => this.VERDREHT[k].stufe === this.stufe);
      this.verdreht = this.lieder.map((_, i) => arten[i % arten.length]);
      this.verdreht = mische(this.verdreht);
      this.runde();
    });
  },

  runde() {
    this.lauf++;
    const id = this.lieder[this.nr], det = this.art === 'detektiv';
    this.offen = true;
    const hoerbar = !det || this.stufe === 0;
    this.el.innerHTML = `<section class="card wn-raten">
      <div class="wn-stand"><span>${this.nr + 1} von ${this.RUNDEN}</span><span>${this.punkte} richtig</span></div>
      <div class="wn-bild${det ? '' : ' hoerbild'}">${det ? Weihnachtslieder.bild(id, this.el.clientWidth < 640 ? 2 : 1) : `<strong>${this.VERDREHT[this.verdreht[this.nr]].name}</strong>`}</div>
      <p class="wn-meldung">${this.a.frage}</p>
      <div class="wn-antworten">${Weihnachtslieder.auswahl(id, this.a.wahl).map(x => `<button type="button" class="wn-antwort option" data-id="${x}">${Weihnachtslieder.LISTE[x].titel}</button>`).join('')}</div>
      <div class="wn-knoepfe"><button type="button" id="wn-hoeren"${hoerbar ? '' : ' disabled'}>${Icons.raw('volume')}<span>${det ? 'Anfang hören' : 'Nochmal hören'}</span></button>
        <button type="button" class="primary" id="wn-weiter" disabled>Weiter</button></div></section>`;
    this.el.querySelectorAll('.wn-antwort').forEach(b => b.addEventListener('click', () => this.antwort(b, id)));
    this.el.querySelector('#wn-hoeren').addEventListener('click', () => this.hoeren(id));
    this.el.querySelector('#wn-weiter').addEventListener('click', () => { this.nr++; if (this.nr < this.RUNDEN) this.runde(); else this.fertig(); });
    if (!det) this.hoeren(id);
  },
  /* Vor der Antwort: verdreht bzw. nur die ersten vier Töne; danach das ganze Stück richtig */
  hoeren(id) {
    const l = Weihnachtslieder.LISTE[id], n = Weihnachtslieder.noten(id);
    if (!this.offen) Weihnachtslieder.abspielen(n, l.bpm);
    else if (this.art === 'detektiv') Weihnachtslieder.abspielen(n.slice(0, 4), l.bpm);
    else this.VERDREHT[this.verdreht[this.nr]].spiel(n, l);
  },
  antwort(knopf, id) {
    if (!this.offen) return;
    this.offen = false;
    const gut = knopf.dataset.id === id;
    if (gut) this.punkte++;
    this.el.querySelectorAll('.wn-antwort').forEach(b => { b.disabled = true; if (b.dataset.id === id) b.classList.add('richtig'); });
    if (!gut) knopf.classList.add('falsch');
    const m = this.el.querySelector('.wn-meldung');
    m.textContent = gut ? 'Richtig! So klingt es:' : 'Leider nein. So klingt es:';
    m.classList.add(gut ? 'gut' : 'daneben');
    this.el.querySelector('.wn-stand span:last-child').textContent = `${this.punkte} richtig`;
    const h = this.el.querySelector('#wn-hoeren');
    h.disabled = false; h.querySelector('span').textContent = 'Lied hören';
    this.el.querySelector('#wn-weiter').disabled = false;
    this.hoeren(id);
  },
  fertig() {
    Ton.stopp();
    const k = `${this.art}-${this.stufe}`, alt = Weihnachten.merker()[k];
    if (alt === undefined || this.punkte > alt) Weihnachten.merken(k, this.punkte);
    this.wahl(`<h3>${this.punkte === this.RUNDEN ? 'Alle erkannt!' : this.punkte >= 5 ? 'Gut erkannt!' : 'Das waren harte Nüsse!'}</h3><p class="wn-gross">${this.punkte} von ${this.RUNDEN} Liedern richtig</p>`);
  },
};

/* ---------- Christbaum schmücken ---------- */
const Christbaum = {
  STUFEN: [{ name: 'Leicht', info: 'c¹ bis g¹', von: 0, bis: 4 }, { name: 'Mittel', info: 'c¹ bis c²', von: 0, bis: 7 }, { name: 'Schwer', info: 'c¹ bis g²', von: 0, bis: 11 }],
  KUGELN: [[150, 92], [128, 128], [172, 136], [146, 162], [112, 184], [188, 184], [152, 204], [92, 236], [132, 240], [172, 236], [212, 238], [74, 292], [120, 290], [178, 292], [226, 290]],
  FARBEN: ['#ef4444', '#facc15', '#38bdf8', '#c084fc', '#fb923c'],
  stufe: 0,

  zeigen(el) {
    this.el = el;
    el.innerHTML = `<section class="card wn-baumspiel">
      <div class="wn-baum">${this.baum(0)}</div>
      <div class="wn-baumseite">
        <div class="wn-wahl" role="group" aria-label="Schwierigkeit">${this.STUFEN.map((s, i) => `<button type="button" data-stufe="${i}">${s.name}<small>${s.info}</small></button>`).join('')}</div>
        <div class="wn-bild"></div>
        <p class="wn-meldung" aria-live="polite"></p>
        <div class="wn-namen">${['c', 'd', 'e', 'f', 'g', 'a', 'h'].map((n, i) => `<button type="button" class="option" data-name="${i}">${n}</button>`).join('')}</div>
        <div class="wn-knoepfe"><button type="button" id="wn-neu">${Icons.raw('reset')}Neuer Baum</button><button type="button" id="wn-foto" disabled>${Icons.raw('kamera')}Bild speichern</button></div>
      </div></section>`;
    el.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => { this.stufe = Number(b.dataset.stufe); this.neu(); }));
    el.querySelectorAll('[data-name]').forEach(b => b.addEventListener('click', () => this.antwort(Number(b.dataset.name))));
    el.querySelector('#wn-neu').addEventListener('click', () => this.neu());
    el.querySelector('#wn-foto').addEventListener('click', () => this.speichern());
    const taste = e => { const i = 'cdefgah'.indexOf(e.key.toLowerCase()); if (e.key.length === 1 && i >= 0 && !e.repeat && !e.metaKey && !e.ctrlKey) this.antwort(i); };
    document.addEventListener('keydown', taste);
    App.beimAufraeumen(() => document.removeEventListener('keydown', taste));
    this.neu();
  },
  neu() {
    this.lauf = (this.lauf || 0) + 1;
    this.kugeln = 0; this.fehler = 0; this.note = null;
    this.el.querySelectorAll('[data-stufe]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.stufe) === this.stufe)));
    this.el.querySelector('#wn-foto').disabled = true;
    this.el.querySelector('.wn-baum').innerHTML = this.baum(0);
    this.melde('Wie heißt diese Note?');
    this.frage();
  },
  melde(text, art = '') { const m = this.el.querySelector('.wn-meldung'); m.textContent = text; m.className = `wn-meldung ${art}`; },
  frage() {
    const s = this.STUFEN[this.stufe];
    let n;
    do n = zahl(s.von, s.bis); while (n === this.note);
    this.note = n; this.offen = true;
    this.el.querySelector('.wn-bild').innerHTML = Notenbild.noten([n]);
  },
  antwort(i) {
    if (!this.offen) return;
    this.offen = false;
    const gut = i === this.note % 7, lauf = this.lauf;
    Ton.klavier(Stufe.midi(this.note), 0, 0.7);
    if (gut) {
      this.kugeln++;
      this.el.querySelector('.wn-baum').innerHTML = this.baum(this.kugeln);
      if (this.kugeln === this.KUGELN.length) return this.fertig();
      this.melde(`Richtig! ${this.kugeln} von ${this.KUGELN.length} Kugeln`, 'gut');
    } else { this.fehler++; this.melde(`Das war ein ${Stufe.vollerName(this.note)}.`, 'daneben'); }
    App.spaeter(() => { if (lauf === this.lauf) this.frage(); }, gut ? 550 : 1500);
  },
  fertig() {
    this.melde(this.fehler ? `Fertig geschmückt, ${Glockenecho.fehlerText(this.fehler)}!` : 'Fertig geschmückt, ohne Fehler!', 'gut');
    this.el.querySelector('#wn-foto').disabled = false;
    const l = Weihnachtslieder.LISTE.tannenbaum;
    const lauf = this.lauf;
    App.spaeter(() => { if (lauf === this.lauf) Weihnachtslieder.abspielen(Weihnachtslieder.noten('tannenbaum'), l.bpm, (m, t) => Ton.anschlag(m + 12, 'glockenspiel', t)); }, 700);
  },
  /* Farben stehen fest im SVG (nicht im CSS), damit das gespeicherte Bild genauso aussieht */
  baum(n) {
    const voll = n >= this.KUGELN.length;
    const ast = (y, w, h, f) => `<path d="M150 ${y} C${150 + w * 0.3} ${y + h * 0.5} ${150 + w * 0.7} ${y + h * 0.8} ${150 + w} ${y + h} Q150 ${y + h + 20} ${150 - w} ${y + h} C${150 - w * 0.7} ${y + h * 0.8} ${150 - w * 0.3} ${y + h * 0.5} 150 ${y}z" fill="${f}"/>`;
    const stern = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 8 : 19, w = i * Math.PI / 5 - Math.PI / 2; return `${(150 + Math.cos(w) * r).toFixed(1)},${(40 + Math.sin(w) * r).toFixed(1)}`; }).join(' ');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380" role="img" aria-label="Christbaum mit ${n} Kugeln">
      <defs><linearGradient id="wnb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a4a"/><stop offset="1" stop-color="#5b4aa0"/></linearGradient>
      <radialGradient id="wnl"><stop offset="0" stop-color="#fef08a" stop-opacity=".85"/><stop offset="1" stop-color="#fef08a" stop-opacity="0"/></radialGradient></defs>
      <rect width="300" height="380" rx="18" fill="url(#wnb)"/>
      ${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 0.618 % 1 * 290 + 5).toFixed(1)}" cy="${(i * 0.7549 % 1 * 325 + 6).toFixed(1)}" r="${i % 3 ? 1.3 : 2.2}" fill="#fff" opacity=".7"/>`).join('')}
      <path d="M0 340 Q80 318 160 336 T300 330 V362 Q300 380 282 380 H18 Q0 380 0 362z" fill="#eef2ff"/>
      <rect x="138" y="316" width="24" height="34" fill="#6b4226"/>
      ${ast(150, 104, 160, '#14633f')}${ast(96, 80, 130, '#1a7a4c')}${ast(46, 54, 100, '#22935c')}
      ${voll ? '<circle cx="150" cy="40" r="46" fill="url(#wnl)"/>' : ''}
      <polygon points="${stern}" fill="${voll ? '#fde047' : '#6b6a8a'}"/>
      ${this.KUGELN.slice(0, n).map(([x, y], i) => `<path d="M${x} ${y - 13}v-4" stroke="#fde68a" stroke-width="2"/><circle cx="${x}" cy="${y}" r="11.5" fill="${this.FARBEN[i % 5]}"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" opacity=".7"/>`).join('')}
    </svg>`;
  },
  speichern() {
    const b = new Image();
    b.onload = () => {
      const c = document.createElement('canvas');
      c.width = 900; c.height = 1140;
      c.getContext('2d').drawImage(b, 0, 0, 900, 1140);
      const url = c.toDataURL('image/png');
      const bytes = Uint8Array.from(atob(url.split(',')[1]), z => z.charCodeAt(0));
      const datei = new File([bytes], 'mein-christbaum.png', { type: 'image/png' });
      const laden = () => { const a = document.createElement('a'); a.href = url; a.download = datei.name; document.body.appendChild(a); a.click(); a.remove(); this.melde('Bild gespeichert.', 'gut'); };
      if (navigator.canShare?.({ files: [datei] }) && matchMedia('(pointer: coarse)').matches)
        navigator.share({ files: [datei], title: 'Mein Christbaum' }).catch(e => { if (e?.name !== 'AbortError') laden(); });
      else laden();
    };
    b.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(this.baum(this.KUGELN.length));
  },
};
