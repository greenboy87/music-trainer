/* Weihnachtsspiele (Tom, 22.12.2026): fünf Spiele, eigene Seite #/weihnachten/<spiel>.
     glocken   – Glockenspiel-Echo: eine Folge hören und nachspielen, am Ende ist es ein ganzes Lied
     schlitten – Schlittenfahrt: zu „Jingle Bells“ genau auf den Schlag über die Hindernisse springen
     schneeball – in schneeball.js; baum, detektiv – in weihnachtslieder.js
   Zählen bewusst NICHT mit: keine Sterne, keine Note, nichts geht an den Server. Nur die Bestleistung steht auf dem
   Gerät (localStorage `musiktrainer-weihnachten`). Als Banner ganz oben in der Freien Wahl, nur in der Saison (App.saisonAktiv).
   Alle Melodien sind gemeinfrei und als Töne im Code, gespielt mit den Klängen aus ton.js. */
/* Startfenster aller Spaßspiele im Videospiel-Look (Tom, 22.12.2026): Bild, großer Titel, ein kurzer Spruch, Stufen mit
   Pegelbalken statt Erklärungen, dicker Startknopf. Nur Lilatöne; beim Wählen ändert sich keine Größe. */
const Spielmenue = {
  kopf(id, spruch, ergebnis = '') {
    const titel = (Weihnachten.SPIELE[id] || ZuZweit.SPIELE[id]).titel;
    return `<div class="gm-kopf">${Weihnachten.bild(id)}<div>${ergebnis || `<h3>${titel}</h3><p>${spruch}</p>`}</div></div>`;
  },
  pegel(i, n) { return `<span class="gm-pegel" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i${k <= i ? ' class="an"' : ''}></i>`).join('')}</span>`; },
  /* spiel: { STUFEN: [{ name, info? }], stufe }; extra(i) = zweite kleine Zeile, z. B. Rekord */
  stufen(spiel, extra) {
    const n = spiel.STUFEN.length, zeile = t => (t ? `<small>${t}</small>` : '');
    return `<div class="wn-wahl${n > 3 ? ' wn-vier' : ''}" role="group" aria-label="Schwierigkeit">${spiel.STUFEN.map((s, i) =>
      `<button type="button" data-stufe="${i}" aria-pressed="${i === spiel.stufe}">${this.pegel(i, n)}${s.name}${zeile(s.info)}${zeile(extra?.(i))}</button>`).join('')}</div>`;
  },
  start(nochmal, id = 'wn-los') { return `<button type="button" class="primary gm-start" id="${id}">${Icons.raw(nochmal ? 'reset' : 'play')}${nochmal ? 'Nochmal!' : 'Start'}</button>`; },
};

const Weihnachten = {
  SPIELE: {
    glocken: { titel: 'Glockenspiel-Echo', farbe: '#fbbf24', text: 'Hör zu und spiel nach!' },
    schlitten: { titel: 'Schlittenfahrt', farbe: '#38bdf8', text: 'Spring im Takt!' },
    schneeball: { titel: 'Schneeballschlacht', farbe: '#93c5fd', text: 'Höher, gleich, tiefer? Wirf zuerst!' },
    baum: { titel: 'Christbaum schmücken', farbe: '#4ade80', text: 'Richtige Note = neue Kugel!' },
    detektiv: { titel: 'Lieder-Detektiv', farbe: '#a78bfa', text: 'Welches Lied steckt in den Noten?' },
  },

  /* Verspielte Bildchen für das Banner (Tom, 22.12.2026: „eher Spieleicons, nicht so sachlich“),
     aber nur in den Lilatönen der Seite („zu bunt, Farbstil beibehalten“), 64 × 64 */
  MUETZE: '<path d="M14 25C15 10 30 3 47 9c5 2 6 7 3 10-3-4-7-4-9-2 3 3 4 5 4 8z" fill="#d58cf5"/><path d="M36 8c5 1 7 5 5 9 3 3 4 5 4 8h-7c1-7 0-12-2-17z" fill="#b066dd"/><rect x="10" y="22" width="38" height="8" rx="4" fill="#fff"/><circle cx="51" cy="18" r="5" fill="#fff"/>',
  BILDER: {
    notenschach: `<path d="M18 49c0-9 9-12 9-20-3 2-6 2-9 4l-4 4c-3 1.500-7-2-5.500-6 1.500-4.500 6-7.500 7.500-12 1-4 3-6 6-7.500L23 5l6 5c12 2 19 12.500 19 26 0 5-.5 9-1.500 13z" fill="#c4b5fd"/><path d="M34 14c7 5 10 13 8.500 24" stroke="#f3efff" stroke-width="3.500" stroke-linecap="round" fill="none"/><rect x="12" y="49" width="40" height="9" rx="4" fill="#8467dc"/>
      <circle cx="23.500" cy="20.500" r="2.600" fill="#2a1657"/><path d="M12 32q3 2 6-1" stroke="#2a1657" stroke-width="2.200" stroke-linecap="round" fill="none"/><ellipse cx="51" cy="26" rx="5" ry="4" transform="rotate(-18 51 26)" fill="#d58cf5"/><path d="M55.500 25V10l6 4" stroke="#d58cf5" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    blindtippen: `<circle cx="29" cy="31" r="23" fill="#c4b5fd"/><path d="M29 8a23 23 0 0 1 0 46c10-10 12-34 0-46z" fill="#a78bfa"/><path d="M7 24q22-7 44 0v11q-22-6-44 0z" fill="#d58cf5"/><path d="M50 26l11-6-2 8 4 8-13-2z" fill="#b066dd"/><path d="M21 43q8 7 16 0" stroke="#2a1657" stroke-width="2.800" stroke-linecap="round" fill="none"/>
      <circle cx="50" cy="51" r="11" fill="#f5d0fe"/><path d="M47 48l4-3v12" stroke="#5b32b0" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    tonmemory: `<g transform="translate(19 34) rotate(-12)"><rect x="-13" y="-19" width="26" height="38" rx="5" fill="#a08af0"/><rect x="-9.500" y="-15.500" width="19" height="31" rx="3" fill="#f3efff"/><ellipse cx="-2.500" cy="1" rx="4" ry="3" fill="#5b32b0"/><path d="M1-0V-11l5 3" stroke="#5b32b0" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-4" cy="7.500" r="1.600" fill="#2a1657"/><circle cx="4" cy="7.500" r="1.600" fill="#2a1657"/><path d="M-3 11q3 2.500 6 0" stroke="#2a1657" stroke-width="1.800" fill="none" stroke-linecap="round"/></g><g transform="translate(45 33) rotate(12)"><rect x="-13" y="-19" width="26" height="38" rx="5" fill="#d58cf5"/><rect x="-9.500" y="-15.500" width="19" height="31" rx="3" fill="#f3efff"/><ellipse cx="-2.500" cy="1" rx="4" ry="3" fill="#5b32b0"/><path d="M1-0V-11l5 3" stroke="#5b32b0" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-4" cy="7.500" r="1.600" fill="#2a1657"/><circle cx="4" cy="7.500" r="1.600" fill="#2a1657"/><path d="M-3 11q3 2.500 6 0" stroke="#2a1657" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>`,
    rhythmusduell: `<path d="M8 30l4 25q20 9 40 0l4-25z" fill="#8467dc"/><path d="M9 36l11 21 12-20 12 20 11-21" stroke="#f5d0fe" stroke-width="3" stroke-linejoin="round" fill="none"/><ellipse cx="32" cy="30" rx="25" ry="8.500" fill="#f3efff" stroke="#c4b5fd" stroke-width="3"/>
      <path d="M8 6l17 20M56 6L39 26" stroke-width="4.500" stroke-linecap="round" stroke="#d58cf5"/><circle cx="25" cy="26" r="4.500" fill="#d58cf5"/><circle cx="39" cy="26" r="4.500" fill="#a08af0"/><path d="M32 6v8M22 5l2 6M42 5l-2 6" stroke="#f5d0fe" stroke-width="3" stroke-linecap="round"/>
      <circle cx="26" cy="46" r="2.400" fill="#2a1657"/><circle cx="38" cy="46" r="2.400" fill="#2a1657"/><path d="M28 51q4 4 8 0" stroke="#2a1657" stroke-width="2.400" stroke-linecap="round" fill="none"/>`,
    notenduell: `<g transform="translate(15 0) scale(-1 1)"><path d="M8 38V10c2 6 9 7 8 14" stroke="#d58cf5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-3 47l-6 11M4 47l1 11" stroke="#d58cf5" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="39" rx="11" ry="10" fill="#d58cf5"/><circle cx="-6" cy="36" r="2" fill="#2a1657"/><circle cx="1" cy="36" r="2" fill="#2a1657"/><path d="M-5.500 41q3 3 6 0" stroke="#2a1657" stroke-width="2" stroke-linecap="round" fill="none"/></g><g transform="translate(49 0) scale(1 1)"><path d="M8 38V10c2 6 9 7 8 14" stroke="#a08af0" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-3 47l-6 11M4 47l1 11" stroke="#a08af0" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="39" rx="11" ry="10" fill="#a08af0"/><circle cx="-6" cy="36" r="2" fill="#2a1657"/><circle cx="1" cy="36" r="2" fill="#2a1657"/><path d="M-5.500 41q3 3 6 0" stroke="#2a1657" stroke-width="2" stroke-linecap="round" fill="none"/></g><path d="M22 47h20" stroke="#f5d0fe" stroke-width="3.500"/><path d="M29 47h6v11l-3-3-3 3z" fill="#fff"/><circle cx="22" cy="47" r="3.500" fill="#d58cf5"/><circle cx="42" cy="47" r="3.500" fill="#a08af0"/>`,
    glocken: `<g transform="rotate(-14 32 30)"><circle cx="32" cy="52" r="6" fill="#7c5cc9"/><path d="M32 10c-13 0-16 11-17 22-1 8-3 11-7 15-1 2 0 4 2 4h44c2 0 3-2 2-4-4-4-6-7-7-15-1-11-4-22-17-22z" fill="#c4b5fd"/><path d="M42 14c5 5 6 12 7 18 1 8 3 11 7 15 1 2 0 4-2 4H42c6-9 5-26 0-37z" fill="#a78bfa"/><path d="M23 19c-3 5-3 11-4 17" stroke="#f3efff" stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="26" cy="33" r="2.4" fill="#2a1657"/><circle cx="38" cy="33" r="2.4" fill="#2a1657"/><path d="M27 39q5 5 10 0" stroke="#2a1657" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <path d="M30 13C22 3 13 6 15 12s10 5 15 1zM32 13c6-11 16-10 15-4s-9 7-15 4z" fill="#d58cf5"/><circle cx="31" cy="13" r="4" fill="#9d4fd0"/><path d="M56 22q4 5 2 11M6 24q-4 6-1 12" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    schlitten: `<path d="M5 53h43c9 0 12-6 11-15" stroke="#7c5cc9" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M16 52v-9M42 52v-9" stroke="#7c5cc9" stroke-width="4"/><path d="M4 30c0 9 4 14 11 14h33c5 0 7-3 7-8H20c-5 0-7-2-7-6z" fill="#d58cf5"/><path d="M4 30h9c0 4 2 6 7 6h35" stroke="#f5d0fe" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="19" y="17" width="17" height="17" rx="2" fill="#a08af0"/><path d="M27.500 17v17M19 25h17" stroke="#f5d0fe" stroke-width="3.500"/><path d="M27 17c-7-1-8-8-4-8s4 5 4 8c1-3 1-8 5-8s3 7-5 8z" fill="#f5d0fe"/><rect x="38" y="21" width="13" height="13" rx="2" fill="#8b6be8"/><path d="M44.500 21v13" stroke="#f0abfc" stroke-width="3.500"/><circle cx="44.500" cy="19" r="3.500" fill="#f0abfc"/><g fill="#fff"><circle cx="8" cy="14" r="2.500"/><circle cx="56" cy="11" r="3"/><circle cx="3" cy="22" r="1.800"/></g>`,
    schneeball: `<path d="M5 20l9 3M3 31h9M7 43l8-4" stroke="#c4b5fd" stroke-width="3.500" stroke-linecap="round"/><path d="M29 58c-7-3-12-10-12-18 0-6 7-8 9-3l2 4V24c0-7 11-7 12 0h8c7 0 9 5 9 11v12c0 5-3 9-7 11z" fill="#d58cf5"/><path d="M29 53h22l3 8c0 2-1 3-3 3H29c-2 0-3-1-3-3z" fill="#fff"/>
      <circle cx="40" cy="20" r="17" fill="#f7f3ff"/><path d="M56 15a17 17 0 0 1-29 16c12 4 24-3 29-16z" fill="#cfc4fb"/><circle cx="34" cy="18" r="2.500" fill="#2a1657"/><circle cx="46" cy="18" r="2.500" fill="#2a1657"/><path d="m29 11 7 3M51 11l-7 3" stroke="#2a1657" stroke-width="2.200" stroke-linecap="round"/><path d="M34 24q6 6 12 0" stroke="#2a1657" stroke-width="2.400" stroke-linecap="round" fill="none"/>`,
    baum: `<rect x="27" y="51" width="10" height="10" rx="2" fill="#7c5cc9"/><path d="M32 27c5 10 13 18 21 23 2 2 1 4-1 4H12c-2 0-3-2-1-4 8-5 16-13 21-23z" fill="#6d4bc4"/><path d="M32 17c4 9 10 15 17 19 2 2 1 4-1 4H16c-2 0-3-2-1-4 7-4 13-10 17-19z" fill="#8467dc"/><path d="M32 8c3 7 7 12 12 15 2 2 1 3-1 3H21c-2 0-3-1-1-3 5-3 9-8 12-15z" fill="#a08af0"/>
      <path d="m32 1 2.600 5.300 5.800.9-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.200-4.100 5.800-.9z" fill="#f5d0fe"/><g><circle cx="27" cy="22" r="3" fill="#d58cf5"/><circle cx="38" cy="24" r="2.600" fill="#ddd6fe"/><circle cx="22" cy="35" r="3.200" fill="#f5d0fe"/><circle cx="41" cy="36" r="3.200" fill="#f0abfc"/><circle cx="18" cy="49" r="3.200" fill="#ddd6fe"/><circle cx="46" cy="49" r="3.200" fill="#d58cf5"/></g>
      <circle cx="28" cy="43" r="2" fill="#2a1657"/><circle cx="36" cy="43" r="2" fill="#2a1657"/><path d="M28.500 47q3.500 3.500 7 0" stroke="#2a1657" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    detektiv: `<path d="m43 46 12 12" stroke="#7c5cc9" stroke-width="9" stroke-linecap="round"/><circle cx="29" cy="36" r="21" fill="#c4b5fd"/><circle cx="29" cy="36" r="16" fill="#f3efff"/><path d="M18 31q3-6 9-8" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
      <ellipse cx="25" cy="44" rx="5" ry="4" transform="rotate(-18 25 44)" fill="#5b32b0"/><path d="M29.500 43V29c2 5 8 5 7 12" stroke="#5b32b0" stroke-width="3.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(-1 -3) scale(.95) rotate(-10 30 20)">MUETZE</g>`,
  },
  bild(id) { return `<svg class="wn-bildchen" viewBox="0 0 64 64" aria-hidden="true">${this.BILDER[id].replace('MUETZE', this.MUETZE)}</svg>`; },

  merker() { try { return JSON.parse(localStorage.getItem('musiktrainer-weihnachten')) || {}; } catch { return {}; } },
  merken(schluessel, wert) {
    try { localStorage.setItem('musiktrainer-weihnachten', JSON.stringify({ ...this.merker(), [schluessel]: wert })); } catch { /* privat */ }
  },

  /* Banner auf der Startseite (Freie Wahl), über der Kategorie-Leiste – bleibt bei jedem Filter sichtbar */
  startKarten() {
    if (!App.saisonAktiv('weihnachten')) return '';
    const karte = ([id, s, art]) => `
        <a class="wn-karte" href="#/${art}/${id}" title="${s.text}">
          ${this.bild(id)}
          <strong>${s.titel.replace(/^(Glocken|Schlitten|Schnee|Noten)/, '$1&shy;').replace('ballsch', 'ball&shy;sch')}</strong>
        </a>`;
    // Eine Zeile für einen, eine für zwei Spieler (Tom, 22.12.2026) – davor nur das Symbol, ohne Text
    const zeile = (icon, name, spiele) => `<div class="wn-spielerzeile" role="group" aria-label="${name}">
        <span class="wn-spieler" title="${name}">${Icons.raw(icon)}</span><div class="wn-karten">${spiele.map(karte).join('')}</div></div>`;
    const hier = Object.entries(this.SPIELE).map(([id, s]) => [id, s, 'weihnachten']), zwei = x => x[0] === 'schneeball';
    const extras = Object.entries(ZuZweit.SPIELE).map(([id, s]) => [id, s, 'zuzweit']);
    return `<section class="card wn-start"><canvas aria-hidden="true"></canvas><h2>Weihnachts-Arcade</h2>
      ${zeile('user', 'Für einen Spieler', [...hier.filter(x => !zwei(x)), ...extras.filter(x => x[1].allein)])}
      ${zeile('zwei', 'Für zwei Spieler', [...hier.filter(zwei), ...extras.filter(x => !x[1].allein)])}</section>`;
  },

  /* Schnee im Banner: Flocken fallen hinter den Karten und bleiben liegen – auf den Karten und am Boden.
     Je 3 px Breite merkt sich `hoehe` die Schneehöhe; zu steile Stellen rutschen nach. Ist genug da, schneit es
     weiter, ohne dass es höher wird. Bei „Bewegung reduzieren“ liegt der Schnee nur da. */
  schnee() {
    const banner = App.el.querySelector('.wn-start'), c = banner?.querySelector('canvas');
    if (!c) return;
    const g = c.getContext('2d'), S = 3, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let b, h, flaechen, flocken;
    const messen = () => {
      const r = banner.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      b = banner.clientWidth; h = banner.clientHeight;
      c.width = b * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      const flaeche = (x, y, w, max) => ({ x, y, w, max, hoehe: Array.from({ length: Math.ceil(w / S) + 1 }, (_, i) => max * (0.45 + 0.12 * Math.sin(i * 0.21 + x) + 0.08 * Math.sin(i * 0.53))) });
      flaechen = [flaeche(0, h, b, 18), ...[...banner.querySelectorAll('.wn-karte')].map(k => {
        const q = k.getBoundingClientRect();
        return flaeche(q.left - r.left - banner.clientLeft + 7, q.top - r.top - banner.clientTop + 1, q.width - 14, 9);
      })];
      flocken = Array.from({ length: Math.round(Math.min(70, b / 14)) }, () => neu({}, true));
    };
    const neu = (f, irgendwo) => Object.assign(f, { x: Math.random() * b, y: irgendwo ? Math.random() * h : -4, r: 1 + Math.random() * 1.7, v: 14 + Math.random() * 18, p: Math.random() * 7, tief: Math.random() < 0.55 });
    const landen = f => {
      for (const a of flaechen) {
        if (f.tief && a !== flaechen[0]) continue;      // diese Flocken fallen hinter den Karten bis zum Boden
        const i = Math.round((f.x - a.x) / S);
        if (i < 0 || i >= a.hoehe.length) continue;
        const o = a.y - a.hoehe[i];
        if (f.y < o || f.y > o + 8) continue;
        const rand = Math.min(1, i / 5, (a.hoehe.length - 1 - i) / 5);
        for (let k = -3; k <= 3; k++) if (a.hoehe[i + k] !== undefined) a.hoehe[i + k] = Math.min(a.max * (a === flaechen[0] ? 1 : 0.3 + 0.7 * rand), a.hoehe[i + k] + f.r * 0.3 * (1 - Math.abs(k) / 4));
        for (let k = Math.max(1, i - 8); k < Math.min(a.hoehe.length - 1, i + 8); k++) a.hoehe[k] += ((a.hoehe[k - 1] + a.hoehe[k + 1]) / 2 - a.hoehe[k]) * 0.2;
        return true;
      }
      return f.y > h;
    };
    const malen = () => {
      const farbe = getComputedStyle(banner);
      g.clearRect(0, 0, b, h);
      g.fillStyle = farbe.getPropertyValue('--wn-flocke');
      flocken.forEach(f => { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); });
      g.fillStyle = farbe.getPropertyValue('--wn-schnee'); g.strokeStyle = farbe.getPropertyValue('--wn-kante'); g.lineWidth = 1;
      flaechen.forEach(a => {
        g.beginPath(); g.moveTo(a.x, a.y);
        a.hoehe.forEach((y, i) => { const am = a === flaechen[0] ? 1 : Math.min(1, (i + 0.4) / 3, (a.hoehe.length - 0.6 - i) / 3); g.lineTo(Math.min(a.x + i * S, a.x + a.w), a.y - y * am); });
        g.lineTo(a.x + a.w, a.y); g.fill(); g.stroke();
      });
    };
    messen();
    let alt = performance.now(), breite = b, bild = 0;
    const schritt = jetzt => {
      if (!c.isConnected) return;
      bild = requestAnimationFrame(schritt);
      const dt = Math.min(0.1, (jetzt - alt) / 1000);
      if (dt < 0.03) return;                 // 30 Bilder je Sekunde reichen
      alt = jetzt;
      if (banner.clientWidth !== breite || banner.clientHeight !== h) { messen(); breite = b; }
      if (!ruhig) flocken.forEach(f => { f.y += f.v * dt; f.x += Math.sin(jetzt / 900 + f.p) * 7 * dt; if (landen(f)) neu(f); });
      malen();
    };
    bild = requestAnimationFrame(schritt);
    App.beimAufraeumen(() => cancelAnimationFrame(bild));
  },

  zeigen(el, id) {
    const s = this.SPIELE[id];
    if (!s) { location.hash = '#/'; return; }
    el.innerHTML = `<div class="wn-seite" style="--farbe:${s.farbe}">
      <div class="wn-kopf"><a class="zurueck" href="#/">${Icons.raw('back')}Startseite</a><h2>${s.titel}</h2></div>
      <div id="wn-spiel"></div></div>`;
    const platz = document.getElementById('wn-spiel');
    if (id === 'glocken') Glockenecho.zeigen(platz);
    else if (id === 'schlitten') Schlittenfahrt.zeigen(platz);
    else if (id === 'baum') Christbaum.zeigen(platz);
    else if (id === 'schneeball') Schneeball.zeigen(platz);
    else Liederraten.zeigen(platz);
  },
};

/* ---------- Glockenspiel-Echo ----------
   Ein Lied besteht aus Zeilen, eine Zeile aus Motiven. In einer Zeile kommt jede Runde ein Motiv dazu, die nächste
   Zeile fängt neu an – so bleibt die Folge kurz genug zum Merken. Geprüft wird nur die Tonhöhe, nicht der Rhythmus.
   Leicht: die Glocken leuchten beim Vorspielen. Schwer: nur der erste Ton leuchtet, der Rest geht nach Gehör. */
const Glockenecho = {
  // Ton: [Halbtöne über c, Name, Farbe]
  TOENE: { c: [0, 'c', '#f87171'], d: [2, 'd', '#fb923c'], e: [4, 'e', '#facc15'], f: [5, 'f', '#4ade80'], g: [7, 'g', '#22d3ee'], a: [9, 'a', '#a78bfa'], C: [12, 'c²', '#f472b6'] },
  GRUND: 72,
  /* zeilen: Motive als „Ton:Dauer“ in Schlägen; ganz: Reihenfolge der Zeilen beim Vorspielen am Schluss */
  LIEDER: {
    jingle: { titel: 'Jingle Bells', bpm: 150, ganz: [0, 1, 2, 3], zeilen: [
      ['e:1 e:1 e:2', 'e:1 e:1 e:2'], ['e:1 g:1', 'c:1.5 d:.5 e:4'],
      ['f:1 f:1 f:1.5 f:.5', 'f:1 e:1 e:1 e:.5 e:.5'], ['g:1 g:1', 'f:1 d:1 c:4']] },
    morgen: { titel: 'Morgen kommt der Weihnachtsmann', bpm: 132, ganz: [0, 1, 2, 2, 0, 1], zeilen: [
      ['c:1 c:1 g:1 g:1', 'a:1 a:1 g:2'], ['f:1 f:1 e:1 e:1', 'd:1 d:1 c:2'], ['g:1 g:1 f:1 f:1', 'e:1 e:1 d:2']] },
    kinderlein: { titel: 'Ihr Kinderlein, kommet', bpm: 84, ganz: [0, 1, 0, 1, 2, 3, 4, 5], zeilen: [
      ['g:.5 g:1 e:.5 g:.5', 'g:1 e:.5'], ['g:.5 f:1', 'd:.5 f:.5 e:1.5'], ['e:.5 d:1 d:.5 d:.5', 'f:1 f:.5 f:.5'],
      ['e:1 e:.5', 'e:.5 a:1.5'], ['g:.5 g:1 g:.5 g:.5', 'C:1 g:.5'], ['e:.5 g:1', 'f:.5 d:.5 c:1.5']] },
  },
  lied: 'jingle',
  schwer: false,

  noten(motiv) { return motiv.split(' ').map(x => { const [t, d] = x.split(':'); return { t, d: Number(d) }; }); },
  toeneVon(l) { const da = new Set(l.zeilen.flat().flatMap(m => this.noten(m).map(n => n.t))); return Object.keys(this.TOENE).filter(t => da.has(t)); },
  /* Alle Runden eines Lieds: Zeile 1 Motiv 1, Zeile 1 Motiv 1+2, Zeile 2 Motiv 1 … */
  runden(l) { return l.zeilen.flatMap(z => z.map((_, i) => z.slice(0, i + 1).flatMap(m => this.noten(m)))); },

  zeigen(el) {
    this.el = el;
    this.lauf = 0;
    this.phase = 'wahl';
    el.innerHTML = `
      <section class="card wn-glocken">
        <div class="wn-zeile">
          <div class="wn-wahl" role="group" aria-label="Lied">${Object.entries(this.LIEDER).map(([id, l]) => `<button type="button" data-lied="${id}">${l.titel}</button>`).join('')}</div>
          <div class="wn-wahl" role="group" aria-label="Schwierigkeit">
            <button type="button" data-schwer="0" title="Die Glocken leuchten beim Vorspielen">${Spielmenue.pegel(0, 2)}Rookie</button>
            <button type="button" data-schwer="1" title="Nur die erste Glocke leuchtet, der Rest geht nach Gehör">${Spielmenue.pegel(1, 2)}Legende</button></div>
        </div>
        <p class="wn-meldung" aria-live="polite"></p>
        <div class="wn-balken"><span></span></div>
        <div class="wn-gestell"></div>
        <div class="wn-knoepfe"><button type="button" class="primary gm-start" id="wn-los"></button><button type="button" id="wn-nochmal">${Icons.raw('volume')}Nochmal hören</button></div>
      </section>`;
    el.querySelectorAll('[data-lied]').forEach(b => b.addEventListener('click', () => { this.lied = b.dataset.lied; this.bereit(); }));
    el.querySelectorAll('[data-schwer]').forEach(b => b.addEventListener('click', () => { this.schwer = b.dataset.schwer === '1'; this.bereit(); }));
    el.querySelector('#wn-los').addEventListener('click', () => (this.phase === 'wahl' || this.phase === 'fertig' ? this.start() : this.bereit()));
    el.querySelector('#wn-nochmal').addEventListener('click', () => { if (this.phase === 'spielen') this.vorspielen(); });
    const taste = e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const g = this.el.querySelectorAll('.wn-glocke')[Number(e.key) - 1];
      if (g) this.schlag(g.dataset.ton);
    };
    document.addEventListener('keydown', taste);
    App.beimAufraeumen(() => { this.lauf++; document.removeEventListener('keydown', taste); });
    this.bereit();
  },

  /* Zurück zur Auswahl: Glocken des gewählten Lieds aufhängen, frei ausprobieren erlaubt */
  bereit() {
    this.lauf++;
    Ton.stopp();
    this.phase = 'wahl';
    const l = this.LIEDER[this.lied];
    this.el.querySelectorAll('[data-lied]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lied === this.lied)));
    this.el.querySelectorAll('[data-schwer]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.schwer === '1') === this.schwer)));
    this.el.querySelector('.wn-gestell').innerHTML = this.toeneVon(l).map((t, i) => `
      <button type="button" class="wn-glocke" data-ton="${t}" style="--ton:${this.TOENE[t][2]};--gross:${1 - i * 0.045}" aria-label="Glocke ${this.TOENE[t][1]}">
        <svg viewBox="0 0 100 120" aria-hidden="true"><path class="band" d="M50 0V16"/><circle class="kloeppel" cx="50" cy="103" r="9"/>
          <path class="koerper" d="M50 12c-20 0-27 16-28 36-1 21-5 32-14 42-3 4-1 8 4 8h76c5 0 7-4 4-8-9-10-13-21-14-42-1-20-8-36-28-36z"/>
          <path class="glanz" d="M38 26c-6 7-7 18-8 32"/></svg>
        <span>${this.TOENE[t][1]}</span></button>`).join('');
    this.el.querySelectorAll('.wn-glocke').forEach(g => {
      g.addEventListener('pointerdown', e => { e.preventDefault(); this.schlag(g.dataset.ton); });
      g.addEventListener('click', e => { if (e.detail === 0) this.schlag(g.dataset.ton); });   // Tastatur
    });
    const best = Weihnachten.merker()[this.schluessel()];
    this.melde(best === undefined ? 'Probier die Glocken aus!' : `Dein bestes Ergebnis: ${this.fehlerText(best)}.`);
    this.balken(0);
    this.knoepfe();
  },
  schluessel() { return `glocken-${this.lied}-${this.schwer ? 'schwer' : 'leicht'}`; },
  fehlerText(n) { return n === 0 ? 'ohne Fehler' : n === 1 ? '1 Fehler' : `${n} Fehler`; },
  melde(text, art = '') { const m = this.el.querySelector('.wn-meldung'); m.textContent = text; m.className = `wn-meldung ${art}`; },
  balken(anteil) { this.el.querySelector('.wn-balken span').style.width = `${anteil * 100}%`; },
  knoepfe() {
    const los = this.el.querySelector('#wn-los');
    los.textContent = this.phase === 'wahl' ? 'Start' : this.phase === 'fertig' ? 'Nochmal!' : 'Abbrechen';
    los.classList.toggle('primary', this.phase === 'wahl' || this.phase === 'fertig');
    this.el.querySelector('#wn-nochmal').disabled = this.phase !== 'spielen';
    this.el.querySelector('.wn-gestell').classList.toggle('hoeren', this.phase === 'hoeren');
  },

  start() {
    this.folgen = this.runden(this.LIEDER[this.lied]);
    this.nr = 0;
    this.fehler = 0;
    this.vorspielen(400);
  },
  klang(t, zeit) { Ton.anschlag(this.GRUND + this.TOENE[t][0], 'glockenspiel', zeit); },
  schwingen(t, art = '') {
    const g = this.el.querySelector(`.wn-glocke[data-ton="${t}"]`);
    if (!g) return;
    g.classList.remove('schwingt', 'falsch');
    void g.offsetWidth;             // Animation neu starten, auch bei gleichen Tönen hintereinander
    g.classList.add('schwingt');
    if (art) g.classList.add(art);
    clearTimeout(g.uhr);
    g.uhr = setTimeout(() => g.classList.remove('schwingt', 'falsch'), 420);
  },
  spaeter(fn, ms) { const l = this.lauf; App.spaeter(() => { if (l === this.lauf) fn(); }, ms); },

  /* Folge abspielen; leuchtet(i) sagt, welche Glocken dabei schwingen */
  abspielen(noten, leuchtet, danach, warten = 0) {
    const schlag = 60 / this.LIEDER[this.lied].bpm;
    const t0 = Ton.jetzt() + warten / 1000 + 0.1;
    let t = 0;
    noten.forEach((n, i) => {
      this.klang(n.t, t0 + t);
      if (leuchtet(i)) this.spaeter(() => this.schwingen(n.t), warten + 100 + t * 1000);
      t += n.d * schlag;
    });
    this.spaeter(danach, warten + 100 + (t - noten.at(-1).d * schlag) * 1000 + 450);
  },
  vorspielen(warten = 0) {
    this.lauf++;
    Ton.stopp();
    this.phase = 'hoeren';
    this.stelle = 0;
    this.melde('Hör gut zu …');
    this.knoepfe();
    this.abspielen(this.folgen[this.nr], i => !this.schwer || i === 0, () => {
      this.phase = 'spielen';
      this.melde(`Du bist dran: ${this.folgen[this.nr].length} Töne`, 'dran');
      this.knoepfe();
    }, warten);
  },

  schlag(t) {
    if (this.phase === 'hoeren') return;
    if (this.phase !== 'spielen') { this.klang(t); this.schwingen(t); return; }
    const folge = this.folgen[this.nr];
    this.klang(t);
    if (folge[this.stelle].t !== t) {
      this.fehler++;
      this.schwingen(t, 'falsch');
      this.phase = 'hoeren';
      this.melde('Fast! Hör nochmal zu.', 'daneben');
      this.knoepfe();
      this.spaeter(() => this.vorspielen(), 1000);
      return;
    }
    this.schwingen(t);
    this.stelle++;
    if (this.stelle < folge.length) { this.melde(`Noch ${folge.length - this.stelle}`, 'dran'); return; }
    this.nr++;
    this.balken(this.nr / this.folgen.length);
    this.phase = 'hoeren';
    this.knoepfe();
    this.melde('Richtig!', 'gut');
    this.spaeter(() => (this.nr < this.folgen.length ? this.vorspielen() : this.finale()), 900);
  },

  finale() {
    const l = this.LIEDER[this.lied];
    const k = this.schluessel(), alt = Weihnachten.merker()[k];
    if (alt === undefined || this.fehler < alt) Weihnachten.merken(k, this.fehler);
    this.melde(`Geschafft, ${this.fehlerText(this.fehler)}! Das war „${l.titel}“:`, 'gut');
    this.abspielen(l.ganz.flatMap(z => l.zeilen[z].flatMap(m => this.noten(m))), () => true, () => {
      this.phase = 'fertig';
      this.melde(`„${l.titel}“ geschafft, ${this.fehlerText(this.fehler)}!`, 'gut');
      this.knoepfe();
    }, 700);
  },
};

/* ---------- Schlittenfahrt ----------
   Die Uhr ist der Ton (AudioContext), abzüglich der Verzögerung bis zum Lautsprecher: was man hört, sieht und tippt,
   hat dieselbe Zeit. Ein Hindernis steht genau auf dem Schlag am Absprung (leuchtender Streifen im Schnee); der
   Schlitten ist eine halbe Sprungdauer später genau darüber. */
const Schlittenfahrt = {
  /* muster: Schläge mit Hindernis je Takt, der Reihe nach wiederholt */
  STUFEN: [
    { name: 'Gemütlich', bpm: 88, muster: [[0, 2]], strophe: false },
    { name: 'Flott', bpm: 108, muster: [[0, 2], [0, 1, 2], [0, 2], [0, 2, 3]], strophe: true },
    { name: 'Rasant', bpm: 132, muster: [[0, 1, 2], [0, 2, 3], [0, 1, 2, 3], [0, 2]], strophe: true },
    // Turbo (Tom, 22.12.2026): auch Hindernisse zwischen den Schlägen („und“), man muss genauer treffen
    { name: 'Turbo', bpm: 144, muster: [[0, 1, 2, 3], [0, 1.5, 3], [0, 1, 2.5], [0, 1.5, 2.5]], strophe: true, fenster: 0.12, genau: 0.05 },
  ],
  FENSTER: 0.17,      // so weit darf man neben dem Schlag liegen (Sekunden), Turbo hat eigene Werte
  GENAU: 0.07,
  /* Melodie je Takt: „Halbton über c²:Dauer“ */
  STROPHE: ['-5:1 4:1 2:1 0:1', '-5:3 -5:.5 -5:.5', '-5:1 4:1 2:1 0:1', '-3:4', '-3:1 5:1 4:1 2:1', '-1:4', '7:1 7:1 5:1 2:1', '4:4'],
  STROPHE_AKKORDE: 'C C C F F G G C'.split(' '),
  REFRAIN: ['4:1 4:1 4:2', '4:1 4:1 4:2', '4:1 7:1 0:1.5 2:.5', '4:4', '5:1 5:1 5:1.5 5:.5', '5:1 4:1 4:1 4:.5 4:.5', '4:1 2:1 2:1 4:1', '2:2 7:2',
    '4:1 4:1 4:2', '4:1 4:1 4:2', '4:1 7:1 0:1.5 2:.5', '4:4', '5:1 5:1 5:1.5 5:.5', '5:1 4:1 4:1 4:.5 4:.5', '7:1 7:1 5:1 2:1', '0:4'],
  REFRAIN_AKKORDE: 'C C C C F C D G C C C C F C G C'.split(' '),
  AKKORDE: { C: [48, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], D: [50, 60, 62, 66] },
  stufe: 0,

  zeigen(el) {
    this.el = el;
    this.laeuft = false;
    el.innerHTML = `
      <section class="card wn-schlitten">
        <div class="wn-buehne"><canvas aria-label="Schlittenfahrt: im Takt tippen"></canvas>
          <div class="wn-anzeige"><span id="wn-geschenke"></span><button type="button" class="small" id="wn-stopp" hidden>Abbrechen</button></div>
          <div class="wn-ruf" aria-hidden="true"></div>
          <div class="wn-tafel"></div>
        </div>
      </section>`;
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
    this.flocken = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, v: 0.04 + Math.random() * 0.07 }));
    this.buehne.addEventListener('pointerdown', e => { if (e.target.closest('button') || !this.laeuft) return; e.preventDefault(); this.tippen(); });
    const taste = e => {
      if (!this.laeuft || e.repeat || (e.key !== ' ' && e.key !== 'ArrowUp' && e.key !== 'Enter')) return;
      e.preventDefault();
      this.tippen();
    };
    const weg = () => { if (document.hidden && this.laeuft) this.abbrechen(); };   // Sperrbildschirm, anderer Tab
    document.addEventListener('keydown', taste);
    document.addEventListener('visibilitychange', weg);
    el.querySelector('#wn-stopp').addEventListener('click', () => this.abbrechen());
    let bild = 0;
    const schritt = () => { this.zeichnen(); bild = requestAnimationFrame(schritt); };
    App.beimAufraeumen(() => {
      cancelAnimationFrame(bild); this.beenden();
      window.removeEventListener('resize', groesse);
      document.removeEventListener('keydown', taste);
      document.removeEventListener('visibilitychange', weg);
    });
    this.reihe = [];
    this.zustand();
    this.tafel();
    schritt();
  },

  zustand() { this.sprung = -9; this.rumpel = -9; this.treffer = 0; this.genau = 0; this.serie = 0; this.beste = 0; },

  tafel(ergebnis = '') {
    const t = this.el.querySelector('.wn-tafel');
    t.hidden = false;
    t.innerHTML = `${Spielmenue.kopf('schlitten', 'Tippen = springen. Voll auf den Schlag!', ergebnis)}
      ${Spielmenue.stufen(this, i => { const best = Weihnachten.merker()[`schlitten-${i}`]; return best === undefined ? 'neu' : `Rekord ${best}`; })}
      ${Spielmenue.start(ergebnis, 'wn-fahrt')}`;
    t.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => {
      this.stufe = Number(b.dataset.stufe);
      t.querySelectorAll('[data-stufe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    t.querySelector('#wn-fahrt').addEventListener('click', () => this.start());
    this.el.querySelector('#wn-stopp').hidden = true;
  },

  start() {
    const s = this.STUFEN[this.stufe];
    this.schlag = 60 / s.bpm;
    this.fenster = s.fenster || this.FENSTER;
    this.genauBis = s.genau || this.GENAU;
    this.sprungDauer = Math.min(0.44, this.schlag * 0.88);
    this.zustand();
    const takte = [...(s.strophe ? this.STROPHE : []), ...this.REFRAIN];
    const akkorde = [...(s.strophe ? this.STROPHE_AKKORDE : []), ...this.REFRAIN_AKKORDE];
    this.ende = (takte.length + 1) * 4 * this.schlag;       // ein Takt Vorzähler
    // Letzter Takt bleibt frei zum Ausgleiten
    this.reihe = takte.slice(0, -1).flatMap((_, i) => s.muster[i % s.muster.length].map(b => ({ zeit: (4 + i * 4 + b) * this.schlag, art: (i + Math.round(b)) % 3, stand: '' })));
    /* Alle Klänge als Liste nach Zeit, geplant wird immer nur ein Stück voraus */
    const k = [];
    for (let b = 0; b < 4; b++) k.push([b, () => Ton.klick(this.vor(b), b === 0)]);
    takte.forEach((takt, i) => {
      let b = 4 + i * 4;
      takt.split(' ').forEach(n => {
        const [m, d] = n.split(':').map(Number), bei = b;
        k.push([bei, () => { this.ton(72 + m, 'glockenspiel', bei, 1, d); this.ton(72 + m, 'klavier', bei, 0.55, d); }]);
        b += d;
      });
      const [bass, ...rest] = this.AKKORDE[akkorde[i]], a = 4 + i * 4;
      [0, 2].forEach(v => k.push([a + v, () => this.ton(v ? bass + 7 : bass, 'klavier', a + v, 0.8, 0.9)]));
      [1, 3].forEach(v => k.push([a + v, () => rest.forEach(m => this.ton(m, 'klavier', a + v, 0.22, 0.5))]));
      for (let v = 0; v < 4; v += 0.5) k.push([a + v, () => this.schelle(a + v, v % 1 ? 0.45 : 1)]);
    });
    this.klaenge = k.sort((x, y) => x[0] - y[0]);
    Ton.stopp();
    this.t0 = Ton.jetzt() + 0.35;
    this.laeuft = true;
    this.el.querySelector('.wn-tafel').hidden = true;
    this.el.querySelector('#wn-stopp').hidden = false;
    this.stand();
    clearInterval(this.uhr);
    this.uhr = setInterval(() => this.planen(), 60);
    this.planen();
  },
  /* Sekunden ab jetzt bis zu Schlag b (Ton.klick rechnet relativ und legt selbst 0,02 s drauf) */
  vor(b) { return Math.max(0, this.t0 + b * this.schlag - Ton.jetzt() - 0.02); },
  ton(midi, klang, b, laut, dauer) {
    const t = this.t0 + b * this.schlag;
    Ton.anschlag(midi, klang, t, laut)(t + dauer * this.schlag * 0.95);
  },
  /* Schellenkranz: kurzes, sehr hohes Rauschen */
  schelle(b, laut) {
    const c = Ton.audio(), t = this.t0 + b * this.schlag;
    const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    q.buffer = Ton.rauschen();
    f.type = 'bandpass'; f.frequency.value = 8200; f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16 * laut, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    q.connect(f).connect(g).connect(Ton.ausgang);
    q.start(t); q.stop(t + 0.14);
  },
  planen() {
    const bis = (Ton.jetzt() - this.t0 + 0.35) / this.schlag;
    while (this.klaenge.length && this.klaenge[0][0] <= bis) this.klaenge.shift()[1]();
  },

  /* Zeit im Lied, so wie man es gerade hört */
  zeit() { return Ton.jetzt() - Ton.verzoegerung() - this.t0; },

  tippen() {
    const t = this.zeit();
    if (t - this.sprung < this.sprungDauer * 0.8) return;     // noch in der Luft
    this.sprung = t;
    const ziel = this.reihe.filter(h => !h.stand && Math.abs(h.zeit - t) <= this.fenster).sort((a, b) => Math.abs(a.zeit - t) - Math.abs(b.zeit - t))[0];
    if (!ziel) { this.serie = 0; if (t > 3 * this.schlag) this.ruf('zu früh', 'daneben'); return; }
    ziel.stand = 'gut';
    this.treffer++;
    this.beste = Math.max(this.beste, ++this.serie);
    const genau = Math.abs(ziel.zeit - t) <= this.genauBis;
    if (genau) this.genau++;
    this.ruf(this.serie >= 5 && this.serie % 5 === 0 ? `${this.serie} in Folge!` : genau ? 'Genau!' : 'Gut', genau ? 'genau' : 'gut');
    this.stand();
  },
  ruf(text, art) {
    const r = this.el.querySelector('.wn-ruf');
    r.textContent = text;
    r.className = 'wn-ruf';
    void r.offsetWidth;
    r.className = `wn-ruf zeigt ${art}`;
  },
  stand() { this.el.querySelector('#wn-geschenke').textContent = this.laeuft ? `${this.treffer} / ${this.reihe.length} Geschenke` : ''; },

  beenden() {
    this.laeuft = false;
    clearInterval(this.uhr);
    this.klaenge = [];
  },
  abbrechen() { this.beenden(); Ton.stopp(); this.reihe = []; this.stand(); this.tafel(); },
  fertig() {
    this.beenden();
    const k = `schlitten-${this.stufe}`, alt = Weihnachten.merker()[k], n = this.reihe.length;
    const rekord = alt === undefined || this.treffer > alt;
    if (rekord) Weihnachten.merken(k, this.treffer);
    const anteil = this.treffer / n;
    const lob = anteil === 1 ? 'Perfekte Fahrt!' : anteil >= 0.85 ? 'Super gefahren!' : anteil >= 0.6 ? 'Gute Fahrt!' : 'Ganz schön holprig!';
    this.reihe = [];
    this.stand();
    this.tafel(`<h3>${lob}</h3><p><strong>${this.treffer} von ${n}</strong> Geschenken${rekord && alt !== undefined ? ' – neuer Rekord!' : ''}<br>${this.genau}-mal ganz genau, ${this.beste} in Folge</p>`);
  },

  /* ---------- Bild ---------- */
  zeichnen() {
    const g = this.canvas.getContext('2d'), { b, h } = this;
    if (!b) return;
    const jetzt = performance.now() / 1000;
    const t = this.laeuft ? this.zeit() : -9;
    if (this.laeuft) {
      this.reihe.forEach(x => { if (!x.stand && t > x.zeit + this.fenster) { x.stand = 'weg'; this.serie = 0; this.rumpel = t; this.ruf('Rumms!', 'daneben'); } });
      if (t > this.ende) { this.fertig(); return; }
    }
    const tempo = Math.min(460, Math.max(250, b * 0.42));
    if (this.laeuft) this.weg = t * tempo; else this.weg = (this.weg || 0) + 0.6;
    const weg = this.weg, boden = h * 0.78, mass = Math.min(1, Math.max(0.68, b / 800));

    const himmel = g.createLinearGradient(0, 0, 0, h);
    himmel.addColorStop(0, '#0b1033'); himmel.addColorStop(0.6, '#2c2a6b'); himmel.addColorStop(1, '#6d5bb0');
    g.fillStyle = himmel; g.fillRect(0, 0, b, h);
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) g.fillRect((i * 137.5) % b, (i * 61.8) % (h * 0.5), i % 5 ? 1.4 : 2.4, i % 5 ? 1.4 : 2.4);
    g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(b * 0.84, h * 0.2, h * 0.075, 0, 7); g.fill();
    // Hügel in zwei Ebenen, die vordere mit Tannen
    [[0.12, 0.6, '#4a4590', 0.07, 210], [0.35, 0.7, '#8f8bd0', 0.045, 150]].forEach(([mal, y, farbe, hoch, breit]) => {
      g.fillStyle = farbe; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= b + 12; x += 12) g.lineTo(x, h * y + Math.sin((x + weg * mal) / breit) * h * hoch);
      g.lineTo(b, h); g.fill();
    });
    const abstand = 170, versatz = weg * 0.35;
    for (let i = Math.floor(versatz / abstand); i * abstand - versatz < b + 80; i++) this.tanne(g, i * abstand - versatz + (((i * 53) % 60) + 60) % 60, boden + 4, 0.55 + (((i * 7) % 5) + 5) % 5 * 0.09, '#2f5d57');
    // Schnee
    const schnee = g.createLinearGradient(0, boden, 0, h);
    schnee.addColorStop(0, '#ffffff'); schnee.addColorStop(1, '#c7d2fe');
    g.fillStyle = schnee; g.fillRect(0, boden, b, h);
    g.strokeStyle = 'rgba(129,140,248,.35)'; g.lineWidth = 2;
    for (let x = -(((weg % 90) + 90) % 90); x < b; x += 90) { g.beginPath(); g.moveTo(x, boden + (h - boden) * 0.55); g.lineTo(x + 34, boden + (h - boden) * 0.55); g.stroke(); }

    // Absprung und Schlitten
    const sx = Math.max(62, b * 0.2), halb = (this.sprungDauer || 0.44) / 2, absprung = sx + halb * tempo;
    if (this.laeuft) {
      const puls = 1 - ((t / this.schlag) % 1 + 1) % 1;
      g.fillStyle = `rgba(245,158,11,${0.35 + puls * 0.55})`;
      g.beginPath(); g.ellipse(absprung, boden + 9, 24 * mass + puls * 6, 6, 0, 0, 7); g.fill();
      this.reihe.forEach(x => {
        const px = absprung + (x.zeit - t) * tempo;
        if (px > -60 && px < b + 60) this.hindernis(g, px, boden + 5, x, mass, t);
      });
      if (t < 4 * this.schlag && t > -0.1) {
        g.fillStyle = '#fff'; g.font = `800 ${h * 0.22}px system-ui, sans-serif`; g.textAlign = 'center';
        g.fillText(String(Math.max(1, Math.floor(t / this.schlag) + 1)), b / 2, h * 0.45);
      }
    }
    const s = this.laeuft ? (t - this.sprung) / this.sprungDauer : 2;
    const hoch = s >= 0 && s <= 1 ? Math.sin(s * Math.PI) : 0;
    const r = this.laeuft ? t - this.rumpel : 9;
    const kipp = r < 0.4 ? Math.sin(r * 40) * 0.16 * (1 - r / 0.4) : hoch ? (s - 0.5) * 0.35 : Math.sin(jetzt * 6) * 0.012;
    this.schlitten(g, sx, boden + 8 - hoch * 74 * mass, mass, kipp);

    g.fillStyle = 'rgba(255,255,255,.85)';
    this.flocken.forEach(f => {
      const y = (f.y + jetzt * f.v) % 1, x = ((f.x * b - weg * 0.25 + Math.sin(jetzt + f.y * 9) * 8) % b + b) % b;
      g.beginPath(); g.arc(x, y * h, f.r, 0, 7); g.fill();
    });
  },
  tanne(g, x, y, m, farbe) {
    g.fillStyle = '#4b2e1e'; g.fillRect(x - 4 * m, y - 14 * m, 8 * m, 14 * m);
    [[34, 12, 44], [27, 36, 40], [19, 60, 36]].forEach(([w, u, hh]) => {
      g.fillStyle = farbe; g.beginPath(); g.moveTo(x - w * m, y - u * m); g.lineTo(x, y - (u + hh) * m); g.lineTo(x + w * m, y - u * m); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(x - w * 0.34 * m, y - (u + hh * 0.66) * m); g.lineTo(x, y - (u + hh) * m); g.lineTo(x + w * 0.34 * m, y - (u + hh * 0.66) * m); g.fill();
    });
  },
  /* Hindernis: Schneemann, Baumstamm oder Zuckerstange; übersprungen fliegt ein Geschenk nach oben */
  hindernis(g, x, y, was, m, t) {
    g.save(); g.translate(x, y); g.scale(m, m);
    if (was.stand === 'weg') g.rotate(0.5);
    if (was.art === 0) {
      g.fillStyle = '#f8fafc'; g.strokeStyle = '#94a3b8'; g.lineWidth = 1.5;
      [[0, -13, 14], [0, -34, 10]].forEach(k => { g.beginPath(); g.arc(...k, 0, 7); g.fill(); g.stroke(); });
      g.fillStyle = '#1e293b'; g.fillRect(-9, -46, 18, 3); g.fillRect(-6, -56, 12, 11);
      g.beginPath(); g.arc(-3.5, -36, 1.5, 0, 7); g.arc(3.5, -36, 1.5, 0, 7); g.fill();
      g.fillStyle = '#f97316'; g.beginPath(); g.moveTo(0, -34); g.lineTo(-10, -31.5); g.lineTo(0, -30.5); g.fill();
    } else if (was.art === 1) {
      g.fillStyle = '#7c4a2a'; g.beginPath(); g.roundRect(-22, -22, 44, 22, 8); g.fill();
      g.fillStyle = '#e7c49a'; g.beginPath(); g.ellipse(18, -11, 6, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-20, -26, 36, 8, 4); g.fill();
    } else {
      const stange = () => { g.beginPath(); g.moveTo(-7, 0); g.lineTo(-7, -34); g.arc(2, -34, 9, Math.PI, 0); g.lineTo(11, -28); g.stroke(); };
      g.lineCap = 'round';
      g.strokeStyle = '#b91c1c'; g.lineWidth = 11; stange();
      g.strokeStyle = '#fff'; g.lineWidth = 8.5; stange();
      g.lineCap = 'butt'; g.strokeStyle = '#ef4444'; g.setLineDash([6, 6]); stange(); g.setLineDash([]);
    }
    g.restore();
    if (was.stand === 'gut') {
      const s = Math.max(0, t - was.zeit);
      g.save(); g.globalAlpha = Math.max(0, 1 - s * 1.3); g.translate(x, y - 60 * m - s * 90); this.geschenk(g, 0, 0, 20 * m, '#ef4444'); g.restore();
    }
  },
  geschenk(g, x, y, a, farbe) {
    g.fillStyle = farbe; g.fillRect(x - a / 2, y - a, a, a);
    g.fillStyle = '#fde68a'; g.fillRect(x - a * 0.09, y - a, a * 0.18, a); g.fillRect(x - a / 2, y - a * 0.6, a, a * 0.18);
    g.strokeStyle = '#fde68a'; g.lineWidth = a * 0.1;
    g.beginPath(); g.ellipse(x - a * 0.17, y - a * 1.1, a * 0.17, a * 0.1, 0.5, 0, 7); g.ellipse(x + a * 0.17, y - a * 1.1, a * 0.17, a * 0.1, -0.5, 0, 7); g.stroke();
  },
  schlitten(g, x, y, m, kipp) {
    g.save(); g.translate(x, y); g.scale(m, m); g.rotate(kipp);
    g.lineCap = 'round'; g.strokeStyle = '#78350f'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-46, 0); g.lineTo(38, 0); g.quadraticCurveTo(58, -2, 54, -22); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-28, -14); g.moveTo(18, 0); g.lineTo(18, -14); g.stroke();
    g.fillStyle = '#dc2626'; g.beginPath(); g.roundRect(-46, -23, 88, 11, 5); g.fill();
    this.geschenk(g, -33, -23, 20, '#22c55e'); this.geschenk(g, -14, -23, 16, '#8b5cf6');
    // Kind mit Mütze und Schal
    g.fillStyle = '#2563eb'; g.beginPath(); g.roundRect(0, -53, 22, 32, 9); g.fill();
    g.strokeStyle = '#1e3a8a'; g.lineWidth = 8; g.beginPath(); g.moveTo(12, -26); g.lineTo(34, -26); g.stroke();
    g.strokeStyle = '#2563eb'; g.lineWidth = 6; g.beginPath(); g.moveTo(14, -44); g.lineTo(32, -36); g.stroke();
    // Kopf wie bei der Schneeballschlacht, der Schal weht nach hinten
    g.strokeStyle = '#facc15'; g.lineWidth = 6; g.beginPath(); g.moveTo(3, -51); g.lineTo(-15, -47 + kipp * 20); g.stroke();
    g.save(); g.translate(11, -13); g.scale(0.66, 0.66);
    Schneeball.gesicht(g);
    g.strokeStyle = '#facc15'; g.lineWidth = 9; g.beginPath(); g.moveTo(-13, -57); g.lineTo(13, -57); g.stroke();
    Schneeball.muetze(g, '#dc2626');
    g.restore();
    g.restore();
  },
};
