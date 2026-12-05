/* MIDI-Keyboard (Web MIDI): ein angeschlossenes Keyboard (USB) spielt überall dort mit, wo es eine
   Klaviatur gibt – Klavier, Piano-Lieder und die Spiele „Note → Taste“.

   Web MIDI gibt es nur in Chrome, Edge und Firefox am Computer (und Chrome auf Android), nicht in Safari
   und nicht auf dem iPad. Auf dem iPad fehlt der Schalter, in Safari am Mac ist er ausgegraut mit Hinweis.
   Der Browser fragt beim ersten Einschalten um Erlaubnis. Deshalb wird MIDI nie von selbst angefragt,
   sondern erst über den Schalter „MIDI“ (Klavier, Piano-Lieder). Danach merkt sich der Browser das
   (localStorage „musiktrainer-midi“), und auch die Spiele hören ohne Nachfrage auf das Keyboard.

   Seiten melden sich mit Midi.verbinden({ an(midi, staerke), aus(midi) }) an; es gilt immer nur die
   zuletzt angemeldete Seite, beim Aufräumen (Seitenwechsel) wird sie wieder abgemeldet.
   Es werden nur Notennachrichten gelesen (keine SysEx), nichts wird gespeichert oder gesendet. */
const Midi = {
  SCHLUESSEL: 'musiktrainer-midi',
  zugang: null,
  ziel: null,
  gehalten: new Set(),        // Töne, die gerade auf dem Keyboard gedrückt sind
  anzeigen: new Set(),        // Schalter, die den Zustand zeigen

  verfuegbar() { return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function'; },
  gewuenscht() { try { return localStorage.getItem(this.SCHLUESSEL) === 'an'; } catch { return false; } },
  merken(an) { try { localStorage.setItem(this.SCHLUESSEL, an ? 'an' : 'aus'); } catch { /* privat */ } },

  /* Eine Seite mit Klaviatur hört auf das Keyboard. War MIDI schon einmal eingeschaltet, startet es gleich. */
  verbinden(ziel) {
    this.allesAus();
    this.ziel = ziel;
    if (this.gewuenscht()) this.starten();
    App.beimAufraeumen(() => { if (this.ziel === ziel) { this.allesAus(); this.ziel = null; } });
  },

  async starten() {
    if (this.zugang || !this.verfuegbar()) return !!this.zugang;
    try {
      this.zugang = await navigator.requestMIDIAccess({ sysex: false });
    } catch {
      this.merken(false);
      this.zeigen('MIDI blockiert – links neben der Adresse auf das Symbol klicken und MIDI erlauben');
      return false;
    }
    this.zugang.onstatechange = () => this.eingaengeBinden();
    this.eingaengeBinden();
    return true;
  },
  stoppen() {
    this.allesAus();
    if (this.zugang) {
      this.zugang.onstatechange = null;
      this.zugang.inputs.forEach(e => { e.onmidimessage = null; });
    }
    this.zugang = null;
    this.zeigen();
  },
  eingaengeBinden() {
    if (!this.zugang) return;
    this.zugang.inputs.forEach(e => { e.onmidimessage = n => this.nachricht(n.data); });
    this.zeigen();
  },
  geraete() {
    return this.zugang ? [...this.zugang.inputs.values()].filter(e => e.state !== 'disconnected').map(e => e.name || 'Keyboard') : [];
  },

  /* Note an (0x9n, Stärke > 0), Note aus (0x8n oder 0x9n mit Stärke 0), jeder Kanal */
  nachricht(d) {
    if (!d || d.length < 3) return;
    const art = d[0] & 0xf0, m = d[1], v = d[2];
    if (art === 0x90 && v > 0) {
      if (this.gehalten.has(m)) this.ziel?.aus(m);
      this.gehalten.add(m);
      this.ziel?.an(m, v / 127);
    } else if (art === 0x80 || art === 0x90) {
      if (!this.gehalten.delete(m)) return;
      this.ziel?.aus(m);
    }
  },
  allesAus() {
    [...this.gehalten].forEach(m => this.ziel?.aus(m));
    this.gehalten.clear();
  },

  /* Schalter „MIDI“ für eine Leiste; gibt '' zurück, wo es kein Web MIDI gibt */
  schalter(id = 'midi-schalter') {
    // Safari am Mac: ausgegraut mit Hinweis, damit man weiß, warum es nicht geht. Auf Touch-Geräten (iPad) gar nichts.
    if (!this.verfuegbar()) return navigator.maxTouchPoints > 1 ? ''
      : `<span class="schalter midi-schalter midi-fehlt" title="Web MIDI gibt es in Safari nicht – öffne den music-trainer in Chrome oder Edge">
          <span class="schalter-bahn"></span>MIDI<span class="midi-status"> · nur in Chrome/Edge</span></span>`;
    return `<label class="schalter midi-schalter" title="MIDI-Keyboard (USB) zum Spielen benutzen">
      <input type="checkbox" role="switch" id="${id}" ${this.gewuenscht() ? 'checked' : ''}><span class="schalter-bahn"></span>MIDI<span class="midi-status"></span></label>`;
  },
  schalterBinden(wurzel, id = 'midi-schalter') {
    const box = wurzel.querySelector(`#${id}`);
    if (!box) return;
    const feld = box.closest('.midi-schalter');
    this.anzeigen.add(feld);
    App.beimAufraeumen(() => this.anzeigen.delete(feld));
    box.addEventListener('change', async () => {
      this.merken(box.checked);
      if (box.checked) { if (!(await this.starten())) { box.checked = false; return; } }  // Hinweis stehen lassen
      else this.stoppen();
      this.zeigen();
    });
    this.zeigen();
  },
  /* Status neben dem Schalter: Name des Keyboards oder ein Hinweis */
  zeigen(hinweis) {
    const an = this.gewuenscht() && !!this.zugang;
    const namen = this.geraete();
    const text = hinweis || (!an ? '' : namen.length ? namen[0].replace(/\s*(MIDI|Port|Anschluss)\s*\d*$/i, '') : 'kein Keyboard gefunden');
    this.anzeigen.forEach(f => {
      if (!f.isConnected) { this.anzeigen.delete(f); return; }
      const s = f.querySelector('.midi-status');
      s.textContent = text ? ` · ${text}` : '';
      f.classList.toggle('verbunden', an && namen.length > 0);
      f.querySelector('input').checked = this.gewuenscht();
    });
  },
};
