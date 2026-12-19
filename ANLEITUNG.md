# music-trainer einrichten

Die Spiele laufen auch ohne diese Schritte: Dann spielen alle als Gast und die
Sterne bleiben im jeweiligen Browser. Für Anmeldung und Auswertung braucht es
einmalig einen Cloudflare-Worker mit Datenbank. Alles bleibt im kostenlosen
Tarif. Klassen, QR-Codes und Auswertung laufen über das School-Tool
(Reiter Klassen → music-trainer).

## 1. Seite veröffentlichen (GitHub Pages)

Das Repository `music-trainer` auf GitHub anlegen und unter Settings → Pages
den Zweig `main` freigeben. Die Seite liegt dann unter
`https://greenboy87.github.io/music-trainer/`.

## 2. Datenbank anlegen (Cloudflare D1)

1. dash.cloudflare.com → **Storage & Databases → D1 → Create database**,
   Name `music-trainer`. **Speicherort/Jurisdiction: EU** wählen (falls nur
   ein Ort angeboten wird: „Western Europe“). Die Datenschutzhinweise sagen
   „Speicherort in der EU“ – das muss stimmen.
2. In der Datenbank **Console** öffnen. Das Eingabefeld ist einzeilig, und
   die Kommentare in `schema.sql` würden alles dahinter verschlucken. Deshalb
   ohne Kommentare als eine Zeile kopieren:

   ```bash
   sed 's/--.*$//' cloudflare/schema.sql | tr '\n' ' ' | tr -s ' ' | pbcopy
   ```

   Einfügen, **Execute**, dann zur Kontrolle `/tables` – es müssen `klassen`,
   `schueler`, `fortschritt`, `verlauf` und `sperren` erscheinen.

## 3. Worker anlegen

1. **Workers & Pages → Create → Create Worker**, Name `music-trainer`,
   **Deploy**.
2. **Edit code**: den Beispielcode löschen, den Inhalt von
   `cloudflare/worker.js` einfügen, **Deploy**.
3. **Settings → Bindings → Add → D1 database**: Variablenname `DB`,
   Datenbank `music-trainer`.
4. **Settings → Variables and Secrets → Add**, Typ **Secret**:
   - `LEHRER_PASSWORT` – dein Passwort für den Reiter im School-Tool
   - `TOKEN_SCHLUESSEL` – eine lange Zufallszeichenkette, mindestens 32
     Zeichen (z. B. aus einem Passwort-Generator). Nie weitergeben; wer sie
     ändert, meldet alle Kinder ab.
   - `STUECKE` – die Noten urheberrechtlich geschützter Stücke (Klavier-Prüfung
     Klasse 8). Den Inhalt von `cloudflare/stuecke.local.json` einfügen – die Datei
     liegt nur auf deinem Rechner, nicht auf GitHub. Fehlt der Eintrag, sehen die
     Kinder „Die Noten sind noch nicht eingerichtet“.
5. **Settings → Observability**: **Workers Logs ausschalten**. Sonst speichert
   Cloudflare zu jeder Anfrage Protokolle mit IP-Adresse, und die
   Datenschutzhinweise („Protokolle werden nicht aufgezeichnet“) stimmen nicht.
6. Die Adresse des Workers kopieren, z. B.
   `https://music-trainer.DEIN-NAME.workers.dev`.

## 4. Adresse an zwei Stellen eintragen

- `music-trainer/js/konto.js` → `API: ''`
- `school-tool/js/musiktrainer.js` → `API: ''`

Jeweils ohne `/` am Ende. Danach die Versionsnummern `?v=` hochzählen
(music-trainer: `index.html`, `datenschutz.html`; School-Tool: alle fünf
HTML-Dateien), committen und pushen.

## 5. Datenschutzhinweise ausfüllen

Erledigt (01.11.2026): Verantwortlich ist Thomas Grünig selbst
(tom.gruenig@rs-abensberg.de). Schule und Datenschutzbeauftragte/r stehen
bewusst nicht drin. Rechtsgrundlage Art. 85 BayEUG, Aufsichtsbehörde als
Beispiel der Bayerische Landesbeauftragte für den Datenschutz.

## 6. Erste Klasse

1. School-Tool → Klassen → Klasse wählen → Reiter **music-trainer**.
2. Klassenpasswort prüfen (Vorschlag nach dem Muster `RSA-Klasse5a!`) →
   **Kinder einrichten** → einmal mit `LEHRER_PASSWORT` anmelden (gilt
   12 Stunden).
3. Jedes Kind bekommt ein Pseudonym wie `PandaGeige42`. Nur das School-Tool
   weiß, wer wer ist (verschlüsselt im Sync).
4. **QR-Anmeldung am Beamer** (ein Code je Kind, am Beamer nur Vornamen) oder
   **Kärtchen drucken**.
5. Neue Kinder später: in der Klasse eintragen, dann im Reiter
   „neue Kinder einrichten“.
6. **Am Schuljahresende: „Vom Server löschen“.** Die Datenschutzhinweise
   versprechen das.

### Noten und „Meine Note“ (seit 01.11.2026)

- Reiter music-trainer: oben **Bereich, Spiel und Stufe** wählen, bei mehreren
  Bereichen die Stufen je Bereich. Die Tabelle zeigt je Kind die Note jeder
  Aufgabe (Ampelfarben, gestrichelt = noch offen), rechts die Gesamtnote, dazu
  Runden, Übungstage und Übungszeit.
- Stammtöne haben seit 02.11.2026 sechs Stufen: Junior 1 (c, d, e), Junior 2
  (c–g), Anfänger 1 (c'–c''), Anfänger 2 (c'–e''), Fortgeschritten, Profi.
  Junior 2 und Anfänger 2 sind gespeichert unter den Nummern 4 und 5, damit
  alte Ergebnisse gültig bleiben; angezeigt werden sie an ihrem Platz.
- **Je Aufgabe zählt der Schnitt der 3 besten Runden** (wer weniger gespielt
  hat: der gespielten) – im School-Tool und in „Meine Note“ gleich gerechnet.
- Regler **Noten ⟷ Score**: statt der Note die Sterne (5,3/6), Prozent richtig
  oder der Punkte-Rekord.
- **Scoreboard**: die Tabelle als Rangliste im Vollbild, mit Vornamen oder
  Benutzernamen. **Notenschlüssel am Beamer**: wie die Note entsteht und der
  Notenspiegel – ohne Namen.
- **Noten in Klassenliste übertragen**: die Gesamtnoten als Spalte unter
  „Projekte & Noten“. Beim nächsten Mal wird dieselbe Spalte aktualisiert,
  außer sie ist schon als „eingetragen“ abgehakt.
- **Meine Note**: Was die Kinder im music-trainer sehen, legt das Übertragen
  fest (oder der Knopf „Auswahl oben für ‚Meine Note‘ übernehmen“). Bloßes
  Umschalten der Kategorien, etwa fürs Scoreboard, ändert es nicht.
- **Aufgaben mit Frist** (seit 12.2026, braucht den Worker-Stand vom 19.12.2026):
  über der Tabelle „Aufgaben mit Frist“ aufklappen, Spiel, Stufe, Ziel (einmal
  spielen oder mindestens 3–6 Sterne) und Datum wählen, „Aufgabe stellen“. Die
  Kinder sehen sie im music-trainer auf der Startseite unter „Deine Aufgaben“
  und starten sie mit einem Tipp. Erledigt = eine Runde dieser Stufe mit genug
  Sternen, gespielt nachdem die Aufgabe gestellt wurde (Verspätetes zählt auch,
  ist im School-Tool aber als „verspätet“ markiert). Höchstens 12 je Klasse;
  Prüfungen, Piano und Drums gehen nicht. Die neue Spalte `klassen.aufgaben`
  legt der Worker selbst an.
- Tage = an wie vielen Tagen ein Kind angemeldet im music-trainer war (auch
  ohne zu spielen). Logins selbst zu zählen bringt wenig: Die Kinder bleiben
  bis zu 180 Tage angemeldet.
- Prozent richtig und Übungszeit gibt es nur für Runden ab den Worker-Updates
  vom 01.11.2026. Neue Spalten und die Tabelle `besuche` legt der Worker
  selbst an; in der D1-Konsole ist nichts zu tun.

Eigene Zugänge (z. B. für die eigenen Kinder): School-Tool → Extras →
„music-trainer: eigene Zugänge“. Gruppe mit Passwort anlegen, Benutzernamen
frei wählen.

### Klavier zum freien Spielen (seit 02.11.2026)

Knopf **Klavier** oben rechts (oder `…/music-trainer/#/klavier`).
**Tasten klein** zeigt zwei Oktaven von c bis c'', **mittel** (Standard) und
**groß** breitere Tasten wie in Musik-Apps auf dem Tablet (iPad quer: c'–f''
bzw. c'–c''). Die Pfeile (am Rechner auch ← und →) verschieben die Lage
oktavweise über die 88 Tasten von A₂ bis c'''''; die Leiste daneben zeigt die
Lage und lässt sich antippen. Mehrere Finger gleichzeitig und Gleiten über die
Tasten gehen. **Klang**: Klavier, E-Piano, Orgel, Cembalo, Streicher,
Glockenspiel – alle im Browser erzeugt, ohne Aufnahmen. Der Schalter blendet
die Notennamen ein und aus (schwarze Tasten mit beiden Namen, z. B. cis/des).
Nichts davon geht an den Server; Lage, Tastengröße, Klang und Schalter merkt
sich der Browser.

## Wie sich die Kinder anmelden

- **Am schnellsten:** den eigenen QR-Code am Beamer scannen. Der Link meldet
  ein anderes Kind auf dem iPad ab und das neue an; Name und Passwort
  verschwinden danach sofort aus der Adresszeile.
- **Von Hand:** Pseudonym und Klassenpasswort vom Kärtchen. Groß/klein ist
  egal.
- Nach 10 falschen Passwörtern ist ein Pseudonym 10 Minuten gesperrt (je
  Kind, nicht je Schule, weil alle iPads nach außen dieselbe Adresse haben).
- Auf geteilten iPads am Ende **Abmelden** tippen.

## Datenschutz: Checkliste

Technisch umgesetzt:

- Auf dem Server keine Namen, nur Pseudonyme; Zuordnung nur verschlüsselt im
  School-Tool.
- Keine Cookies, kein Tracking, keine Inhalte von Google oder anderen
  Fremdanbietern (Notenschrift liegt in `fonts/`).
- IP-Adressen nur als gekürzter Prüfwert bei Fehlversuchen, nach Ablauf der
  Sperre gelöscht.
- Verlauf der Runden nach 365 Tagen automatisch gelöscht.
- Zu Hause alle Spiele auch ohne Anmeldung.
- Löschen einzelner Kinder und ganzer Klassen jederzeit im School-Tool.

Offen – das kann die Technik nicht lösen:

1. **Eltern informieren**, z. B. mit einem kurzen Elternbrief.
2. **Auftragsverarbeitung:** Cloudflare und GitHub laufen über dein privates
   Konto; der Vertrag zur Auftragsverarbeitung von Cloudflare gilt für dich als
   Verantwortlichen. Schule und DSB sind nach deiner Entscheidung nicht
   beteiligt.
3. **Mitarbeitsnote:** Die Ergebnisse fließen in die Mitarbeitsnote ein (School-Tool →
   music-trainer → Benotung). Weil sich die Kinder mit Klassenpasswort und
   Pseudonym anmelden, könnte ein Kind theoretisch für ein anderes spielen –
   für die Note am besten nur Runden werten, die im Unterricht gespielt wurden
   (Zeitraum entsprechend wählen).

## Kosten

Kostenloser Tarif von Cloudflare: 100 000 Worker-Aufrufe und 5 Mio.
Datenbank-Lesezugriffe pro Tag. Pro gespielter Runde geht ein kleines
Ergebnis an den Server, gelesen wird nur beim Anmelden, beim Öffnen der Seite
und im School-Tool beim Öffnen des Reiters. Eine Klasse mit 30 Kindern und je
20 Runden braucht rund 1 000 Aufrufe am Tag. Firebase wird nicht benutzt.

## Ohne Cloudflare ausprobieren

`test/attrappe.js` führt den echten Worker im Browser mit einer nachgebauten
Datenbank aus. Seite lokal öffnen (Port 8778), dann in der Browser-Konsole:

```js
await (await import('./test/attrappe.js')).starten()
```

Lehrer-Passwort in der Attrappe: `test-passwort`. Fürs School-Tool die Datei
über den Server `music-trainer-cors` (Port 8779) laden.
