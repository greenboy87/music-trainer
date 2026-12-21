/* Anmeldung über den Cloudflare-Worker (cloudflare/worker.js).

   Ohne Anmeldung bleibt alles wie vorher: Der Fortschritt liegt nur in diesem
   Browser. Angemeldete Kinder speichern ihre Ergebnisse zusätzlich auf dem
   Server; was ohne Netz entsteht, wartet in einer Liste und geht beim
   nächsten Mal mit. Gesendet wird pro Runde ein kleines Ergebnis, gelesen nur
   bei der Anmeldung und beim Öffnen der Seite. */

/* Benutzername ist ein Pseudonym wie PandaGeige42, vergeben vom School-Tool.
   normal() ist die Vergleichsform (Groß/klein, Leerzeichen egal, ü = ue = u)
   und muss zu normName() im Worker passen. */
const Benutzername = {
  normal(s) {
    return String(s || '').toLowerCase()
      .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  },
};

const Konto = {
  /* Adresse des Workers, nach dem Einrichten eintragen (siehe ANLEITUNG.md),
     z. B. 'https://music-trainer.DEIN-NAME.workers.dev'.
     Leer = Anmeldung ausgeblendet, alle spielen als Gast. */
  API: 'https://music-trainer.tomgruenig87.workers.dev',
  KEY: 'musiktrainer-konto',
  OFFEN_KEY: 'musiktrainer-offen',
  daten: null,          // { token, id, name, klasse, benotung }

  verfuegbar() { return !!this.API; },

  laden() {
    try { this.daten = JSON.parse(localStorage.getItem(this.KEY)); } catch { this.daten = null; }
  },

  angemeldet() { return this.verfuegbar() && !!this.daten?.token; },

  /* Eigener Speicherplatz pro Kind – auf geteilten iPads sieht sonst das
     nächste Kind die Sterne des vorigen */
  // „6“ = Sterne 1–6 wie Schulnoten; ältere Stände mit 0–3 Sternen gelten nicht mehr
  speicherKey() { return this.angemeldet() ? `musiktrainer-fortschritt6-k${this.daten.id}` : 'musiktrainer-fortschritt6'; },

  async api(pfad, { methode = 'GET', body, token = this.daten?.token } = {}) {
    const r = await fetch(this.API + pfad, {
      method: methode,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const daten = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(daten.fehler || `Fehler ${r.status}`);
      e.status = r.status;
      throw e;
    }
    return daten;
  },

  merken() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.daten)); } catch { /* privates Fenster */ }
  },

  /* benotung: was die Lehrkraft für die Note ausgewählt hat ({ liste, fehltAls6 }),
     daraus zeigt die Startseite „Meine Note“. Ältere Worker schicken nichts mit. */
  async anmelden(benutzername, passwort) {
    const d = await this.api('/api/anmelden', { methode: 'POST', body: { benutzername, passwort }, token: null });
    this.parken();      // Wartendes des vorigen Kindes bleibt bei ihm, nicht beim neuen
    // zugang: für „Mein Anmelde-Code“ (QR zum Anmelden an einem anderen Gerät). Liegt nur auf diesem Gerät
    // und verschwindet beim Abmelden – wer hier angemeldet ist, kann ohnehin schon als dieses Kind spielen.
    this.daten = { token: d.token, id: d.id, name: d.name, klasse: d.klasse, benotung: d.benotung || null,
      zugang: { u: benutzername, p: passwort } };
    this.merken();
    this.nachsenden();
    return d;
  },

  /* verwerfen: der Server kennt die Anmeldung nicht mehr (401) – dann kann auch nichts mehr nachgeschickt werden */
  abmelden({ verwerfen = false } = {}) {
    if (verwerfen) this.offeneLeeren(); else this.parken();
    this.daten = null;
    try { localStorage.removeItem(this.KEY); } catch { /* egal */ }
  },

  /* ---------- Ergebnisse senden ----------
     Runden ohne Netz warten in OFFEN_KEY. Meldet sich das Kind ab (oder das nächste an), bevor sie
     gesendet sind, gehen sie nicht verloren: sie kommen mit der Anmeldung des Kindes (Marke, 180 Tage
     gültig) in GEPARKT_KEY und werden nachgeschickt, sobald wieder Netz da ist – egal, wer dann
     angemeldet ist. Der Server ordnet sie über die Marke dem richtigen Kind zu. */
  GEPARKT_KEY: 'musiktrainer-offen-geparkt',
  JE_SENDUNG: 50,       // so viele nimmt der Worker je Anfrage an
  MAX_OFFEN: 300,       // mehr Runden ohne Netz spielt niemand

  offene() {
    try { return JSON.parse(localStorage.getItem(this.OFFEN_KEY)) || []; } catch { return []; }
  },

  offeneLeeren() { try { localStorage.removeItem(this.OFFEN_KEY); } catch { /* egal */ } },

  geparkt() {
    try { return JSON.parse(localStorage.getItem(this.GEPARKT_KEY)) || []; } catch { return []; }
  },

  geparktMerken(liste) {
    try {
      if (liste.length) localStorage.setItem(this.GEPARKT_KEY, JSON.stringify(liste));
      else localStorage.removeItem(this.GEPARKT_KEY);
    } catch { /* egal */ }
  },

  parken() {
    const liste = this.offene();
    if (liste.length && this.daten?.token) this.geparktMerken(this.geparkt().concat({ token: this.daten.token, liste }));
    this.offeneLeeren();
  },

  melden(ergebnis) {
    if (!this.angemeldet()) return;
    this.aufgabeAbhaken(ergebnis);
    // Zeitpunkt mitschicken: Runden ohne Netz zählen dann am richtigen Tag
    const liste = this.offene().concat({ ...ergebnis, zeit: Math.floor(Date.now() / 1000) }).slice(-this.MAX_OFFEN);
    try { localStorage.setItem(this.OFFEN_KEY, JSON.stringify(liste)); } catch { /* egal */ }
    this.nachsenden();
  },

  /* Eine Runde erfüllt eine Aufgabe (gleiches Spiel, gleiche Stufe, genug Sterne, seit die Aufgabe gestellt
     wurde): gleich auf dem Gerät abhaken, auch ohne Netz. Der Server rechnet beim nächsten Abgleich genauso. */
  aufgabeAbhaken({ spiel, stufe, sterne }) {
    const jetzt = Math.floor(Date.now() / 1000);
    let neu = false;
    (this.daten.aufgaben || []).forEach(a => {
      if (a.erledigt || sterne < a.ziel || jetzt < a.seit) return;
      // Auswahl aus mehreren Stufen (seit v261): diese Stufe als geschafft merken, erledigt, wenn alle geschafft sind
      if (a.liste) {
        const teil = `${spiel}|${stufe}`;
        if (!a.liste.includes(teil) || (a.geschafft ||= []).includes(teil)) return;
        a.geschafft.push(teil);
        if (a.liste.every(t => a.geschafft.includes(t))) a.erledigt = jetzt;
        neu = true;
      } else if (a.spiel === spiel && a.stufe === stufe) { a.erledigt = jetzt; neu = true; }
    });
    if (neu) this.merken();
  },

  /* Alles Wartende schicken: die eigenen Runden und die geparkten anderer (abgemeldeter) Kinder */
  nachsenden() {
    this.senden();
    this.geparktSenden();
  },

  /* Beim Start, wenn das Netz zurückkommt und wenn die Seite wieder sichtbar wird */
  nachsendenBinden() {
    window.addEventListener('online', () => this.nachsenden());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.nachsenden(); });
    this.geparktSenden();
  },

  async senden() {
    if (!this.angemeldet() || this.sendet) return;
    this.sendet = true;
    const token = this.daten.token;
    try {
      // in Päckchen zu JE_SENDUNG, ältere zuerst
      for (let liste = this.offene(); liste.length && this.daten?.token === token; liste = this.offene()) {
        const teil = liste.slice(0, this.JE_SENDUNG);
        await this.api('/api/ergebnisse', { methode: 'POST', body: { ergebnisse: teil } });
        // Nur die gesendeten entfernen – während des Sendens kann eins dazugekommen sein
        if (this.daten?.token === token)
          try { localStorage.setItem(this.OFFEN_KEY, JSON.stringify(this.offene().slice(teil.length))); } catch { /* egal */ }
      }
    } catch (e) {
      if (e.status === 401 && this.daten?.token === token) { this.abmelden({ verwerfen: true }); App.abgemeldet(e.message); }
    } finally {
      this.sendet = false;
    }
  },

  async geparktSenden() {
    if (!this.verfuegbar() || this.parkSendet || !this.geparkt().length) return;
    this.parkSendet = true;
    try {
      for (const p of this.geparkt()) {
        let erledigt = true;
        for (let i = 0; i < p.liste.length; i += this.JE_SENDUNG) {
          try {
            await this.api('/api/ergebnisse', { methode: 'POST', body: { ergebnisse: p.liste.slice(i, i + this.JE_SENDUNG) }, token: p.token });
          } catch (e) {
            // 401: Konto gelöscht oder Marke abgelaufen – dann nimmt sie niemand mehr an. Sonst (kein Netz,
            // Serverfehler) später nochmal – nur das noch nicht Gesendete.
            if (e.status !== 401) { erledigt = false; p.liste = p.liste.slice(i); }
            break;
          }
        }
        const rest = this.geparkt().filter(q => q.token !== p.token);
        this.geparktMerken(erledigt ? rest : rest.concat(p));
        if (!erledigt) break;
      }
    } finally {
      this.parkSendet = false;
    }
  },

  /* Stand vom Server holen und mit dem Gerät zusammenführen (jeweils das Bessere) */
  async abgleichen() {
    if (!this.angemeldet()) return;
    try {
      // Erst Wartendes senden, damit die besten Runden vom Server vollständig sind
      await this.senden();
      const [{ fortschritt, benotung, beste3, aufgaben }] = await Promise.all([this.api('/api/fortschritt'), Pruefen.holen()]);
      Fortschritt.zusammenfuehren(fortschritt);
      Fortschritt.besteSetzen(beste3);
      if (benotung !== undefined && this.angemeldet()) {
        this.daten.benotung = benotung;
        this.merken();
      }
      // Aufgaben mit Frist (ältere Worker schicken keine): auf dem Gerät gemerkt, damit die Startseite sie gleich zeigt
      if (aufgaben !== undefined && this.angemeldet()) {
        const hier = Object.fromEntries((this.daten.aufgaben || []).filter(a => a.erledigt).map(a => [a.id, a.erledigt]));
        // Was auf dem Gerät schon erledigt ist, aber noch wartet (ohne Netz), bleibt erledigt
        const teileHier = Object.fromEntries((this.daten.aufgaben || []).filter(a => a.geschafft).map(a => [a.id, a.geschafft]));
        this.daten.aufgaben = aufgaben.map(a => ({ ...a, erledigt: a.erledigt ?? hier[a.id] ?? null,
          ...(a.liste ? { geschafft: [...new Set([...(a.geschafft || []), ...(teileHier[a.id] || [])])] } : {}) }));
        this.merken();
      }
    } catch (e) {
      if (e.status === 401) { this.abmelden({ verwerfen: true }); App.abgemeldet(e.message); }
    }
  },
};
