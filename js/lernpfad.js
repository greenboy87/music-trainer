/* Lernpfad (geführter Modus, Dezember 2026): statt des ganzen Katalogs wählt man auf der
   Startseite eine Kategorie und spielt dort ein Level nach dem anderen – von leicht nach schwer.
   Ein Schalter über den Spielen („Lernpfad“) schaltet zurück zum Katalog mit allen Spielen
   (localStorage `musiktrainer-ansicht`: 'pfad' | 'katalog', Standard ist der Lernpfad).

   Ein Level ist eine Stufe eines Spiels aus SPIELE oder eine eigene Seite (Prüfungen,
   Drum-Trainer, Piano-Songs). Geschafft ist es ab GESCHAFFT Sternen (Note 3) – dieselbe Grenze
   wie der Knopf zur nächsten Stufe im Ergebnis. Das nächste Level wird frei, sobald alle davor
   geschafft sind; schon Geschafftes (auch aus dem Katalog) bleibt immer spielbar.
   Es wird nichts Neues gespeichert: der Stand kommt ganz aus dem Fortschritt.

   Reihenfolge der Spielstufen: alle ersten Stufen der Kategorie, dann nach dem Anteil im Spiel
   (Stufe 3 von 6 = Stufe 2 von 4) – so wird jedes Spiel gleichmäßig schwerer. Bei den
   Notenspielen (gleiche Stufen in allen Spielen) heißt das: erst Junior 1 in allen Spielen usw. */

const Lernpfad = {
  GESCHAFFT: 4,
  ETAPPE: 5,          // Levels je Etappe, wenn die Spiele keine gemeinsamen Stufennamen haben

  an() { try { return localStorage.getItem('musiktrainer-ansicht') !== 'katalog'; } catch { return true; } },
  setzen(an) { try { localStorage.setItem('musiktrainer-ansicht', an ? 'pfad' : 'katalog'); } catch { /* privat */ } },

  /* Kategorien in der Reihenfolge der Startseite */
  bereiche() { return [...new Set([...App.spiele().map(s => s.bereich), 'Piano'])]; },
  slug(b) { return encodeURIComponent(b); },

  /* Level einer Spielstufe */
  spielLevel(spiel, stufe) {
    const st = spiel.stufen[stufe];
    const nr = stufenReihe(spiel).indexOf(stufe) + 1;
    return { art: 'spiel', spiel, stufe, titel: spiel.titel, info: st.info ? `${st.name} · ${st.info}` : `Stufe ${nr} · ${st.name}`,
      gruppe: st.name, farbe: spiel.farbe, icon: spiel.icon, max: Bewertung.MAX,
      sterne: () => Fortschritt.bester(spiel.id, stufe).sterne };
  },

  /* Level einer eigenen Seite: geschafft, sobald dort GESCHAFFT Sterne gesammelt sind */
  seitenLevel(href, titel, info, farbe, icon, sterne, max) {
    return { art: 'seite', href, titel, info, farbe, icon, sterne, max };
  },

  /* Spielstufen gleichmäßig verzahnt (siehe oben) */
  verzahnt(spiele) {
    const liste = [];
    spiele.forEach((sp, nr) => stufenReihe(sp).forEach((stufe, platz, reihe) =>
      liste.push({ l: this.spielLevel(sp, stufe), anteil: platz / reihe.length, nr })));
    return liste.sort((a, b) => a.anteil - b.anteil || a.nr - b.nr).map(x => x.l);
  },

  schritte(bereich) {
    const spiele = App.spiele().filter(s => s.bereich === bereich);
    const finde = id => spiele.find(s => s.id === id);
    if (bereich === 'Piano') {
      return App.klavierLieder().map(l => this.seitenLevel(`#/klavierpruefung/${l.id}`, l.titel, l.text, l.farbe, 'piano',
        () => Klavierpruefung.sterneSumme(l.id), Klavierpruefung.sterneMax(l.id)));
    }
    if (bereich === 'Drums') {
      const gh = finde('groove-hoeren'), fh = finde('fill-hoeren');
      return [
        this.seitenLevel('#/drumgrooves', 'Drumgrooves', 'Die fünf Grooves mitspielen', '#fb923c', 'drum', () => Drumgrooves.sterneSumme(), 30),
        ...(gh ? stufenReihe(gh).map(i => this.spielLevel(gh, i)) : []),
        this.seitenLevel('#/groovefill', 'Groove + Fill', '1 Takt Groove, 1 Takt Fill', '#818cf8', 'drum', () => Drumgrooves.sterneSumme('fill'), 48),
        ...(fh ? stufenReihe(fh).map(i => this.spielLevel(fh, i)) : []),
        this.seitenLevel('#/drumgrooves2', 'Drumgrooves Part II', 'Fünf Level mit mehr Bassdrum', '#f472b6', 'drum', () => Drumgrooves.sterneSumme('part2'), 30),
        ...spiele.filter(s => s !== gh && s !== fh).flatMap(s => stufenReihe(s).map(i => this.spielLevel(s, i))),
        // Songs aus dem Unterricht nur mit Anmeldung (Tom, 15.12.2026)
        ...(Konto.angemeldet() ? [this.seitenLevel('#/endofbeginning', 'End of Beginning', 'Die Drumstimme des Songs mitspielen', '#4f5bd5', 'drum', () => Drumgrooves.sterneSumme('eob'), 24)] : []),
      ];
    }
    const liste = this.verzahnt(spiele);
    if (bereich === 'Rhythmus') liste.push(this.seitenLevel('#/pruefung', 'Prüfungen', 'Rhythmus-Zeilen auf den Pads – Klasse 5 und 6',
      '#5eead4', 'drum', () => Pruefungsseite.sterneSumme(), 60));
    return liste;
  },

  geschafft(l) { return l.sterne() >= this.GESCHAFFT; },

  /* Stand: wie viele geschafft, welches das aktuelle ist (das erste nicht geschaffte) */
  stand(schritte) {
    const fertig = schritte.map(l => this.geschafft(l));
    const aktuell = fertig.indexOf(false);
    return { fertig, anzahl: fertig.filter(Boolean).length, aktuell: aktuell < 0 ? schritte.length : aktuell };
  },
  frei(stand, i) { return i <= stand.aktuell || stand.fertig[i]; },

  /* Gemeinsame Stufennamen (Notenspiele: Junior 1, Junior 2 …) werden zu Etappen-Überschriften,
     sonst Etappen zu je ETAPPE Levels */
  etappen(schritte) {
    const namen = schritte.filter(l => l.art === 'spiel');
    const spiele = [...new Set(namen.map(l => l.spiel))];
    const gleich = spiele.length > 1 && spiele.every(s => stufenReihe(s).map(i => s.stufen[i].name).join('|')
      === stufenReihe(spiele[0]).map(i => spiele[0].stufen[i].name).join('|')) && namen.length === schritte.length;
    return schritte.map((l, i) => gleich ? l.gruppe : `Etappe ${Math.floor(i / this.ETAPPE) + 1}`);
  },

  /* Die Timeline: ein Punkt je Level – geschafft, aktuell, offen */
  // einfarbig: alle Punkte in der Farbe der Kachel (Startseite), sonst jeder in der Farbe seines Spiels
  leiste(schritte, stand, einfarbig = false) {
    return `<div class="pfad-leiste" role="img" aria-label="${stand.anzahl} von ${schritte.length} Levels geschafft">${schritte.map((l, i) =>
      `<span class="${stand.fertig[i] ? 'g' : i === stand.aktuell ? 'a' : ''}"${einfarbig ? '' : ` style="--farbe:${l.farbe}"`}></span>`).join('')}</div>`;
  },

  /* ---------- Startseite: die Kategorien als Kacheln mit Timeline ---------- */
  kacheln() {
    return `<div class="pfad-bereiche">${this.bereiche().map(b => {
      const schritte = this.schritte(b);
      if (!schritte.length) return '';
      const stand = this.stand(schritte);
      const erstes = schritte[0];
      const jetzt = schritte[stand.aktuell];
      return `
        <a class="card pfad-kachel${stand.anzahl === schritte.length ? ' fertig' : ''}" id="${App.katId(b)}" href="#/pfad/${this.slug(b)}" style="--farbe:${erstes.farbe}">
          <span class="pfad-kachel-kopf">
            <span class="spiel-icon">${App.katSymbol(b)}</span>
            <span class="pfad-kachel-titel"><strong title="${esc(b)}">${esc(App.KATEGORIEN[b]?.kurz || b)}</strong>
              <span class="hint">${jetzt ? `${stand.anzahl ? 'Weiter mit' : 'Start'}: ${esc(jetzt.titel)}` : `${Icons.raw('trophy')}Alles geschafft!`}</span></span>
            <span class="pfad-kachel-zahl">${stand.anzahl} / ${schritte.length}</span>
          </span>
          ${this.leiste(schritte, stand, true)}
        </a>`;
    }).join('')}</div>`;
  },

  /* ---------- Seite einer Kategorie: die Levels als senkrechte Timeline ---------- */
  zeigen(el, slug) {
    const bereich = decodeURIComponent(slug || '');
    if (!this.bereiche().includes(bereich)) { location.hash = '#/'; return; }
    const schritte = this.schritte(bereich);
    const stand = this.stand(schritte);
    const etappen = this.etappen(schritte);
    const jetzt = schritte[stand.aktuell];
    const info = typeof BEREICH_INFO !== 'undefined' && BEREICH_INFO[bereich];
    const farbe = schritte[0]?.farbe || 'var(--accent)';   // eine Farbe je Kategorie (Tom, v203)
    el.innerHTML = `
      <a class="zurueck" href="#/">${Icons.raw('back')}Alle Kategorien</a>
      <section class="card pfad-kopf" style="--farbe:${farbe}">
        <div class="pfad-kopf-text">
          <h2>${esc(bereich)}</h2>
          ${info ? `<p class="hint">${info}</p>` : ''}
          <p class="pfad-zahl"><strong>${stand.anzahl}</strong> von ${schritte.length} Levels geschafft</p>
        </div>
        ${jetzt ? `<button type="button" class="primary pfad-los" data-nr="${stand.aktuell}">
            ${Icons.raw('play')}<span>Level ${stand.aktuell + 1}<small>${esc(jetzt.titel)}</small></span></button>`
          : `<p class="pfad-fertig">${Icons.raw('trophy')}Alles geschafft – stark!</p>`}
        ${this.leiste(schritte, stand, true)}
      </section>
      <p class="hint pfad-regel">Ab ${this.GESCHAFFT} Sternen (Note 3) ist ein Level geschafft, dann geht das nächste auf.</p>
      <ol class="pfad">${schritte.map((l, i) => {
        const zustand = stand.fertig[i] ? 'geschafft' : i === stand.aktuell ? 'aktuell' : this.frei(stand, i) ? 'offen' : 'gesperrt';
        const kopf = new Set(etappen).size > 1 && (i === 0 || etappen[i] !== etappen[i - 1]) ? `<li class="pfad-etappe"><span>${esc(etappen[i])}</span></li>` : '';
        const s = l.sterne();
        const sterne = l.art === 'spiel' ? sterneHtml(s) : `${Icons.raw('star')}${s} / ${l.max}`;
        return `${kopf}
          <li class="pfad-schritt ${zustand}" style="--farbe:${farbe}">
            <button type="button" class="pfad-level" data-nr="${i}" ${zustand === 'gesperrt' ? 'aria-disabled="true"' : ''}>
              <span class="pfad-knoten">${zustand === 'geschafft' ? Icons.raw('check') : zustand === 'gesperrt' ? Icons.raw('schloss') : i + 1}</span>
              <span class="pfad-text">
                <span class="pfad-titel">${zustand === 'aktuell' ? '<em>Jetzt dran</em>' : ''}${esc(l.titel)}</span>
                <span class="hint">${l.info}</span>
              </span>
              <span class="pfad-sterne${l.art === 'spiel' ? '' : ' zahl'}">${s || zustand !== 'gesperrt' ? sterne : ''}</span>
            </button>
          </li>`;
      }).join('')}</ol>
      <p class="pfad-hinweis" id="pfad-hinweis" aria-live="polite"></p>`;
    const hinweis = el.querySelector('#pfad-hinweis');
    el.querySelectorAll('[data-nr]').forEach(k => k.addEventListener('click', () => {
      const i = +k.dataset.nr;
      if (!this.frei(stand, i)) {
        hinweis.textContent = `Level ${i + 1} ist noch zu. Schaffe zuerst Level ${stand.aktuell + 1} mit mindestens ${this.GESCHAFFT} Sternen.`;
        hinweis.classList.remove('wackeln'); void hinweis.offsetWidth; hinweis.classList.add('wackeln');
        clearTimeout(this.hinweisWeg);
        this.hinweisWeg = setTimeout(() => { hinweis.textContent = ''; }, 4000);
        return;
      }
      this.starten(bereich, i);
    }));
    // Zum aktuellen Level scrollen (nach dem scrollTo(0, 0) der Route)
    const ziel = el.querySelector('.pfad-schritt.aktuell');
    if (ziel && stand.aktuell > 3) App.spaeter(() => ziel.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
  },

  starten(bereich, i) {
    const l = this.schritte(bereich)[i];
    if (!l) return;
    if (l.art === 'seite') { location.hash = l.href; return; }
    App.starteRunde(l.spiel, l.stufe);
    App.pfad = { bereich, nr: i };   // nach starteRunde: das räumt auf
  },

  /* Ergebnis einer Runde aus dem Lernpfad: Knöpfe und Satz zum nächsten Level */
  ergebnis(pfad, sterne, vorherGeschafft) {
    const schritte = this.schritte(pfad.bereich);
    const naechstes = schritte[pfad.nr + 1];
    const geschafft = sterne >= this.GESCHAFFT || vorherGeschafft;
    const satz = !geschafft
      ? `Für das nächste Level brauchst du mindestens ${this.GESCHAFFT} Sterne. Du schaffst das!`
      : !naechstes ? 'Das war das letzte Level dieser Kategorie!'
      : !vorherGeschafft ? `Level ${pfad.nr + 1} geschafft – Level ${pfad.nr + 2} ist jetzt frei!` : '';
    return {
      satz,
      weiter: geschafft && naechstes ? { nr: pfad.nr + 1, titel: naechstes.titel } : null,
      zurueck: `#/pfad/${this.slug(pfad.bereich)}`,
    };
  },
};
