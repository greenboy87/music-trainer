# Hinweise für Claude Code

music-trainer by greenboy: Musik-Lernspiele für Klasse 5 (Stammtöne,
Vorzeichen, Hören, Rhythmus), Design wie das School-Tool. Dazu ein Klavier zum
freien Spielen (`js/klavierseite.js`, `#/klavier`) und ein Schlagzeug
(`js/schlagzeug.js`, `#/schlagzeug` mit den Reitern Pads, Drumset und
Drumcomputer; Klänge im Browser erzeugt wie in der Rhythmus-Werkstatt, nur das Ride als
Aufnahme aus `klaenge/drums/`; das Drumset ist von oben gezeichnet wie in GarageBand, die
Klemme der Hi-Hat tritt sie).
Dazu der Songbaukasten (`js/songbaukasten.js`, `#/songbaukasten`, Knopf „Songs“
oben), aufgebaut wie ein Song-Maker: füllt das ganze Fenster (Leiste oben und Fußzeile
ausgeblendet, nichts scrollt, kein Zoom), Raster auf einem Canvas (jeder Ton in seiner
Farbe), darunter drei Schlagzeug-Zeilen (Klänge je nach `KITS`), Schieber zum Blättern
durch die Takte, unten Play, Klang und Schlagzeug (Antippen schaltet weiter), Tempo,
Einstellungen und Speichern als Blatt darüber, Rückgängig, Foto (`foto()`: nur das Tonraster aller Takte als PNG, iPad über das Teilen-Menü → „Bild sichern“, sonst Download; eigenes Icon `kamera`); angemeldete
Kinder speichern Songs im Worker (`/api/songs`, Tabelle `songs`) unter einer fünfstelligen
Nummer und öffnen sie damit wieder (`#/songbaukasten/48213`). Format `v: 1` siehe Dateikopf; Tonleitern in `TONLEITERN` (u. a. HM5); Klänge für Klavier und Songbaukasten in `Ton.KLAENGE`/`Ton.stimmen`, alle etwa gleich laut;
ändert es sich, `pruefeSong()` im Worker anpassen.
Klavier und Schlagzeug haben ein Metronom mit Tempo-Leiste (`js/metronom.js`); auf der
Schlagzeugseite teilen sich Metronom und Drumcomputer eine Taktuhr. Beide Seiten sind ein
festes Bild über dem ganzen Fenster (`Vollbild.binden` in `js/vollbild.js`, Zurück-Pfeil im
Kopf, nichts scrollt – Inhalte müssen auf iPad quer und hochkant ganz passen); ihr Knopf
„Vollbild“ schaltet nur das echte Browser-Vollbild. Im Drumcomputer gibt es keine Metronom-Zeile: der
Tempo-Teil der Leiste wird in dessen Steuerzeile umgehängt (`tempoHeim()`), das Raster beginnt oben. Jedes Kästchen hat eine Lautstärke
(`beat[k][i]` 0–1, gespeichert als `x` = voll, `1`–`9` = Zehntel, `.` = aus; nach oben/unten ziehen
regelt sie), Instrument links antippen schaltet die Spur stumm (`stumm`). Knopf „Metronom“ läuft im Drumcomputer mit;
Zeilenhöhe rechnet `zeilenAnpassen()` aus dem freien Platz. Pads: „Klänge wählen“ blendet die
Auswahl unter den Pads ein (`padWahl`, sonst versteckt). Knopf „Ternär“
(`ternaer`): jede zweite Sechzehntel 1/12 Schlag später (Shuffle 2:1). Dazu oben in der Leiste ein Vollbild-Knopf für den
ganzen music-trainer. Doppeltipp-Zoom ist per `touch-action: manipulation` aus.
Zum Dazuspielen: Ein laufender Beat (Drumcomputer) spielt beim Wechsel zwischen Schlagzeug und
Klavier weiter, ein laufender Song (Songbaukasten) zwischen Songbaukasten und Klavier
(`App.aufraeumen(ziel)` entscheidet; die Seiten behalten dann ihre Taktuhr). Am Klavier
startet und stoppt ein Knopf den Beat (auch den gespeicherten, ohne das Schlagzeug zu öffnen:
`Schlagzeugseite.vonAussenStarten()`) oder – kam man vom Songbaukasten (`App.vorherigeArt`) – den Song. Die drei Seiten haben oben Knöpfe zum direkten Wechseln
(`Vollbild.wechsel()`, immer Klavier, Schlagzeug, Songbaukasten; das aktuelle markiert),
weil sie die obere Leiste verdecken. Seit 3.12.2026 gibt es dafür EINE feste Leiste (`#instrumente`, `position: fixed`,
gefüllt von `App.werkzeugKnoepfe`), auf allen Seiten pixelgenau am selben Punkt (`--instr-oben`, `--instr-links`):
vorn ein runder Knopf (auf den drei Seiten Zurück dorthin, wo man vor dem ersten Instrument war = `App.vorWerkzeug`,
sonst das Logo zur Startseite), dann die drei Instrumente. Die obere Leiste und die Köpfe von Klavier, Schlagzeug und
Songbaukasten lassen dort nur Platz frei (`.instrumente-platz`, Breite `--instrumente-breite` per ResizeObserver) und
setzen ihre erste Zeile auf dieselbe Höhe. Überall nur Symbole, keine Beschriftung (Tom, v198: „nur Buttons,
kein Schriftzug“ – dafür steht oben „music-trainer by greenboy“); markiert ohne fettere Schrift aus demselben Grund. Auf anderen Seiten mit festem Bild
(`body.hat-vollbild` ohne `.instrument-seite`: Klavier-Lieder, Drumgrooves, QR am Beamer) ist die Leiste aus.
Auf den drei Instrument-Seiten stehen Vollbild und Hell/Dunkel als runde Knöpfe in derselben festen Leiste gleich rechts
neben den Wechselknöpfen (`Vollbild.instrumentKnoepfe/instrumentBinden`, v199), nicht mehr in den Seitenköpfen. Das
Vollbild bleibt beim Wechsel zwischen den Instrumenten an; wer es dort eingeschaltet hat, kommt beim Verlassen wieder raus.
Schriftzug „music-trainer by greenboy“ (`h1.schriftzug`, seit v196 wieder da) steht direkt rechts neben den
Instrument-Knöpfen (flex 1, linksbündig, Tom v198). Wird es zu eng, lässt `App.init` erst „by greenboy“ weg
(Handy), dann den ganzen Schriftzug (`visibility: hidden`, damit sich nichts verschiebt). Das Notensymbol vorn in der
festen Leiste führt zur Startseite.

Startseite: Gleich unter dem Lernpfad-Schalter (in beiden Ansichten an derselben Stelle) eine Leiste mit allen
Kategorien (`App.kategorienLeiste`, `.kat-leiste`, klebt unter der oberen Leiste, Höhe `--topbar-hoehe`; immer EINE
Zeile, schmaler seitlich wischen). Jede Kategorie hat ihr eigenes Symbol (`App.KATEGORIEN`/`App.katSymbol`:
Violinschlüssel, ♯, Bassschlüssel, Bassschlüssel + ♯ aus der Notenschrift, sonst icons.js), auch auf den
Lernpfad-Kacheln. Die Leiste ist ein **Filter** (Test seit v195, `App.kategorienBinden`): vorne „Alle“ (Listen-Symbol `liste`, nicht das Raster vom Songbaukasten), Antippen einer
Kategorie blendet alle anderen aus (`hidden` auf `section.bereich-block` bzw. `.pfad-kachel`, `id` = `App.katId(b)`),
nochmal antippen oder „Alle“ zeigt wieder alles. Gewählt = farbig hinterlegt (`aria-pressed`), gleiche Schrift. Die Leiste gibt es
nur im Katalog (im Lernpfad sind die Kacheln selbst die Kategorien, v202); die Wahl bleibt gespeichert (localStorage `musiktrainer-kat-filter`). Ist man weiter unten,
scrollt die Seite nur so weit hoch, dass der Inhalt direkt unter der Leiste beginnt.

**Tom will: Beim Drücken darf sich nichts verschieben.** Keine `transform` bei `:hover`/`:active` (auf dem iPad bleibt
`:hover` nach dem Tippen hängen, Karten sprangen), keine fettere Schrift beim Markieren, keine Knöpfe, die je nach Zustand
erscheinen und andere wegschieben (das i auf der Startseite steht deshalb LINKS vom Lernpfad-Schalter).
Prüfungszeilen Klasse 5 und 6 (`js/pruefung.js`): `#/pruefung` Klasse wählen →
`#/pruefung/k5` Modus wählen (Üben mit Cursor, Sterne sammeln, Prüfung – Üben/Sterne
auch in Liste und Zeile umschaltbar) → `#/pruefung/k5-liste`:
Toms fünf Zeilen je Klasse (Note 5 bis 1) zum Mitspielen auf den Pads – Klasse 5
Snare und Bassdrum, Klasse 6 nur Snare mit R/L und Handsatz (optional mitbewertet).
Kein Spiel in `SPIELE` (eigene Seiten), aber „Sterne sammeln“ meldet wie ein Spiel:
`Fortschritt.eintragen('rhythmus-pruefung', stufe …)`, Stufe 0–4 = Klasse 5 Note 5–1,
5–9 = Klasse 6; Sterne über `STERNE_AB`. Der beste Versuch je Zeile kommt aus diesem
Fortschritt (punkte = Prozent), also je Kind und vom Server – nicht je Gerät (früher
`musiktrainer-pruefung-best-*`, auf geteilten iPads gemischt). Die Sterne zählen in die
Gesamtzahl auf der Startseite mit (+60 möglich). In `MT_SPIELE` im School-Tool eingetragen.
Die Prüfung meldet am Ende die Endnote als eigenes Spiel `rhythmus-pruefung-note`
(Stufe 0 = Klasse 5, 1 = Klasse 6, Sterne = 7 − Note). Üben (Cursor) meldet nichts.
„Prüfung starten“: Leiter ab Note 5, je Zeile 3 Versuche, bestanden ab 80 %,
Klasse 5 fest 80 BPM (`PRUEF_BPM`), Klasse 6 ab 72 BPM und schneller (`PRUEF_BPM6`),
`BESTANDEN`, `VERSUCHE`, Endnote am Ende (gespeichert, s. o.). Einrichtung des
Cloudflare-Workers: ANLEITUNG.md.

Drums (`js/drumgrooves.js`, Kategorie „Drums“ mit der Unterkategorie Drumgrooves (Groove-Trainer, Part II, Groove + Fill und die Hör-Quiz), nach Toms Stunde „Der Drumgroove“, Klasse 7):
Groove-Trainer `#/drumgrooves` mit den fünf Grooves der Stunde (Groove 1 = Note 5 … Groove 5 = Note 1;
Hi-Hat Achtel, Snare 2 und 4, Bassdrum je Groove). Aufbau je Groove: Hi-Hat + Snare → Bassdrum + Snare → alles.
Drei Pads (Reihenfolge umdrehbar: Hi-Hat · Bassdrum · Snare oder Snare · Bassdrum · Hi-Hat, Tasten A S D) oder das
Drumset des Schlagzeugs (nur Hi-Hat, Snare, Bassdrum). „Mitspielen“ ohne Sterne, „Sterne sammeln“ = ganzer Groove,
Spiel `drumgrooves`, Stufe 0–4. Dazu das Spiel `groove-hoeren` (Bereich „Drums“, `unter: 'Drumgrooves'`; Startseite: `App.drumsKarten`). Alle drei
stehen im School-Tool in `MT_SPIELE`.
Drumgrooves Part II (`#/drumgrooves2`, `modus: 'part2'`, Klasse 9): fünf Level aus Toms Folie (`DG.GROOVES2`, Level 5 mit zwei Takten und eigener Snare), Spiel `drumgrooves-2` (Stufe 0–4), Karte in der Unterkategorie Drumgrooves.
Groove + Fill (`#/groovefill`, derselbe Trainer mit `modus: 'fill'`): 1 Takt Groove 2 + 1 Takt Fill (Snare, Toms).
Groove und Part II: statt Aufbau-Stufen drei Schalter Hi-Hat/Snare/Bassdrum (`stimmen`, `stimmenJetzt()`, live umschaltbar per `stimmenLive()`, auch alle aus; Sterne sammeln immer alles); Groove + Fill behält die Stufen „Nur der Fill“/„Groove + Fill“.
Durchgänge im ganzen Drumgrooves-Trainer: Anhören und Üben laufen endlos bis Stopp (Schläge werden per `anhaengen()` zwei Durchgänge voraus erzeugt, alte per `aufraeumen()` entfernt; Stopp bei Üben zeigt das Ergebnis), Sterne sammeln läuft `DURCHGAENGE` = 4×. Acht Fills (`DG.FILLS` aus `DG.FILL_RHYTHMEN`: 1 2+ 3 4+, 1+ 2 3+ 4+, 1 2+ 3+ 4+, 1+ 2+ 3 4, je nur Snare und Snare → Toms abwärts; Stufe = Rhythmus × 2 + Toms). Aufbau: nur Fill (Computer spielt den Groove) → Groove + Fill.
Sechs Pads (oben Toms Q W E, unten Hi-Hat · Snare · Bassdrum A S D – Snare immer in der Mitte). Spiel `groove-fill`
(Stufe 0–7) und das Hör-Quiz `fill-hoeren` (Bereich „Drums“, `unter: 'Drumgrooves'` – seit 25.11.2026 steht alles in der einen Unterkategorie Drumgrooves). Drumset-Ansicht: beim Vorspielen (Anhören, Computer-Groove unter dem Fill) schlagen Sticks R (orange) und L (türkis, Farben wie der Handsatz der Rhythmus-Prüfung) und das Bassdrum-Pedal F (lila). Neben Start (Tom, v238): Lautsprecher = Anhören, Auge = Mitzeigen (`mitzeigen`, localStorage weiter `…-zeigen`; hieß bis v241 `zeigen` und überschrieb damit die Methode `Drumgrooves.zeigen` – Einstellungen nie wie Methoden nennen; beim Anhören Pads blitzen/Sticks schlagen, beim Üben Pads leuchten; ersetzt die Schalter „Sticks“ und „Leuchten“), Schnecke = Anhören mit halbem Tempo (`langsam`, `spb()`). Tempo bei Drumgrooves und Piano-Liedern: `TempoRegler` (`js/temporegler.js`) – −/+ gedrückt halten zählt beschleunigt weiter, die Zahl lässt sich nach oben/unten ziehen. Handsatz: im Groove Hi-Hat R, Snare L; im Fill wie die Rhythmus-Werkstatt (`DG.handsatz`, nach `handsatzBerechnen` in rhythmus-werkstatt/js/noten.js: Zählzeit R, zwei Achtel R L, Viertel hintereinander R L). Gleiche Trommel: Sticks nebeneinander. Notenhälse: nur Becken = Hals ab der oberen Kreuzspitze, mit Snare/Bassdrum darunter durchgehend.

Klavier-Prüfung „In the End“ (`js/klavierpruefung.js`, `#/klavierpruefung`; seit 25.11.2026 eigene Kategorie „Piano“ auf der Startseite, nicht mehr unter Prüfungen; Übeart „Mitspielen“ heißt in der Oberfläche „Üben“):
Intro von „In the End“ (Linkin Park) auf einer eigenen Klaviatur (G bis h¹, Knopf „Größer“: A bis a¹), festes Bild wie das Klavier (`Vollbild.binden`, Tasten von Rand zu Rand, füllen die Höhe unter den Noten), Zeile einmal
gezeichnet mit Wiederholung, gespielt 2×, beim 2. Mal Ende auf Takt 4, Schlag 1 (liegen
lassen). Tastennummern wie Toms Aufkleber am Keyboard (`NUMMER`, keine Fingersätze) unter den Noten und auf den Tasten. Rechte/linke Hand/beide; „Schritt für Schritt“ (Cursor wartet auf die richtigen
Tasten, Akkorde zusammen) „Mitspielen“ (Einzähltakt, Treffer ±0,18 s, keine Sterne) und „Sterne sammeln“
(wie Mitspielen, gewertet; Tasten leuchten bei Schritt für Schritt immer, bei Mitspielen per Schalter (anfangs aus), bei Sterne sammeln nie; Sterne wie die Rhythmus-Prüfung, Spiel `klavier-pruefung`,
Stufe 0/1/2 = rechts/links/beide, im School-Tool eingetragen). Andere Hand spielt wahlweise mit. Kein Zoom, kein Markieren. **Urheberrecht:** Die Noten stehen nie
im Repository (öffentlich), sondern in der Cloudflare-Variable `STUECKE`; der Worker gibt
sie nur angemeldeten Kindern (`GET /api/stueck/<id>`, § 60a UrhG). Lokal liegen sie in
`cloudflare/stuecke.local.json` (gitignored, die Attrappe liest sie). Format im Dateikopf
von `js/klavierpruefung.js`.

## Notenspiele (`js/notenspiele.js`)

Klaviatur der Spiele „Note → Taste“ (`Klavier.erzeuge` in `js/app.js`): Sind die weißen Tasten schmal (unter 30 px bei Finger, 18 px mit Maus – z. B. 4 Oktaven am iPad), wählt Antippen nur aus (Taste klingt und leuchtet), gewertet wird erst mit „Bestätigen“ oder Enter (Tom, 14.12.2026). MIDI wertet direkt.

Bereiche Stammtöne, Vorzeichen, Bassschlüssel, Bassschlüssel Vorzeichen, Klaviersystem (je fünf Spiele,
`notenSpiele(art)` mit Schlüssel aus `NOTEN_ARTEN`) und Oktavlagen (Klasse 6, `oktavSpiele()`:
Welche Etage?, Name mit Oktave, Note → Taste, Noten schreiben, Oktav-Detektiv, Gleicher Platz).
Namen mit Oktave wie im Unterricht: C … H, c … h, c¹, c², c³ (`Stufe.vollerName`, hochgestellt,
nicht c'). Oktav-Farben in `Oktavlage.ETAGEN`. Profi der Oktavlagen im Klaviersystem
(`Notenbild.klaviersystem`, `Notensetzer` mit `schluessel: 'klavier'`).
Notenkette: die Kästchen stehen genau unter ihren Noten (`ausrichten()`, Notenköpfe bei x = 80 + i·40 bzw. 90 + i·40 im
viewBox von `Notenbild.noten`/`klaviersystem` – ändert sich das, dort mitziehen); zu eng (Handy, 6 Noten) wie früher mittig (Tom, v243).

## Versionsnummer nach jeder CSS/JS-Änderung hochzählen

Alle eingebundenen Dateien tragen `?v=N`. Nach einer Änderung die Zahl in
`index.html` **und** `datenschutz.html` auf denselben Wert hochzählen.

## Klassen und Auswertung laufen über das School-Tool

Es gibt keine eigene Lehrerseite. Pseudonyme, QR-Codes und Auswertung stehen
in `school-tool/js/musiktrainer.js`. Dessen Spielliste `MT_SPIELE` muss zu
`js/spiele.js`, `js/notenspiele.js`, `js/instrumente.js` und
`js/hoerbeispiele.js` passen – neue Spiele und Stufen dort nachtragen. Neue
Stufen nur hinten anhängen: gespeicherte Ergebnisse hängen an der Stufennummer
– auch die Auswahl für die Note (`klassen.benotung` im Worker, „Meine Note“ auf
der Startseite) besteht aus `spiel|stufe`. Soll eine neue Stufe weiter vorne
erscheinen, legt `reihe` im Spiel die Reihenfolge fest (Stammtöne:
`NOTEN_REIHE`, Junior 2 und Anfänger 2 sind Nummer 4 und 5); `MT_SPIELE` im
School-Tool braucht dieselbe `reihe`.

Der Worker nimmt Stufennummern 0–29 an (`stufe > 29` und `\d{1,2}` in
`cloudflare/worker.js`); ein Spiel mit mehr Stufen braucht dort eine höhere Grenze.

## Noten: Schnitt der 3 besten Runden

Je Spiel und Stufe zählt der Schnitt der drei besten Runden (Note = 7 − Sterne).
Ausnahme: bei `rhythmus-pruefung-note` (Endnote der Prüfung) zählt nur die beste
Prüfung (`wievieleZaehlen()` hier in `Fortschritt` und im School-Tool).
Gerechnet wird das zweimal und muss gleich bleiben: `meineNote()` in
`js/app.js` (die Kinder, mit `beste3` vom Worker) und `werte()` in
`school-tool/js/musiktrainer.js` (die Lehrkraft, aus dem Verlauf).

## Aufnahmen

Instrumente, Stilrichtungen und Spielweisen nutzen echte Aufnahmen
(Wikimedia Commons, Freesound): nur gemeinfrei, CC0, CC BY oder CC BY-SA,
nichts aus Schulbüchern (MusiX, Helbling). Jede Aufnahme mit Urheber und
Lizenz auf `quellen.html` nachweisen.

## Datenschutz

Auf dem Server liegen keine Namen, nur Pseudonyme. Keine Inhalte von
Fremdanbietern einbinden (Schriften, CDNs, Analyse): `datenschutz.html` sagt
das zu. Änderungen an gespeicherten Daten auch dort nachtragen. Alle Seiten tragen
`<meta name="robots" content="noindex, nofollow">`, damit Suchmaschinen den
music-trainer nicht aufnehmen – neue HTML-Seiten auch.

## Worker und Seite gehören zusammen

`cloudflare/worker.js` fügt Tom von Hand im Cloudflare-Dashboard ein (kein
Wrangler). Nach Änderungen am Worker daran erinnern, ihn neu einzufügen.
`normName()` im Worker und `Benutzername.normal()` in `js/konto.js` müssen
gleich bleiben.

## Minispiele nutzen dieselben Konten

Die Minispiele (`~/github-projekte/Minispiele`, greenboy87.github.io/minispiele) melden
sich mit denselben Pseudonymen über diesen Worker an (`Minispiele/shared/konto.js`,
gleicher localStorage-Schlüssel `musiktrainer-konto`). Ihre Runden landen in `verlauf`
und `fortschritt` mit Spielnamen `mini-…` (stehen nicht in `MT_SPIELE`). Für ihre Seite
„Mein Stand“ gibt es `GET /api/meinverlauf?praefix=mini-` (nur eigene Runden).

## Testen ohne Cloudflare

`test/attrappe.js` (siehe ANLEITUNG.md) – führt den echten Worker mit sql.js
als D1-Ersatz aus.

## Klasse 5

Keine punktierten Noten, höchstens zwei Hilfslinien, Notennamen klein (c, cis,
es, b) wie im Unterricht.

Startseite: Die Beschreibungen der Spielkarten sind versteckt; ein einziges i über allen Spielen (`#btn-beschreibungen`, `App.beschreibungenBinden`, `localStorage` `musiktrainer-beschreibungen`) blendet alle ein – auch die Kategorie-Texte (`.bereich-info`, seit v206 standardmäßig aus). Kein i je Karte (Toms Wunsch). Links vom i ein Stern-Knopf (`#btn-sterne`, `App.sterneBinden`, `localStorage`
`musiktrainer-sterne`, Standard AUS seit v198): blendet im Katalog die Sterne auf Karten und Kategorien aus (`.ohne-sterne`, nur `visibility: hidden` – die Karten behalten ihre Größe).
Im Lernpfad gibt es beide Knöpfe nicht, die Sterne bleiben dort immer (4 Sterne = nächstes Level).

iPad-Spielflächen (Klaviatur In the End, freies Klavier, Drum-Pads/Drumset): `Vollbild.beruehrung(el, alleLos)` fängt `touchstart` ab (keine Textauswahl, kein „Kopieren“-Menü), hebt Auswahlen auf und lässt alle Tasten los, sobald kein Finger mehr aufliegt bzw. bei blur/Hintergrund – vorher blieben Tasten auf dem iPad manchmal gedrückt (25.11.2026). Auf `.card.vollbild` gilt überall `user-select: none`.

## Saison: Weihnachten nur November bis Januar
Weihnachtsspiele und -songs bekommen `saison: 'weihnachten'` (SPIELE-Eintrag oder Lied in `App.klavierLieder`).
`App.saisonAktiv` (`SAISON_MONATE`: Nov, Dez, Jan) blendet sie sonst auf der Startseite aus, auch bei den Sternen
(`App.spiele()` statt `SPIELE` auf der Startseite). Direkte Links funktionieren weiter. Tom will das für ALLE
künftigen Weihnachtssachen.

## Weihnachtsspiele (seit v266, `js/weihnachten.js`, `js/weihnachtslieder.js`)
Fünf Spiele unter `#/weihnachten/<id>`: `glocken` (Echo mit 5–7 Glocken), `schlitten` (Sprung auf den Schlag zu Jingle Bells,
Uhr = AudioContext minus `Ton.verzoegerung()`), `schneeball` (`js/schneeball.js`: höher/gleich/tiefer zu zweit oder gegen den Wichtel, 5 Treffer = Schneemann; ersetzt seit v269 das
„Verrückte Weihnachtslied“, das Tom nicht mochte), `baum` (Noten lesen,
15 Kugeln, Bild speichern), `detektiv` (Lied an den Noten erkennen). Banner `Weihnachten.startKarten()` ganz oben in der
Freien Wahl, über der Kategorie-Leiste, nur in der Saison, in den Seitenfarben (kein Rot, Tom) mit Schnee, der liegen bleibt (`schnee()`). Bildchen verspielt, aber nur in Lilatönen; die übrigen Spiele behalten ihre Strichsymbole (Tom). Zählen bewusst nicht: nicht in `SPIELE`, keine Sterne, nichts an
den Server, nicht im School-Tool. Bestleistungen nur auf dem Gerät (`musiktrainer-weihnachten`). Neue Lieder in
`Weihnachtslieder.LISTE` (nur gemeinfreie, Takte müssen aufgehen, ohne Vorzeichen).

## Extras, früher „Zu zweit“ (seit v273, `js/zuzweit.js`)
Kategorie „Extras“ am Ende der Freien Wahl (`ZuZweit.abschnitt()`, eigener Chip, nicht im Lernpfad), Seiten `#/zuzweit/<id>`.
`notenschach` (`js/notenschach.js`, v280, ein Spieler, `allein: true`): Brettlinien a–h = Notennamen; genau ein Bauer steht auf der Linie der
Note UND ist mit erlaubtem Zug schlagbar; Linie b (♭) nur in „Legende“. Bestzeiten `musiktrainer-notenschach` nur auf dem Gerät.
Texte in allen Extra- und Weihnachtsspielen kurz und spielerisch halten, möglichst ein Satz (Tom: „man soll gar nicht viel lesen müssen“).
Startfenster aller Spaßspiele über `Spielmenue` (weihnachten.js, v283): Bild, Titel, ein Spruch, Stufen mit Pegelbalken (Rookie, Profi, Legende), Start.
Die Kategorie heißt seit v280 „Extras“ (vorher „Zu zweit“), jede Karte zeigt ein oder zwei Personen.
`notenduell`: Note benennen, erster Tipp zählt, Seilziehen bis 4 Schritte Vorsprung (`Notenduell`). Alle Zu-zweit-Spiele stehen in der Saison auch im Weihnachtsbanner (Tom), dort obere Zeile ein Spieler, untere zwei, nur mit Symbol. Keine Sterne, nichts
gespeichert, nicht im School-Tool. `rhythmusduell` (`js/rhythmusduell.js`, v275): Einzähler, vorspielen, dann klopfen BEIDE
gleichzeitig stumm nach (Tom), weniger Fehler bzw. kleinerer Abstand = Punkt, bis 5. `tonmemory` (`js/tonmemory.js`, v276): Paare, die gleich
klingen; Noten erst beim gefundenen Paar, jede Karte behält ihr Instrument die ganze Partie, je zwei Paare teilen sich eins (Tom).
`blindtippen` (`js/blindtippen.js`, v277, Toms Idee): zwei Takte Einzähler in zufälligem Tempo, 1/2/4 Takte Stille, auf die 1 tippen,
nacheinander; Ergebnis erst nach beiden, fester Maßstab (Rand = ein Schlag), weiter per Knopf (Tom), in der Stille darf nichts den Takt verraten. Gemeinsames in `ZuZweit.leinwand/landschaft/kopf`. Die Schneeballschlacht erscheint dort in der Saison mit. Tom kennt weitere Ideen:
Tasten-Rennen, Vier gewinnt mit Noten, Echo-Kette, Frage und Antwort.

## Piano: Lieder
`js/klavierpruefung.js` kann mehrere Lieder (`Klavierpruefung.LIEDER`, Route `#/klavierpruefung/<id>`):
`in-the-end` (geschützt vom Worker, mit Wiederholung) und `jingle-bells` (gemeinfrei, Noten offen im Code; Toms
Fassung aus „Mein erster Song“, Klasse 6: Melodie rechts mit Tasten 1–5 = c¹–g¹, Begleitakkorde links, die der
Computer spielt; 16 Takte; Pausen werden aus Lücken gezeichnet, `#` an der Stufe
= Kreuz). Nur rechte Hand (Profi mit 2 Händen hat Tom wieder verworfen). Begleitakkorde links mit Namen (`Stufe…=Akkord`), spielt der Computer. Laufende Notenzeile (`laufend: true`, `svgLaufend`/`laufen`): ganzes Lied als Streifen, der Cursor bleibt im ersten Takt des Fensters, rechts drei Takte Vorschau. Spiel `klavier-jingle-bells`, Stufe 0. Saison Weihnachten.
`yellow-submarine` (geschützt wie In the End: Noten nur vom Worker, Schlüssel `yellow-submarine` in `STUECKE`;
Toms Fassung aus der Stunde Klasse 5: Auftakt, Strophe 1×, Refrain 2×, 17 Takte, Spiel `klavier-yellow-submarine`) und
`leise-rieselt` (gemeinfrei, offen im Code; F-Dur 6/8 nach singkinderlieder.de, 8 Takte, Begleitakkorde, Saison
Weihnachten, Spiel `klavier-leise-rieselt`). Dafür kann ein Lied: `takt` (Schläge je Takt), `taktart`, `einheit`
(Wert eines Schlags in Vierteln, 6/8: 0.5), `balken` (Balkengruppe in Schlägen), `TAKT`/`fenster` (breitere Takte,
weniger im Fenster), Handlagen `LAGEN` + `lagen: 'Schlag:Lage …'` in den Noten (Feld mit Farbe über dem Takt, Zahlen
auf den Tasten wechseln schon, sobald die letzte Note der alten Lage angeschlagen ist: `lageAnzeige`). Vierter Teil eines Eintrags = Finger (in Lagenfarbe), `~` = Haltebogen von der vorigen
Note (gezeichnet, nicht gespielt). Punktierte Noten, Fähnchen und Sechzehntel-Balken werden gezeichnet.
`last-christmas` (geschützt, Schlüssel `last-christmas` in `STUECKE`): Refrain aus Toms Partitur (Weihnachten/Last
Christmas – Wham, D-Dur) nach C-Dur gesetzt, 2×, 16 Takte, drei Lagen (A, C, G), Akkorde C Am Dm G, Saison
Weihnachten, Spiel `klavier-last-christmas`. Balkengruppen ab h¹ (Schnitt) mit Hälsen nach unten, Bögen dann oben.

## Lernpfad (geführter Modus, `js/lernpfad.js`, seit 3.12.2026)
Ansichtswahl [Lernpfad | Freie Wahl] über den Spielen auf der Startseite (`.ansicht-wahl`, seit v203 statt Schalter; die
zweite Ansicht heißt für Schüler „Freie Wahl“, im Code weiter „Katalog“) (`localStorage` `musiktrainer-ansicht`: `pfad` | `katalog`,
Standard Lernpfad). An: statt aller Spiele Kategorie-Kacheln mit Timeline (ein Punkt je Level; ohne Beschreibungstext, Tom v198; kompakt: Kopf mit Symbol, Name, „Start/Weiter mit“ und
Levelzahl rechts, darunter die Timeline – damit die Lernpfad-Startseite ohne Scrollen auf eine Seite passt, v202); `#/pfad/<Kategorie>`
zeigt die Levels als senkrechte Timeline. Ein Level = eine Spielstufe aus `SPIELE` oder eine eigene Seite
(Drums: Drumgrooves, Groove + Fill, Part II; Rhythmus: Prüfungen am Ende; Piano: die Lieder aus `App.klavierLieder`).
Geschafft ab `Lernpfad.GESCHAFFT` = 4 Sterne (bei Seiten: Sternsumme der Seite); frei ist alles bis zum ersten nicht
geschafften Level plus alles schon Geschaffte. Kein eigener Speicher – der Stand kommt aus `Fortschritt`, Gespieltes
aus dem Katalog zählt mit. Reihenfolge: Spielstufen nach Anteil im Spiel verzahnt (`verzahnt()`: alle ersten Stufen,
dann gleichmäßig schwerer), Drums fest in `schritte()`. Runde aus dem Pfad: `App.pfad = { bereich, nr }` (setzt
`Lernpfad.starten`, löscht `route()`), das Ergebnis zeigt dann „Level n: Spiel“ und „Lernpfad“ statt Stufen/Alle Spiele.
Neue Spiele erscheinen automatisch im Pfad ihrer Kategorie; neue eigene Seiten in `Lernpfad.schritte()` eintragen.

**Eine Farbe je Kategorie (Tom, v203):** Farbe einer Kategorie = Farbe ihres ersten Lernpfad-Levels
(`Lernpfad.schritte(b)[0].farbe`). Im Katalog erben alle Karten sie vom `.bereich-block` (`--farbe: inherit !important`
schlägt die Spielfarbe im Inline-Style); im Lernpfad sind Kacheln leicht getönt, Timeline-Punkte und Level-Liste der
Kategorieseite einfarbig. In den Spielen selbst gilt weiter `spiel.farbe`.

**Handschrift „willkommen“ (Tom, v216):** Startseiten-Gruß als selbst gezeichneter SVG-Strich im Glas-Look
(`App.HANDSCHRIFT` + `App.handschrift(wort, klasse, malen)`; Schein, Farbverlauf, Lichtreflex; `.malen` zieht den
Strich per `stroke-dashoffset` nach). Wird nur beim ersten Öffnen der Startseite geschrieben (`App.gegruesst`), danach
steht er fertig da. Keine Schriftart, kein Bild. Eine greenboy-Marke in derselben Schrift wurde probiert und verworfen
(„zu viel“) – oben bleibt „by greenboy“ normaler Text. Höhe von `.gruss` per negativem Rand ausgeglichen, damit der
Lernpfad weiter ohne Scrollen passt. Lernpfad-Zeilen haben links .7rem Innenabstand, damit der Leuchtring des
aktuellen Levels den Zeilenrahmen nicht berührt (v217).

**Beamer-QR mit Vollbild (Tom, v218):** Im QR-Fenster (`App.beamerQr`) steht links neben dem X ein Vollbild-Knopf
(`Vollbild.rein/raus`). Wer ihn dort einschaltet, verlässt das Vollbild beim Schließen wieder. Auf Geräten ohne Vollbild ist er ausgeblendet.
**Drum-Fills, Pads umdrehen (Tom, v219):** Nur Hi-Hat und Bassdrum tauschen die Seite. Die Toms oben stehen immer auf
Platz 1 bis 3 (Tom 1, Tom 2, Floor Tom), auch bei den Tasten Q W E.
**iPad-Vollbild (Tom, v220):** Safari legt im echten Vollbild oben links ein eigenes X über die Seite. Bei
`(pointer: coarse)` und `:root:fullscreen` / `:root:-webkit-full-screen` ist `--instr-links` deshalb 4.6rem statt 1.2rem.
Die feste Leiste und alle Köpfe rücken dann gemeinsam nach rechts.
**Große Bildschirme (Tom, v221):** Bei `(min-width: 1200px) and (min-height: 860px)` (13"-iPad quer) ist `.seite` 1080px breit (v224: Tom will links und rechts viel Luft; 1300 und 1180 waren zu voll). Kacheln zeigen den Kurznamen aus `App.KATEGORIEN[b].kurz` (z. B. „Bass-Vorzeichen“), der volle Name steht im title.
Die Lernpfad-Kacheln stehen dann fest in 3 Spalten und sind größer (Symbol, Titel, Leiste). Bei 4 Spalten würden die Namen abgeschnitten.
Angemeldet zeigt der Startseiten-Kopf keine Zeile „Angemeldet in …“ mehr, der Name steht im Gruß.
**Vollbild-Knopf oben nur bei Spielen (Tom, v223):** `App.vollbildKnopf()` zeigt `#btn-vollbild` nur auf den Seiten in
`App.VOLLBILD_SEITEN` (spiel, pruefung, klavierpruefung, drumgrooves, groovefill, drumgrooves2) oder solange Vollbild an ist.
Grund: Startseite und Lernpfad scrollen, und Scrollen beendet am iPad das Vollbild ohnehin. Der Knopf steht links in
`.topbar-rechts`, damit Anmelden und Hell beim Ein- und Ausblenden nicht verrutschen. Neue Spielseiten in das Set eintragen.

## MIDI-Keyboard (`js/midi.js`)
Web MIDI (nur Chrome/Edge/Firefox am Computer und Chrome auf Android, **nicht Safari/iPad** – dort fehlt der
Schalter). Schalter „MIDI“ (`Midi.schalter()` + `Midi.schalterBinden(el)`) auf der Klavierseite und bei den
Piano-Liedern; erst er fragt den Browser um Erlaubnis, danach merkt `localStorage` `musiktrainer-midi` das und
auch `Klavier.erzeuge` (Spiele „Note → Taste“) hört ohne Nachfrage mit. Seiten melden sich mit
`Midi.verbinden({ an(m, staerke), aus(m) })` an, es gilt die zuletzt angemeldete (beim Aufräumen abgemeldet).
Nur Note an/aus, kein SysEx, nichts wird gespeichert – steht so in `datenschutz.html`.

## End of Beginning (Drums → Songs, nur mit Anmeldung; Tom 15.12.2026)
Modus `eob` im Groove-Trainer (`js/drumgrooves.js`, Route `#/endofbeginning`, Spiel `end-of-beginning`, Stufe 0–3).
Drumstimme aus Toms MuseScore-Datei: alle 20 Takte = Groove 4 (Bassdrum 1 · 2+ · 3), Tempo 80. Stufen `DG.EOB`:
Groove 4× / Vers 12 Takte / ganzer Song 20 Takte (Tempo 60) / ganzer Song Tempo 80. Bei „Sterne sammeln“ festes
Tempo der Stufe (`festTempo()`), beim Üben frei. Songplan-Leiste wie auf der Übekarte (Intro, Vers 2–11, 12 nur Drums,
Refrain 13–20). Karte unter „Songs“, Lernpfad-Schritt und Sterne zählen nur, wenn `Konto.angemeldet()`.
Im School-Tool steht das Spiel in `MT_SPIELE` (Bereich Drums). Keine Song-Aufnahme (Originalaudio geschützt).
Begleitung (Noten-Knopf `#dg-band`, Merker `musiktrainer-dg-band`): Bass, Synth, Ukulele, Gesang aus Toms MuseScore-Datei,
geschützt in `STUECKE` unter `end-of-beginning` (`stimmen: { bass, synth, ukulele, gesang }`, kompakt „Midi/Dauer*Anzahl“, Pause „-/Dauer“ – Secrets max. 5,1 kB).
Klänge `DG.BAND_KLANG` über `Ton.anschlag(midi, klang, zeit, laut)`. Die Band spielt den Songtakt des Durchgangs (Takt 1 = nur Drums).

## Offline-Speicher (`sw.js`, seit v250)
Service Worker, eingebunden in `index.html` als `sw.js?v=N` (N aus dem `?v=` der Seite – beim Hochzählen ist nichts extra
zu tun). Seiten immer zuerst aus dem Netz (4 s, dann Speicher), `?v=`-Dateien je Version in `mt-app-N`, Klänge/Bilder/
Schrift/QR-Bibliothek dauerhaft in `mt-dateien` (Liste `DATEIEN` in `sw.js` – **neue Klänge und Bilder dort eintragen**;
was fehlt, wird beim ersten Abspielen mit Netz gespeichert). Anfragen an den Worker fasst er nie an. Safari holt Audio
per Range-Anfrage: `bereich()` schneidet das Stück aus der gespeicherten Datei (206), sonst wären die Hörbeispiele offline
stumm. Beim lokalen Testen auf Port 8765 (auch Minispiele!) den Service Worker danach wieder abmelden.

## Runden ohne Netz gehen nicht verloren (v250)
`Konto.melden` sammelt in `musiktrainer-offen` (bis 300, gesendet in Päckchen zu 50). Abmelden oder die Anmeldung des
nächsten Kindes **parkt** Ungesendetes mit der Marke des Kindes in `musiktrainer-offen-geparkt` (`Konto.parken`);
`Konto.nachsenden()` schickt es beim Start, bei `online` und beim Zurückkehren zur Seite – egal, wer gerade angemeldet
ist. Verworfen wird nur bei 401 (`abmelden({ verwerfen: true })`: Konto gelöscht, Marke abgelaufen).
Beim Entwickeln: Der Service Worker hält `?v=N`-Dateien fest. Wer lokal ohne Hochzählen ändert und neu lädt, sieht die
alte Fassung – vorher im Browser abmelden (`navigator.serviceWorker.getRegistrations()` → `unregister()`, `caches` leeren)
oder die Version hochzählen.

## Welche Melodie? (`melodie-wahl`, Bereich Hören, seit v252)
Melodie hören, aus drei Notenzeilen (untereinander, `.optionen.melodiewahl`) die passende wählen. Die falschen Zeilen
baut `MelodieWahl` in `js/spiele.js` aus der richtigen – Tom will, dass man sie nicht am Bild erkennt: gleiche Länge,
gleicher erster Ton, nur die Abstände der Stufe, kein Ton außerhalb des Tonraums der richtigen Melodie, nicht mehr
Tonwiederholungen. Stufen: Junior zwei Töne anders mit Richtungswechsel, Anfänger ein Ton in die andere Richtung,
Fortgeschritten ein Ton einen Schritt daneben, Profi zwei Nachbartöne vertauscht oder ein Schritt daneben. In `MT_SPIELE`
im School-Tool eingetragen.

## Zielgruppe
Alle Spiele sind für die Schule (Anfänger und Fortgeschrittene). „Profi“ heißt Profi im Schulsinn. Eine Fassung für
Musiker wäre eine eigene Plattform (Arbeitstitel „music-trainer for musicians“), kein Ausbau dieser Seite.

## Schwache Noten öfter (`Schwaechen` in `js/notenspiele.js`, seit v253)
Falsch gelesene Noten merkt sich das Gerät je Kind (localStorage `musiktrainer-schwach`, angemeldet `…-schwach-k<id>`,
wie der Fortschritt) und je Bereich (`st.merk` = Schlüssel in `NOTEN_STUFEN`; alle fünf Spiele eines Bereichs teilen sich
die Stufen-Objekte). Fehler +1 (`nochmalUeben`), richtige Antwort −1 (`App.beantworte` bei `a.ton`), Gewicht 0–3. Ein
neuer Beutel bekommt jede schwache Note so oft extra, wie ihr Gewicht ist (bis dreimal so häufig). Nichts geht an den
Server. Wechselt das Kind, wird `TON_BEUTEL` geleert.

## Rückblick im Ergebnis (seit v259)
Jede falsche Antwort landet in `runde.fehler` (`App.beantworte`: Frage, Bild, richtige Option, Lösungssatz, `hoeren`, `ton`;
ohne Bild aber mit `ton` zeichnet `App.rueckblickNote` die richtige Note im Schlüssel des Bereichs). `App.rueckblick` zeigt sie
unter den Knöpfen des Ergebnisses als aufklappbares `<details class="rueckblick">` (höchstens `RUECKBLICK_MAX` = 10) – unter
den Knöpfen, damit beim Aufklappen oben nichts springt. Anhören spielt die Aufgabe (`hoeren`) oder die Note. Lösungssätze, die
sich auf die Markierung in der Aufgabe beziehen („grün daneben“, „markiert“), glättet `App.rueckblickSatz`. Klassen `rk-…`
(nicht `rb-…`: das sind die Rhythmusbilder, z. B. `.rb-frage` = Fragezeichen in der Lücke).

## Aufgaben mit Frist (seit v260, Worker vom 19.12.2026)
Die Lehrkraft stellt sie im School-Tool (`cls.musiktrainer.aufgaben`, `aufgabenHtml`/`aufgabenSenden` in
school-tool/js/musiktrainer.js), der Worker speichert sie in `klassen.aufgaben` (`pruefeAufgaben`, höchstens 12) und
rechnet „erledigt“ aus dem Verlauf (`aufgabenStand`: Runde gleiches Spiel und gleiche Stufe, sterne >= ziel, zeit >= seit).
`/api/fortschritt` schickt sie mit (`aufgaben` mit `erledigt`), `Konto.abgleichen` merkt sie in `Konto.daten.aufgaben`;
`Konto.aufgabeAbhaken` hakt nach einer Runde gleich auf dem Gerät ab (auch ohne Netz). Startseite: `App.meineAufgaben`
(„Deine Aufgaben“, Antippen startet die Stufe über `#/spiel/<id>`). Nur Spiele aus `SPIELE` – keine Prüfungen, Piano,
Drums (Drums werden grundsätzlich nicht bewertet, Tom 19.12.2026).

Seit v261 (20.12.2026) kann eine Aufgabe eine Liste von Stufen haben: `{id, titel, liste: ['spiel|stufe', …], ziel, bis, seit}`
(alte Aufgaben `{spiel, stufe}` gehen weiter). Das School-Tool baut sie aus der Auswahl oben (Lernpfad oder Einzeln,
`auswahlTeile`). Erledigt erst, wenn jede Stufe der Liste geschafft ist; der Worker schickt dem Kind `geschafft` und dem
School-Tool `klasse.aufgabenTeile[aufgabeId][kindId]` (Zwischenstand „3/22“).

## Prüfungen (`js/pruefen.js`, seit v261, Tom 20.12.2026)
Unabhängig von Fristen. Die Lehrkraft legt im School-Tool (Bereich „Prüfungen“ unter der Tabelle, `pruefHtml`) aus der
Auswahl oben eine Prüfung an: je Stufe `je` Aufgaben (1–6), alle gleich viel wert. Ohne Piano, Drums und Rhythmus-Echo
(Rhythmus nur erkennen). Warnung, wenn eine Stufe noch niemand in der Klasse gespielt hat.
- Öffnen für N Minuten (`offen_bis`), Schließen, „Ergebnis freigeben“ (`frei`), „Neu schreiben lassen“ (Abgabe löschen).
- Kind: Karte „Prüfung“ auf der Startseite → `#/pruefen`. Ein Versuch (Server merkt `start`), kein Richtig/Falsch,
  Hörbeispiele höchstens zweimal, „Weiß ich nicht“, Uhr gibt automatisch ab. Antworten als Kette aus 0/1, Punkte rechnet
  der Server. Abgaben ohne Netz bleiben in `musiktrainer-pruef-abgaben` und gehen später raus (6 h Nachfrist).
- Note: ab 92/81/67/50/30 % → 1–5, sonst 6 (`Pruefen.GRENZEN` und `PRUEF_NOTEN` im School-Tool gleich halten).
- Notenschlüssel nachträglich verschiebbar (School-Tool „Auswerten“, Balken wie bei der Ex): `pruefungen.grenzen` =
  [ab Punkte für 1 … 5], ganze Punkte, streng fallend; null = Standard in %. Der Worker schickt `grenzen` mit den
  freigegebenen Ergebnissen, `Pruefen.note(punkte, von, grenzen)` nimmt sie.
- Worker: Tabellen `pruefungen`, `pruefung_abgaben`; `/api/pruefung`, `/api/pruefung/:id/start|abgabe`,
  `/api/lehrer/klassen/:id/pruefungen`, `/api/lehrer/pruefungen/:id` (PATCH/DELETE), `…/abgaben/:sid` (DELETE).

## Dein Anmelde-Code (QR-Knopf neben „Abmelden“, seit v263)
`Konto.anmelden` legt `daten.zugang = { u, p }` (Benutzername und Passwort wie eingetippt) in localStorage ab; `abmelden` löscht es mit. `App.meinQr()` zeigt daraus einen QR mit dem Anmelde-Link `#/anmelden?u=…&p=…` plus Adresse, Benutzername und Passwort, zum Screenshotten oder Drucken (Druck-CSS über `body.mein-qr-offen`; gedruckt wird `.mein-qr-druck` im Look der School-Tool-Schülerkärtchen A2, seit v265). Wer vor v263 angemeldet war, hat kein `zugang`: die Karte bittet dann, sich einmal neu anzumelden. Ab den eigenen Passwörtern (14.01.2027) zeigt die Karte das Passwort der letzten Anmeldung – nach einer Passwortänderung erst nach erneuter Anmeldung aktuell.
