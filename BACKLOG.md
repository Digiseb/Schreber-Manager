# Backlog – Parzellen-Profi

Arbeitsliste für die Entwicklung. Die Tabelle zeigt den Stand; darunter stehen je Punkt die Regeln, die Umsetzung und die Prüfung. Ein Punkt gilt erst als erledigt, wenn Build, Prüfskript und die passende Prüfung durchgelaufen sind. Was nicht geprüft wurde, steht ausdrücklich als offen dabei.

Legende Größe: S = klein, M = mittel, L = groß. Status: **Erledigt**, **Offen**, **Blockiert** (braucht Zugang oder Entscheidung), **Nur auf Ansage** (z. B. Release).

| Nr. | Punkt | Status | Größe |
| --- | --- | --- | --- |
| 01 | Grundgerüst und Kernmechanik | Erledigt | L |
| 02 | Kulturen, Anbauweisen, Boden und Fruchtfolge | Erledigt | L |
| 03 | Wasser, Wetter, Schatten, Strukturen, Regeln, Wettbewerb | Erledigt | L |
| 04 | Oberfläche, Responsive Design und PWA-Oberfläche | Erledigt | L |
| 05 | Barrierefreiheit (Tastatur, Fokus, Live-Bereich, RTL, Bewegung) | Erledigt | M |
| 06 | Mehrsprachigkeit und Anleitungen in 10 Sprachen | Erledigt | L |
| 07 | Spielstände, JSON-Export/Import, Migration | Erledigt | M |
| 08 | PWA: Manifest, Service Worker, Icons, Offline-Modus | Erledigt | M |
| 09 | Build, Prüfskript, Node-Tests und GitHub-Action | Erledigt | M |
| 10 | Recht und Transparenz: Lizenz, README, Changelog, Backlog | Erledigt | M |
| 11 | Git-Push auf `dev`, Vorschau und GitHub-Metadaten | Blockiert | S |
| 12 | Release 1.0.0 (main, Tag, GitHub-Release, öffentliche Adresse) | Nur auf Ansage | M |
| 13 | Muttersprachler-Prüfung der maschinellen Übersetzungen | Offen | M |
| 14 | Manuelle Prüfung mit Screenreader und echten Geräten | Offen | M |
| 15 | Offline-Modus und JSON-Export/Import im echten Browser bestätigen | Erledigt | S |
| 16 | Rechtliche Fachprüfung der BKleingG-Hinweise | Offen | S |
| 17 | Tagesrunde mit 24-Stunden-Takt und Speicherung | Erledigt | L |
| 18 | Sonnenstand, Lichtphasen und Schatten im Tagesverlauf | Erledigt | L |
| 19 | Tempo, Pause, „Nächste Runde“ und Sperre nach 24:00 | Erledigt | M |
| 20 | Tagesrunde in 10 Sprachen, Anleitungen, Changelog und Prüfung | Erledigt | M |
| 25 | Spielekonzept „Kleingartenkreislauf“ und Roadmap | Erledigt | M |
| 26 | Gründecke und Tiere in der Kernlogik: Blumenwiese, Rasen, Mahd, Insekten, Vögel | Erledigt | L |
| 27 | Stoffkreislauf in der Kernlogik: Laub, Holz, Häckselgut, Beetbau, Mulch, Kompost, Migration | Erledigt | L |
| 28 | Gartenkreislauf in Oberfläche, zehn Sprachen, Anleitungen und Dokumentation | Erledigt | L |
| 29 | Build, Prüfung, Browserprüfung und Vorschau des Gartenkreislaufs | Erledigt | M |
| 30 | Medaillen für Ertrag, Ökologie und Autarkie | Erledigt | M |

## 01 – Grundgerüst und Kernmechanik

- **Regeln:** Reines HTML5/CSS/JS ohne Framework, Bibliotheken, Fremdquellen oder Backend. Parzelle 12 × 8 Felder zu je 4 m² (384 m²). Saison Woche 10–52, 43 Spielwochen. Laube klein 2 × 1 (8 m²), mittel 2 × 2 (16 m²), groß 3 × 2 (24 m²), drehbar, am Anfang platzierbar, später nicht versetzbar. Startbudget 700 €. Rundenbasiert mit Wochenabschluss. Spielstände nur lokal.
- **Umsetzung:** `src/core.js` (reine Logik ohne DOM), `src/app.js`, `src/render.js`, `index.html`, `styles.css`, `server.js`, `manifest.webmanifest`. Statische Dateien, keine Abhängigkeiten.
- **Prüfung:** Build, `node scripts/check.js` (bestanden) und `node --test tests/*.test.js` (bestanden). Im Browser: Start, Setup mit Laube, Parzellenübernahme, Beet anlegen, Radieschen pflanzen, vier Wochen abschließen, ernten (Woche 14, 10 Einheiten, 20 Punkte, HUD 31 → 34). Build und Tests bestanden.

## 02 – Kulturen, Anbauweisen, Boden und Fruchtfolge

- **Regeln:** 15 Kulturen mit Anbauzeitfenstern, Wachstumsdauern, Wasserbedarf, Lichtanspruch, Ertrag und Fruchtfolge-Effekten. Sieben Anbauweisen (Direktsaat, Vorzucht, Reihensaat, Mischkultur, Mulchen, Quadratmeterbeet, Gründüngung) mit Kosten und Boni. Flachbeet und Hochbeet, Kompost, Bodenfruchtbarkeit 1–5.
- **Umsetzung:** Daten und Funktionen in `src/core.js` (`CROPS`, `METHODS`, `availableMethods`, `plantCrop`, `advanceWeek`, `applyCompost`, `sowGreenManure`, `harvest`). Anzeige und Auswahl in `src/render.js` und `src/app.js`.
- **Prüfung:** Node-Tests in `tests/logic.test.js` (Anbau, Wassermangel, Ernte, Fruchtfolge, Kompost, Anbauweisen) bestanden. Im Browser: Kulturwahl zeigt nur passende Kulturen und Anbauweisen, „Plant“ legt die Kultur an und zeigt Kosten, Label, Symbol und Statusmeldung. Nach dem Fix in Punkt 04 im Browser nachgeprüft.

## 03 – Wasser, Wetter, Schatten, Strukturen, Regeln, Wettbewerb

- **Regeln:** Wasseranschluss 45 € Grundgebühr + 0,006 €/L; Regenwasser nur mit Speicher, Regensammlung aus Laubendachfläche × Regen mm × 0.8; Tonne 300 L, Tank 1000 L. Sechs Wetterlagen. Schatten nach Norden und Osten, 15 %/35 % Ertragsverlust für sonnenliebende Kulturen. Vereinsregeln: mindestens 25 % Anbaufläche (24 von 96 Feldern), Heckenhöhe 1,2 m, Mittagsruhe, Vorstandskontrollen. BKleingG § 1, § 3, § 5 als Grundlage; Drittel-Regel ausdrücklich als Vereinsregel. Wettbewerb 40/20/20/20, drei KI-Mitbewerber, Preisgelder 120/60/30 €.
- **Umsetzung:** `src/core.js` (Wetter, Schatten, Strukturen, Regeln, Ereignisse, `scoreState`), `src/i18n.js` und `locales/*.js` für alle Regeln und Ereignistexte, Anleitung in `docs/manual.*.md`.
- **Prüfung:** `tests/logic.test.js` prüft unter anderem Wasser, Schatten, Vereinsregeln, Wochenablauf und Wettbewerb; eine komplette Saison mit 43 Wochen endet mit Platz 1. Im Browser: Regenwasser-Start ohne Speicher kapazität 0 L; Blumenbeet gebaut (18 €, Gestaltung +3). Regeln und Wochenbericht erscheinen als Text.

## 04 – Oberfläche, Responsive Design und PWA-Oberfläche

- **Regeln:** Ruhiges eigenes Design mit zentralen CSS-Variablen. Kein waagerechtes Scrollen ab 320 px, geprüfte Breiten 360, 390, 768, 1024, 1440 px. Touch-Ziele mindestens 44 × 44 px. Unter 720 px Raster in zwei Hälften A–F und G–L. Startbildschirm mit Ziel, „Spiel starten“, Anleitung und Sprachwahl. Keine sichtbaren festen Texte im HTML.
- **Umsetzung:** `index.html`, `styles.css`, `src/render.js`, `src/app.js`. Raster aus DOM-Knöpfen statt Canvas; Hälftenumschaltung; Dialoge für Anleitung, Spielstände und Ergebnis.
- **Prüfung:** Im Browser (Chromium) bei 320, 360, 390, 768, 1024 und 1440 px geprüft: kein waagerechtes Scrollen auf Start, Setup und Spiel; alle sichtbaren Knöpfe, Auswahlfelder und Links mindestens 44 × 44 px; Zellen bei 320 px 44 × 44 px, bei 360 px 47,5 px, bei 1440 px 73,6 px; Hälftenumschaltung zeigt 48 statt 96 Felder; feste Aktionsleiste auf Mobil bleibt im Fenster (640 px Höhe). Bei der Browserprüfung wurde ein Fehler gefunden: `syncBuildControls` brach ab, wenn kein Struktur-Auswahlfeld vorhanden war, dadurch blieben Anbauweise und Pflanzen-Knopf falsch. Behoben in `src/render.js` (Anbau- und Strukturteil getrennt), danach Build und Browserprüfung erneut bestanden. Screenshots in `test-artifacts/` (nicht Teil der Website).

## 05 – Barrierefreiheit

- **Regeln:** WCAG 2.2 AA soweit möglich: Tastaturbedienung, logische Fokusreihenfolge, sichtbarer Fokus, Sprunglink, Überschriften und Landmarken, Textbeschreibungen, höflicher Live-Bereich ohne Ansagenflut, Informationen nicht nur über Farbe, Fehler als Text, 44 × 44 px, 200 % Zoom, reduzierte Bewegung, `lang`/`dir` bei Sprachwechsel, RTL-Spiegelung, Anleitung ohne Spiel bedienbar.
- **Umsetzung:** Semantisches HTML in `index.html`, Fokus- und Kontrastregeln in `styles.css`, Tastaturnavigation und Roving-Fokus in `src/app.js`, Feldbeschreibungen in `src/render.js` und `src/i18n.js`, Live-Bereich `#live-region` mit `role="status"`, `aria-live="polite"`, `aria-atomic="true"`.
- **Prüfung:** Im Browser geprüft: Tab vom Seitenanfang fokussiert den Sprunglink sichtbar (8, 8 px, 189 × 49 px, Umriss 3 px); Eingabe springt zu `#main-content`; nächster Tab zu „Start game“. Im Raster: Pfeil rechts/rechts/runter bewegt den Fokus (A1 → B1 → B2), Eingabe wählt das Feld und aktualisiert das Seitenpanel; Fokusumriss 3 px sichtbar. Bei `prefers-reduced-motion: reduce`: Übergangs- und Animationsdauer 0,00001 s, Scroll-Verhalten `auto`. Live-Bereich hat die erwarteten Attribute; Sprachwechsel setzt `lang` und `dir`. RTL bei Arabisch: `dir="rtl"` am Dokument und Raster, kein Überlauf bei 390 px. Offen bleibt der Handtest mit echten Screenreadern und Geräten (Punkt 14). 200 % Zoom wurde nicht als echter Browser-Zoom geprüft; die Layoutprüfung ab 320 px deckt die entsprechende Umbruchbreite ab.

## 06 – Mehrsprachigkeit und Anleitungen in 10 Sprachen

- **Regeln:** Englisch als Grundsprache und Schlüssel; weitere Sprachen als eigene Dateien, nur bei Bedarf geladen; gleiche Schlüssel und Platzhalter; keine leeren Texte; Pluralformen per `Intl.PluralRules`; Rückfall auf Englisch ohne Fehlermeldung; RTL für Arabisch; Sprachwahl auf Start und im Spiel; zentrale Sprachliste; Anleitung je Sprache in `docs/` mit gleicher Struktur; Hinweis auf maschinelle Übersetzungen.
- **Umsetzung:** `src/i18n.js` (englische Basistexte, Sprachliste, Laden, Rückfall, Plural, Formatierung), `locales/de.js`, `locales/fr.js`, `locales/es.js`, `locales/it.js`, `locales/pl.js`, `locales/tr.js`, `locales/ru.js`, `locales/ja.js`, `locales/ar.js`, `docs/manual.<code>.md`, `scripts/build.js` (Sprachliste und Precache).
- **Prüfung:** `node scripts/check.js` prüft Schlüsselgleichheit, Platzhalter, leere Texte, sichtbare Texte, Anleitungsstruktur und das Sprachmodul im nachgebauten Browser (nur gewählte Sprache, nur neue beim Wechsel, Rückfall auf Englisch). Bestanden. Im Browser: Sprachwechsel Deutsch und Arabisch (Wartezeit auf das Laden der Sprachdatei) setzt Texte, `lang`, `dir`; Rückwechsel auf Englisch funktioniert; keine Fehler. Maschinelle Übersetzungen sind noch nicht von Muttersprachlern geprüft (Punkt 13).

## 07 – Spielstände, JSON-Export/Import, Migration

- **Regeln:** Bis zu 5 lokale Stände, Name höchstens 40 Zeichen, gleicher Name ersetzt Eintrag (keine Duplikate), Autosave, JSON-Export/Import mit Strukturprüfung, klare Fehlermeldungen, keine Duplikate, defensive Behandlung kaputter Daten, Migration alter Stände (Version 0), Fehlerbehandlung bei vollem oder gesperrtem Speicher, keine Konten.
- **Umsetzung:** `src/storage.js` (`createStore`, `migrateEnvelope`, Schlüssel `pp.saves.v1`/`pp.current.v1`, `MAX_SAVES = 5`), Dialog und Datei-Handling in `src/app.js`.
- **Prüfung:** `tests/storage.test.js` (6 Tests) prüft Speichern/Laden, Namensersetzung, Limit, Export/Import, ungültige Dateien und Migration; bestanden. Im Browser: Speichern-Dialog geöffnet, leerer Name mit Textfehler abgelehnt, Stand „Testgarten“ gespeichert, Liste zeigt Woche/Datum und Buttons. Browser-Export/Import vollständig geprüft (siehe Punkt 15): Datei `parzellen-profi-woche-11.json` (28.478 Bytes) heruntergeladen, Struktur `format`, `version`, `id`, `name`, `savedAt`, `state`; ungültige Datei mit Textfehler abgelehnt; gültige Datei importiert und geladen (Live-Ansage); erneuter Import ersetzte den Eintrag ohne Duplikat.

## 08 – PWA: Manifest, Service Worker, Icons, Offline-Modus

- **Regeln:** Manifest, Service Worker, per Skript erzeugte Icons, Installierbarkeit, Offline-Modus für die wichtigsten Dateien, Cache-Version aus `VERSION`, `sw.js` mit `no-cache`, offline im Browser geprüft.
- **Umsetzung:** `manifest.webmanifest`, `src/sw.template.js` → `sw.js` (Precache-Liste mit 28 Dateien, Version 1.0.0), `scripts/gen-icons.js`, Icons in `icons/`, Registrierung in `src/app.js`, `server.js` liefert `sw.js` mit `Cache-Control: no-cache`.
- **Prüfung:** `node scripts/check.js` prüft Service Worker und Build-Ausgabestand (bestanden). `tests/server.test.js` prüft die Kopfzeilen des lokalen Servers. Im Cloud-Browser (Chromium): Service Worker `activated`, Seite unter seiner Kontrolle, Cache `parzellen-profi-1.0.0` mit 28 Einträgen. Mit abgeschaltetem Netz (`context.setOffline(true)`): externe Anfrage schlägt fehl, Neuladen liefert die Startseite aus dem Cache, „Continue“ lädt den gespeicherten Stand (Woche 11, 96 Felder), Anleitung lädt 8 Abschnitte aus dem Cache, Sprachwechsel auf Deutsch funktioniert offline; eine nicht gecachte Anfrage bekommt die Offline-Antwort 503 des Service Workers. Hinweis: Die Vorschau-Umgebung meldet für das automatische Manifest-Laden HTTP 403 und bindet ein fremdes Analyse-Skript ein; das betrifft den lokalen Server nicht (dort Manifest HTTP 200). Der Offline-Test auf einer normalen HTTPS-Adresse bleibt vor einem Release sinnvoll.

## 09 – Build, Prüfskript, Node-Tests und GitHub-Action

- **Regeln:** Build-Skript ohne Zusatzpakete, bündelt Browser-JS nach `dist/game.min.js`, entfernt Kommentare und Leerzeichen, schreibt Cache-Version in `sw.js`; Sprachdateien bleiben einzeln. Prüfskript `node scripts/check.js` ohne Zusatzpakete mit allen geforderten Prüfungen und nachgebautem Browser für das Sprachmodul; klare Zusammenfassung und Fehlercode. GitHub-Action bei jedem Push. Neue Logik mit Node-Tests prüfen.
- **Umsetzung:** `scripts/build.js`, `scripts/check.js`, `tests/logic.test.js`, `tests/storage.test.js`, `tests/server.test.js`, `.github/workflows/check.yml` (Node 22, `node scripts/check.js`, `node --test tests/*.test.js`).
- **Prüfung:** `node scripts/build.js` → „Build fertig: Version 1.0.0, dist/game.min.js 153014 Bytes, 28 Dateien im Cache.“ `node scripts/check.js` → zuletzt 64 bestanden, 0 fehlgeschlagen. `node --test tests/*.test.js` → 23 Tests, 23 bestanden. Die GitHub-Action ist eingerichtet, konnte aber ohne Push noch nicht auf GitHub laufen.

## 10 – Recht und Transparenz: Lizenz, README, Changelog, Backlog

- **Regeln:** `LICENSE` mit vollständigem GPL-v3-Text, Kennung GPL-3.0-only, Lizenzkopf in jeder Quelldatei, kurzer Hinweis auf Urheberrecht und Lizenz in der Oberfläche. README auf Deutsch und Englisch mit Spielidee, Funktionen, Schnellstart, Aufbau, Entwicklung, Prüfung, Veröffentlichung, Versionierung, Datenschutz und Transparenz (KI-Agent, Modell, Dank an Rechenleistungs-Anbieter). `VERSION`, `CHANGELOG.md` mit Unreleased und Datum, `BACKLOG.md`. Hinweis auf maschinelle Übersetzungen und Muttersprachler-Prüfung. Keine fremden Inhalte ohne Lizenz.
- **Umsetzung:** `LICENSE` (vollständiger Text), `README.md` (zweisprachig), `CHANGELOG.md`, `BACKLOG.md`, `VERSION`, Lizenzköpfe in HTML/CSS/JS/Workflow/Tests, Fußzeile und Startseite mit Urheberrecht, Lizenz und Version.
- **Prüfung:** `node scripts/check.js` prüft Lizenzköpfe und Versionsnummern. README, CHANGELOG und BACKLOG wurden gelesen und mit Version, Befehlen und Datenschutzangaben abgeglichen. Die GitHub-Metadaten (Beschreibung, Homepage, Topics) sind in der README dokumentiert, konnten aber ohne Zugang nicht im Repository gesetzt werden (Punkt 11).

## 11 – Git-Push auf `dev`, Vorschau und GitHub-Metadaten

- **Regeln:** Nach jedem erledigten Punkt auf den Entwicklungs-Branch `dev` pushen, Vorschau veröffentlichen, kurz prüfen, berichten. GitHub-Repository `Digiseb/Schreber-Manager`: Beschreibung, Homepage-Adresse und Topics setzen; bestehende Releases und Tags nicht löschen. Hauptzweig `main` und öffentliche Adresse nur bei Release.
- **Umsetzung:** Lokaler Arbeitsstand auf Branch `freebuff/d7406c50143147dd7b57e8c3`; noch keine Commits. Die Vorschau des Cloud-Servers wurde im Chat-Panel gezeigt (Port 3000). Metadaten-Vorschlag steht in `README.md`.
- **Prüfung:** **Blockiert.** Der Push auf `https://github.com/Digiseb/Schreber-Manager.git` scheitert ohne Zugangsdaten („could not read Username“); `gh` ist nicht installiert. Die verbundene GitHub-App liefert ebenfalls „Bad credentials“ (HTTP 401), daher konnten Beschreibung, Homepage und Topics nicht gesetzt werden. Es gibt keinen Branch `dev` auf dem Remote und keine öffentliche Vorschau-Adresse. Nötig: Zugang bereitstellen, GitHub-Verbindung erneuern oder selbst pushen. Die lokale Vorschau unter Port 3000 wurde im Browser geprüft (siehe Punkte 04, 05 und 08).

## 12 – Release 1.0.0 (main, Tag, GitHub-Release, öffentliche Adresse)

- **Regeln:** Release nur auf ausdrückliche Ansage: Version erhöhen, Changelog-Eintrag mit Datum, Tag, Push, Veröffentlichung, Pakete, GitHub-Release. Vorher Build, Prüfskript und passende Tests. Bestehende Releases und Tags nicht löschen.
- **Umsetzung:** Vorbereitet; `VERSION` steht auf 1.0.0, Changelog-Abschnitt mit Datum 2026-12-24 vorhanden, Build und Prüfungen laufen.
- **Prüfung:** **Nur auf Ansage.** Kein Release, kein Tag, kein Push auf `main` durchgeführt. Offene Voraussetzungen: Punkt 11 (Zugang), Punkt 15 (Offline- und Export/Import-Browserprüfung), idealerweise Punkt 13 (Übersetzungen) und 14 (Screenreader).

## 13 – Muttersprachler-Prüfung der maschinellen Übersetzungen

- **Regeln:** Übersetzungen in kleineren Sprachen sind maschinell; Muttersprachler sollen sie prüfen. Platzhalter, Pluralformen und Fachbegriffe (BKleingG, Anbauweisen) müssen stimmen.
- **Umsetzung:** Hinweis in README und Anleitung; alle Schlüssel und Platzhalter sind technisch geprüft.
- **Prüfung:** **Offen.** Keine muttersprachliche Prüfung durchgeführt. Betroffen: Französisch, Spanisch, Italienisch, Polnisch, Türkisch, Russisch, Japanisch, Arabisch. Danach `node scripts/check.js` und `node scripts/build.js` erneut ausführen.

## 14 – Manuelle Prüfung mit Screenreader und echten Geräten

- **Regeln:** Tastatur, sichtbarer Fokus, Sprunglink und Ansagen für Screenreader von Hand prüfen. Browser-Unterstützung für aktuelle Versionen von Chrome, Firefox, Safari und Edge. Echte Mobilgeräte mit Touch prüfen.
- **Umsetzung:** Semantische Struktur, Live-Bereich, Feldtexte und Tastatursteuerung sind eingebaut und teilweise automatisiert geprüft.
- **Prüfung:** **Offen.** Geprüft wurde nur Chromium im Cloud-Browserautomaten (Tastatur, Fokus, Sprunglink, Live-Attribute, reduzierte Bewegung, Breiten). Nicht geprüft: echte Screenreader (NVDA, JAWS, VoiceOver, TalkBack), Firefox, Safari, Edge, echte Touch-Geräte, echter 200-%-Browser-Zoom. Diese Prüfung muss ein Mensch auf den Zielgeräten machen.

## 15 – Offline-Modus und JSON-Export/Import im echten Browser bestätigen

- **Regeln:** PWA offline im Browser prüfen; JSON-Export und -Import über die Oberfläche testen, ungültige Dateien müssen mit klarer Meldung abgelehnt werden.
- **Umsetzung:** Service Worker, Manifest, Icons, Export/Import-Code und Speichertests sind vorhanden.
- **Prüfung:** **Erledigt** im Cloud-Browser (Chromium) und mit Node-Tests. Offline: Service Worker aktiv, Cache 28 Einträge, Neuladen ohne Netz, gespeicherter Stand, Anleitung und Sprachwechsel funktionieren aus dem Cache (Details in Punkt 08). JSON-Export/Import: Export-Knopf lud `parzellen-profi-woche-11.json` (28.478 Bytes) herunter; die Datei enthält `format: parzellen-profi-save`, `version: 1`, `id`, `name`, `savedAt` und `state`. Import der ungültigen Datei `bad.json` wurde mit „The file is not a valid Parzellen-Profi save.“ abgelehnt und änderte die Liste nicht. Import der Exportdatei lud den Stand und meldete „Save “Parzellen-Profi” imported and loaded.“; ein zweiter Import derselben Datei erzeugte keinen doppelten Eintrag. Offen bleibt nur der Gegencheck auf einer normalen HTTPS-Adresse bzw. auf echten Mobilgeräten (Punkt 14).

## 16 – Rechtliche Fachprüfung der BKleingG-Hinweise

- **Regeln:** Das Spiel nennt § 1, § 3 und § 5 BKleingG als Grundlage und kennzeichnet die Drittel-Regel als Vereinsregel. Es ist eine Simulation und ersetzt keine Rechtsberatung.
- **Umsetzung:** Hinweise in der Anleitung (Abschnitt 6), Disclaimer in allen zehn Anleitungen und in der README.
- **Prüfung:** **Offen.** Die Gesetzeszitate wurden anhand öffentlicher Quellen erstellt, aber nicht von einer Rechtsfachperson geprüft. Vor einer breiten Veröffentlichung prüfen lassen.

## Tagesrunde – Leitidee zu den Punkten 17–20

Der Wunsch war eine 24-Stunden-Runde, die in Takten läuft, mit einstellbarem Tempo, Sonnenaufgang, Lichtphase, Sonnenstand und Schatten auf dem Spielfeld. Um 24:00 stoppt die Runde, und erst „Nächste Runde“ startet den nächsten Tag. Strategische Entscheidungen:

- **Zeitschicht statt Umbau der Wirtschaft:** Die bestehende Wochenmechanik (Wachstum, Wasser, Ereignisse, Wettbewerb) bleibt unverändert. Eine Spielwoche hat sieben Tagesrunden. So bleiben alle Bilanzen, Spielstände und Tests gültig, und die Tagesrunde ergänzt das Spiel um einen sichtbaren Tagesrhythmus.
- **Kernlogik ohne DOM:** Uhr, Sonnenstand und dynamischer Schatten stehen in `src/core.js` und sind mit Node testbar. Die Oberfläche zeichnet nur.
- **Speicherbarkeit ohne Versionsbruch:** Die Uhr ist ein neues Feld `clock` im Spielstand. Alte Stände der Version 1 ohne Uhr werden beim Laden mit Tag 1, 0:00, pausiert und Tempo 2× ergänzt. Kein Versionssprung nötig.
- **Sperre mit klarer Meldung:** Bei 24:00 werden Aktionen gesperrt und als Text erklärt. Feldbeschreibungen bleiben lesbar. Der Fokus geht nicht verloren, weil die Taktanzeige nur Raster und Sonnenbereich neu zeichnet, nicht das Seitenpanel.
- **Barrierefreiheit und CSP:** Tempo-Knöpfe sind echte Knöpfe mit 44 × 44 px und `aria-pressed`. Die Sonnenbahn hat einen beschreibenden Text. Die Sonnenposition nutzt CSS-Klassen statt Inline-Styles, damit die strenge CSP (`style-src 'self'`) erhalten bleibt. Bei reduzierter Bewegung sind Übergänge aus.
- **Rückwärtsverträglich:** `computeShade(state)` ohne Stunde behält den bisherigen Referenz-Schatten aus Südwesten für den Wochenertrag. Mit Stunde liefert es den aktuellen Sonnenschatten für die Anzeige.

## 17 – Tagesrunde mit 24-Stunden-Takt und Speicherung

- **Regeln:** Jede Spielwoche hat sieben Tagesrunden. Eine Runde hat 24 Takte (0:00 bis 24:00 Uhr). Start am Tag 1 um 0:00 Uhr mit laufender Runde. Tempo 1×, 2×, 4×, 8×; 1× bedeutet ein Takt pro Sekunde, also 24 Sekunden pro Tag. Standard ist 2×. Bei 24:00 stoppt die Runde automatisch und akzeptiert kein weiteres Tempo. „Nächste Runde“ startet den nächsten Tag um 0:00 Uhr. Nach Tag 7 löst „Nächste Runde“ die Woche mit `advanceWeek` auf und startet Tag 1 der nächsten Woche; nach Woche 52 endet die Saison. Alte Spielstände ohne Uhr werden mit Tag 1, 0:00, pausiert, 2× geladen. Die Uhr wird alle sechs Spielstunden, bei Aktionen, am Tagesende und beim Verlassen der Seite gespeichert; beim Laden startet sie pausiert.
- **Umsetzung:** `src/core.js` (`DAYS_PER_WEEK`, `DAY_HOURS`, `CLOCK_SPEEDS`, `tickClock`, `setClockSpeed`, `pauseClock`, `isRoundOpen`, `startNextRound`, `clock` in `createGame` und `normalizeState`), `src/app.js` (`tickTimer`, `onClockTick`, `handleSpeedChoice`, `handleNextRound`, `scheduleTick`, `saveClockState`).
- **Prüfung:** Node-Tests in `tests/logic.test.js`: 24 Takte bis 24:00, Stopp, Tempo-Sperre, Fehler `roundRunning`, Tagwechsel, Wochenauflösung nach Tag 7, Saisonende nach 43 Wochen, Normalisierung alter und kaputter Uhren. `node --test tests/*.test.js`: 27 Tests bestanden. `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen. Im Browser (Chromium, 1440 px und 390 px): Nach „Parzelle übernehmen“ startet Tag 1 um 00:00 mit Tempo 2× und läuft; 1,5 s später ist die Uhr weiter. Pause hält die Uhr an (01:00 bleibt 1,4 s stehen), 8× beschleunigt auf 3 s pro Tag. Bei 24:00 erscheint „Runde um 24:00 beendet“, Tempo-Knöpfe werden gesperrt, „Nächste Runde“ wird aktiv, Aktionen und Mittagsruhe-Schalter sind gesperrt. „Nächste Runde“ startet Tag 2 um 00:00. Tage 3 bis 7 und die Wochenauflösung nach Tag 7 wurden durchgeklickt: Woche 10 endet, Woche 11 beginnt, der Wochenbericht erscheint. Nach Neuladen lädt „Letzten Spielstand fortsetzen“ den Stand mit Tag 1, 08:00, pausiert, Tempo 8×; die Uhr bleibt stehen. Neue Rollladen-/Seitenpanel-Probleme wurden nicht gefunden; der Stale-Label-Fehler im Seitenpanel ist behoben (siehe Browserprüfung unten).

## 18 – Sonnenstand, Lichtphasen und Schatten im Tagesverlauf

- **Regeln:** Sonnenaufgang und Sonnenuntergang hängen von der Jahreszeit ab: Frühling 6–20, Sommer 5–21, Herbst 7–19, Winter 8–17 Uhr. Phasen: Nacht, Sonnenaufgang, Morgenlicht, Mittagssonne, Nachmittagssonne, Sonnenuntergang. Der Sonnenbogen zeigt die Position der Sonne; nachts ist der Himmelsstreifen dunkel und der Punkt wird als Mond dargestellt. Schatten: morgens nach Westen und Nordwesten, mittags nach Norden, abends nach Osten und Nordosten, nachts keiner. Die Schraffur im Gartenplan und die Feldtexte folgen dem aktuellen Sonnenstand. Der Referenzschatten für den Wochenertrag bleibt der bisherige Südwest-Stand.
- **Umsetzung:** `src/core.js` (`SUN_TIMES`, `sunInfo`, `dynamicShadeProfile`, `computeShade(state, hour)`), `src/render.js` (`renderSunPanel`, dynamische Schattierung in `refreshGameGrid`, `gardenSummary`, `renderSidePanel`, Nacht-Text `garden.sun.night`), `styles.css` (Sonnenbereich, 13 Bahnpositionen, Himmel je Phase, Nacht- und Dämmerungsfilter auf dem Raster).
- **Prüfung:** Node-Tests prüfen Phasen, saisonale Zeiten, Sonnenhöchststand, Morgen-, Mittag-, Abend- und Nachtschatten. Im Browser geprüft: um 08:00 (Frühling) zeigt der Sonnenbogen die Sonne links, Phase „Morgenlicht“, Aufgang 06:00, Untergang 20:00. Feld D3 westlich der Laube hat Schraffur (`shade-2`, `::after` mit Diagonalstreifen, Deckkraft 0,95), Feld G3 östlich nicht (`shade-0`). Um 15:00 liegt der Schatten östlich (G3 `shade-2`, D3 `shade-0`), nachts um 24:00 haben alle Felder `shade-0`, Feldtexte sagen „night“, das Raster trägt `data-phase="night"`. Screenshots: `test-artifacts/17-day-desktop.png`, `18-day-mobile.png`, `19-day-shadow.png` (nicht Teil der Website).

## 19 – Tempo, Pause, „Nächste Runde“ und Sperre nach 24:00

- **Regeln:** Tempo-Knöpfe Pause, 1×, 2×, 4×, 8× mit sichtbarem Druckzustand. „Nächste Runde“ ist erst ab 24:00 aktiv. Vor 24:00 sind Bauen, Pflanzen, Ernten, Kompost, Hecke, Räumen, Feld räumen und Mittagsruhe-Umschalter gesperrt; die Meldung erklärt den Grund. Das Seitenpanel bleibt beim Takt unangetastet, damit ein Fokus in Auswahlfeldern nicht verloren geht. Die Sonnenbahn hat eine Textbeschreibung für Screenreader; die Uhr wird nicht bei jedem Takt angesagt.
- **Umsetzung:** `index.html` (Sonnenbereich mit `sun-panel`, `sun-track`, `speed-controls`, `sun-hint`; `btn-next-round`), `src/render.js` (`ensureSpeedControls`, `renderSunPanel`, Sperrhinweise in `renderActions` und `renderBuildArea`), `src/app.js` (Taktsteuerung, Sperren, `aria-pressed`, Speichern beim Verlassen), `styles.css` (Sonnenbereich, Tempo-Knöpfe, Fokuszustände).
- **Prüfung:** Im Browser geprüft: bei 390 px kein waagerechter Überlauf (Rasterbreite 375 px), Tempo-Knöpfe 57 × 44 px, „Nächste Runde“ 351 × 48 px, Sonnenbereich 351 px breit; bei 1440 px kein Überlauf, Sonnenbereich 1361 px breit. `aria-pressed` wechselt korrekt (Pause gedrückt bei Pause, 2× beim Start, 8× nach Wahl). „Nächste Runde“ ist gesperrt, solange die Runde läuft, und erst ab 24:00 aktiv. Sprachwechsel auf Deutsch während des Spiels übersetzt Überschrift, Tag, Hinweis, Tempo-Knöpfe und Bahnbeschreibung. Nicht geprüft: echte Touch-Geräte und Screenreader (Punkt 14).

## 20 – Tagesrunde in 10 Sprachen, Anleitungen, Changelog und Prüfung

- **Regeln:** Alle neuen Texte stehen in Englisch und Deutsch sowie in den acht weiteren Sprachdateien mit gleichen Schlüsseln und Platzhaltern. Die Anleitungen in allen zehn Sprachen beschreiben Tagesrunde, Tempo, Sonnenstand und „Nächste Runde“ in Abschnitt 1 und 7, ohne die feste Abschnittsstruktur zu ändern. Changelog und README nennen die neue Funktion. Das Prüfskript kennt die neuen Schlüssel, Platzhalter und Fehlercodes.
- **Umsetzung:** `src/i18n.js`, `locales/{de,fr,es,it,pl,tr,ru,ja,ar}.js`, `docs/manual.{en,de,fr,es,it,pl,tr,ru,ja,ar}.md`, `scripts/check.js`, `CHANGELOG.md`, `README.md`, `BACKLOG.md`.
- **Prüfung:** `node scripts/check.js` prüft Schlüsselgleichheit, Platzhalter, leere Texte, HTML-Schlüssel, Code-Schlüssel und Anleitungen für alle zehn Sprachen: 65 bestanden, 0 fehlgeschlagen. `node --test tests/*.test.js`: 27 bestanden, 0 fehlgeschlagen. Maschinelle Übersetzungen sind weiterhin nicht muttersprachlich geprüft (Punkt 13).

## Browserprüfung Tagesrunde (Punkte 17–20)

Geprüft im Cloud-Browser (Chromium) auf dem lokalen Server über die Vorschau-Adresse, mit gelöschtem Service-Worker-Cache und leerem Speicher. Nicht geprüft: Firefox, Safari, Edge, echte Mobile-Geräte, Screenreader, 200-%-Zoom und die acht weiteren Sprachen im laufenden Browser (nur Deutsch und Englisch). Screenshots in `test-artifacts/` (nicht Teil der Website).

Gefundene und behobene Fehler:

1. `renderSunPanel` brach ab, weil die lokale Variable `setText` die gleichnamige Hilfsfunktion überdeckte. Uhr, Tag, Phase und Tempo-Knöpfe blieben leer. Behoben in `src/render.js` (Variable in `sunsetText` umbenannt), danach Build, Prüfskript, Tests und Browserprüfung erneut bestanden.
2. Die Schraffur für Schatten war nie sichtbar, weil das CSS die Klassen `shade-some` und `shade-heavy` ansprach, das Raster aber `shade-1` und `shade-2` setzt. Behoben in `styles.css`; im Browser mit `getComputedStyle(::after)` und Screenshot bestätigt (Schraffur morgens westlich, nachmittags östlich der Laube).
3. Das Seitenpanel zeigte nach einem Tageswechsel beim Pausieren noch die alte Tageszeit (z. B. „nachts“ um 08:00). Behoben in `src/app.js`: Beim Takt wird das Seitenpanel aktualisiert, solange der Fokus nicht darin liegt; beim Tempowechsel wird es immer aktualisiert. Im Browser bestätigt („Field A1: grass, full sun.“ um 08:00 nach Pause).

## Feinkacheln – Leitidee zu den Punkten 21–24

Der Wunsch war, die spielbaren Kacheln deutlich zu verkleinern: Aus jeder bisherigen 4-m²-Kachel sollen vier 1-m²-Kacheln werden, damit Pflanzen genauer gesetzt werden können. Die Größenverhältnisse der Parzelle (384 m²), der Laube (höchstens 24 m²) und aller Strukturen sollen gleich bleiben.

- **Raster verdoppeln:** Die Parzelle ist jetzt 24 × 16 Kacheln mit je 1 m². Die Spalten heißen A–X, die Reihen 1–16. Jede alte Zelle wird in vier neue Kacheln geteilt.
- **Flächen bleiben:** Lauben sind 4 × 2, 4 × 4 oder 6 × 4 Kacheln (8, 16, 24 m²). Jede Struktur belegt einen Block aus 2 × 2 Kacheln mit einer Ankerkachel oben links; Symbole, Gestaltungspunkte und Erträge zählen einmal pro Struktur.
- **Wirtschaft je Kachel:** Beetkosten (3 € flach, 17,5 € hoch, 2 € räumen), Anbauweisen, Wasserbedarf und Ernteertrag werden geviertelt bzw. auf 1 m² gerechnet und auf zwei Nachkommastellen gerundet. Vier Kacheln zusammen entsprechen in Fläche, Kosten, Wasser und Ertrag der früheren 4-m²-Kachel. Ein Hochbeet bringt 0,25 Gestaltungspunkte je Kachel.
- **Schatten mitziehen:** Die Schattenweiten verdoppeln sich in Kacheln, damit die Schattenflächen in Metern gleich bleiben. Zwei Schattenstufen und die Ertragsverluste von 15 %/35 % bleiben.
- **Alte Stände:** Spielstände im 12 × 8-Raster werden beim Laden automatisch erweitert: jede alte Kachel wird 2 × 2 Kacheln, die Laube verdoppelt ihre Koordinaten und Größe, jede Struktur wird ein 2 × 2-Block. Die Version bleibt 1.
- **Ansicht:** Auf breiten Bildschirmen sind alle 24 Spalten sichtbar; die Kacheln sind kleiner als 44 px und für Maus oder Finger gedacht. Unter 720 px zeigt der Plan vier Teile mit je 6 Spalten (A–F, G–L, M–R, S–X) und 44 × 44 px großen Kacheln. Die Knöpfe für die Bedienung bleiben mindestens 44 × 44 px.

## 21 – Feinraster 24 × 16 in der Kernlogik

- **Regeln:** 24 Spalten × 16 Reihen, 384 Kacheln mit je 1 m². Laube 4 × 2, 4 × 4 oder 6 × 4 Kacheln. Strukturen 2 × 2 Kacheln mit Anker; fehlt ein freies 2 × 2-Quadrat, meldet das Spiel `error.noSpace`. Beetkosten 3 €/17,5 €, Räumen 2 €, Anbauweisen 0,75/2,25/1/1,25/2/2,5/1 €. Wasserbedarf mindestens 0,25 L, Ertrag mindestens 0,25 Einheiten, beide auf zwei Nachkommastellen gerundet. Regeln: 96 von 384 Kacheln (25 %) produktiv, Board-Lob ab 24 produktiven Kacheln, Hochbeet 0,25 Gestaltungspunkte je Kachel. Schattenoffsets verdoppelt. Alte 12 × 8-Stände werden beim Laden erweitert; kaputte Strukturblöcke werden verworfen.
- **Umsetzung:** `src/core.js` (`COLS`, `ROWS`, `CELL_AREA`, `STRUCTURE_SIZE`, `BED_FLAT_COST`, `BED_RAISED_COST`, `BED_CLEAR_COST`, `TILE_DIVISOR`, `lodgeDims`, `isAnchor`, `structureAnchorOf`, `structureCellsAt`, `canPlaceStructure`, `buildStructure`, `clearCell`, `harvest`, `trimHedge`, `waterNeedFor`, `computeYield`, `chargeNoisy`, `designRaw`, `totalCapacity`, `upgradeLegacyState`, `normalizeState`), Exporte für die neuen Konstanten und Hilfsfunktionen.
- **Prüfung:** `node --test tests/*.test.js`: 28 Tests bestanden, darunter angepasste Kosten-, Schatten- und Regelprüfungen sowie neue Tests für 2 × 2-Strukturen, `noSpace`, Räumen über eine Teilkachel und die Erweiterung eines 96-Kachel-Stands. `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen.

## 22 – Oberfläche für 24 × 16 und vier Ansichten

- **Regeln:** Der Gartenplan hat 384 Kacheln. Auf breiten Bildschirmen sind alle 24 Spalten sichtbar; unter 720 px zeigen vier Ansichtsknöpfe (A–F, G–L, M–R, S–X) je 6 Spalten mit mindestens 44 × 44 px großen Kacheln. Laube und Strukturen zeigen ihr Symbol nur auf der Ankerkachel; ein Klick auf eine Struktur-Teilkachel wählt die Ankerkachel. Kosten, Wasseranzeige in der Kulturliste und Fehlermeldungen rechnen je Kachel.
- **Umsetzung:** `src/render.js` (`viewClass`, `cellIcon`, `refreshGameGrid`, `refreshSetupGrid`, `setViewButtons`, Ankerlogik, Kosten aus `Core.BED_FLAT_COST`/`Core.BED_RAISED_COST`, Wasser `crop.water / Core.TILE_DIVISOR`), `src/app.js` (`ui.view`, `ui.setupView`, `switchSetupView`, `switchGameView`, Klick auf Strukturteil wählt Anker, Tastennavigation setzt Ansicht), `index.html` (vier Ansichtsknöpfe je Raster), `styles.css` (24 Spalten, 1-px-Rasterlinien, kleine Kacheln und Badges auf breiten Bildschirmen, vier Ansichten und 44-px-Kacheln unter 720 px).
- **Prüfung:** Im Browser (Chromium) auf dem lokalen Server über die Vorschau-Adresse, Service-Worker-Cache und Speicher geleert. Desktop 1440 px: 384 Kacheln, 24 Spalten, Kachel 37,7 × 37,7 px, kein waagerechter Überlauf, Ansichtsknöpfe ausgeblendet. Mobil 390 px: 96 sichtbare Kacheln je Ansicht, Kachel 53,3 × 53,3 px (Setup 52 × 52 px), vier Ansichtsknöpfe 75 × 54 px, kein Überlauf. Setup-Ansichten M–R und S–X setzen die Laube auf Spalte M bzw. S. Spiel: Beet A5 gebaut, Radieschen gepflanzt (Statusmeldung, Budget 651,25 €), Kompostplatz auf I5 als 2 × 2-Block mit einem Symbol auf der Ankerkachel, Klick auf Teilkachel J6 wählt Anker I5 mit passendem Seitenpanel. Tagesrunde und Nächste Runde weiter funktionsfähig. Screenshots `test-artifacts/20-fine-desktop.png` und `21-fine-mobile.png` (nicht Teil der Website). Nicht geprüft: Firefox, Safari, Edge, echte Mobile-Geräte, Screenreader, 200-%-Zoom und die acht weiteren Sprachen im Browser.

## 23 – Feinkacheln in zehn Sprachen, Anleitungen und Dokumentation

- **Regeln:** Neue und geänderte Texte stehen in Englisch und Deutsch sowie in den acht weiteren Sprachdateien mit gleichen Schlüsseln und Platzhaltern: Raster 24 × 16, Laubengrößen 4 × 2/4 × 4/6 × 4, vier Ansichten A–F/G–L/M–R/S–X, „Teil des Gartens“ als Gruppenbeschriftung und Fehler `error.noSpace`. Die zehn Anleitungen bleiben bei genau acht H2-Abschnitten und beschreiben Feinraster, 1-m²-Kacheln, Preise je Kachel, 2 × 2-Strukturen, 96 von 384 Kacheln, vier Ansichten sowie geänderte Schatten- und Wasserwerte. README, CHANGELOG und BACKLOG sind aktualisiert.
- **Umsetzung:** `src/i18n.js` (354 Schlüssel), `locales/{de,fr,es,it,pl,tr,ru,ja,ar}.js`, `docs/manual.{en,de,fr,es,it,pl,tr,ru,ja,ar}.md`, `scripts/check.js` (Pflichtmerkmal `24 × 16`, Fehlercode `noSpace`), `README.md`, `CHANGELOG.md`, `BACKLOG.md`.
- **Prüfung:** `node scripts/check.js`: 354 Schlüssel je Sprache, Platzhalter, leere Texte, HTML-/Code-Schlüssel, zehn Anleitungen mit je acht Abschnitten und Pflichtmerkmalen sowie Build und Service Worker: 65 bestanden, 0 fehlgeschlagen. Maschinelle Übersetzungen sind weiterhin nicht muttersprachlich geprüft (Punkt 13).

## 24 – Build, Prüfung und Vorschau der Feinkacheln

- **Regeln:** Build bündelt das Browser-JS, schreibt die Cache-Version und lässt die Sprachdateien einzeln. Die Vorschau wird auf der Freebuff-Seite veröffentlicht, die Produktion bleibt unveröffentlicht, die Community erhält keinen Eintrag, kein Release und kein Tag.
- **Umsetzung:** `node scripts/build.js` (Version 1.0.0, `dist/game.min.js` 175144 Bytes, 28 Cache-Dateien), `node scripts/build-site.js` (29 Dateien in `site-dist/`), Veröffentlichung der Vorschauumgebung auf der Freebuff-Seite (Operation `b1c3e5c3-4ba7-4929-b683-2114265886cb`, Request-ID `b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d`, URL `https://parzellen-profi-64qzsj-preview.freebuff.site/`).
- **Prüfung:** `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen. `node --test tests/*.test.js`: 28 bestanden, 0 fehlgeschlagen. Browserprüfung siehe Punkt 22. Nach dem Deploy: Vorschau liefert HTTP 200, das neue Bündel enthält die Ansichts- und Feinkachel-Schlüssel (`garden.view.af`, `BED_FLAT_COST`); die Vorschauumgebung meldet `published=true`; die Produktionsadresse liefert weiter HTTP 404 und die Community hat keinen Eintrag. Offen bleiben die in Punkt 22 genannten nicht geprüften Umgebungen.

## Gartenkreislauf – Leitidee zu den Punkten 25–29

Der Wunsch war, das gesamte ökonomische System eines Kleingartens detailliert abzubilden: Rasen und Blumenwiese säen, Insekten und Vögel anlocken, gemähten Rasen und das ganze Kompostkomplex nutzen, Laub im Herbst sammeln und verwenden, Baumschnitt zu Holz und Häckselgut verarbeiten und beides beim Beetbau einsetzen. Dazu sollte ein Spielekonzept entstehen, das im Git liegt und laufend aktualisiert wird, und daraus abgeleitete Roadmap-Punkte.

- **Konzept zuerst:** `docs/concept.de.md` beschreibt Leitidee, Spielschichten, Ökosystem, Kompostkomplex, Holz, Zahlenübersicht, wirtschaftliche Leitplanken, Roadmap und offene Ideen. Es wird mit jedem Punkt aktualisiert. Die Roadmap-Punkte 25–29 stehen in diesem Backlog.
- **Gründecke statt neuer Bauwerke:** Blumenwiese und Rasen sind eine Eigenschaft freier Gras-Kacheln (`cover`) und kein 2 × 2-Bauwerk. So bleibt die Fläche knapp und die 25-%-Regel spannend. Eine Kachel mit Gründecke muss zuerst geräumt werden, bevor Beet oder Bauwerk darauf entstehen.
- **Tiere als messbare Größe:** Insekten ergeben sich aus blühender Blumenwiese, blühendem Rasen, Blumenbeet und Teich; Vögel aus Insekten und Bäumen. Ab 8 Vögeln halten sie Schnecken fern, je 6 Vögel gibt es einen Gestaltungspunkt (höchstens 4). Keine versteckten Zufallszahlen.
- **Stoffkreislauf mit Zeitpreis:** Laub gibt es nur im Herbst (2 je Baum und Woche), Holz nur im Winter (6 je Baum und Jahr, einmal beschnitten). Kompost fasst 10 Einheiten, Material je 100.
- **Alte Stände bleiben gültig:** `materials` und `garden` sind neue Felder der Version 1; alte Stände werden mit Material 0, ohne Gründecke und mit neu berechneten Tierwerten geladen.

## 25 – Spielekonzept „Kleingartenkreislauf“ und Roadmap

- **Regeln:** Ein Konzeptdokument im Git beschreibt das Spiel als Kreislauf, nennt alle Zahlen, leitet die Roadmap ab und trennt umgesetzte Punkte von offenen Ideen. Es wird bei jedem erledigten Punkt aktualisiert.
- **Umsetzung:** `docs/concept.de.md` (Leitidee, Spielschichten, Ökosystem, Kompostkomplex, Holz und Häckselgut, Zahlenübersicht, wirtschaftliche Leitplanken, Roadmap, offene Ideen, Pflege), Links in `README.md` (Deutsch und Englisch), `CHANGELOG.md` unter Unreleased, Punkte 25–29 in diesem Backlog.
- **Prüfung:** Dokument gelesen und mit `src/core.js` abgeglichen (Kosten, Mengen, Schwellen). `node scripts/check.js`: bestanden.

## 26 – Gründecke und Tiere in der Kernlogik

- **Regeln:** Freie Gras-Kacheln tragen Blumenwiese (1,50 €/Kachel, Woche 10–36) oder Rasen (2 €/Kachel, Woche 10–40). Blumenwiese blüht ab Woche 2 (1 Insekt), Rasen ist ab Woche 2 mähbar (0,50 €, Lärmarbeit) und blüht ab Woche 5 (0,5 Insekt). Mahd gibt 1 Kompost, wenn ein Kompostplatz existiert und das Lager nicht voll ist. Insekten = Wiese 1, Rasenblüte 0,5, Blumenbeet 2, Teich 1,5; Vögel = 0,5 × Insekten + 1,5 × Bäume. Ab 8 Vögeln schützen sie vor Schnecken (`event.snail_birds`); Gestaltung +1 je 6 Vögel, höchstens +4. Beet oder Bauwerk auf einer Kachel mit Gründecke wird mit `error.coverOccupied` abgelehnt; Räumen der Gründecke ist kostenlos. Laubmulch schützt zusätzlich vor Schnecken.
- **Umsetzung:** `src/core.js` (Konstanten `MEADOW_COST`, `LAWN_COST`, `MOW_COST`, `MEADOW_BLOOM_WEEKS`, `LAWN_MOW_WEEKS`, `LAWN_FLOWER_WEEKS`, `SNAIL_BIRDS`, `BIRDS_PER_DESIGN`, `MAX_BIRD_DESIGN`; Felder `cover`, `coverAge`, `leafMulch`; Funktionen `measureGarden`, `sowCover`, `mowLawn`, `clearCover`, `resolveGarden`; Anpassungen an `buildBed`, `buildStructure`, `designRaw`, `randomEvent`, `advanceWeek`, `normalizeState`), Exporte.
- **Prüfung:** `tests/logic.test.js` mit neuen Tests „Gründecke: Blumenwiese lockt Insekten an, Vögel folgen, Rasen mähen gibt Kompost“ und „Gartenkreislauf: Vögel geben Gestaltungspunkte und halten Schnecken fern“ (Schleife über Saatwerte bis zum Schneckenereignis). `node --test tests/*.test.js`: 32 Tests bestanden. `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen.

## 27 – Stoffkreislauf in der Kernlogik

- **Regeln:** Im Herbst (Woche 36–47) verliert jeder Baum 2 Laub je Woche (Lager höchstens 100). 4 Laub geben am Kompostplatz 1 Kompost; 1 Laub deckt ein Beet ab (20 % weniger Wasserbedarf, 5 % mehr Ertrag, Schneckenschutz bis zur Ernte). Bäume werden in Woche 44–52 einmal jährlich beschnitten und geben 6 Holz; 1 Holz wird zu 2 Häckselgut. Beetbau mit eigenem Material: Flachbeet mit 1 Holz 2,25 € (−25 %), Hochbeet mit 1 Holz 10,50 € (−40 %), Hochbeet mit 2 Häcksel 12,25 € (−30 %); Häcksel nur für Hochbeete. Lärmregeln wirken auf den ermäßigten Preis. Alte Stände und kaputte Felder werden beim Laden bereinigt.
- **Umsetzung:** `src/core.js` (Felder `materials`, `garden`, `bedMaterial`, `pruned`; Funktionen `bedBaseCost`, `pruneTree`, `chipWood`, `compostLeaves`, `mulchBed`, `materialsOf`; Anpassungen an `buildBed`, `waterNeedFor`, `computeYield`, `advanceWeek`, `normalizeState`), Exporte.
- **Prüfung:** `tests/logic.test.js` mit „Gartenkreislauf: Laub, Holz, Häckselgut, Mulch und Kompost“ und „Normalisieren ergänzt Material und Gartenkreislauf für alte Stände“ (inklusive kaputter Werte). `node --test tests/*.test.js`: 32 Tests bestanden. `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen.

## 28 – Gartenkreislauf in Oberfläche, zehn Sprachen, Anleitungen und Dokumentation

- **Regeln:** Freie Kacheln zeigen „Blumenwiese säen“, „Rasen säen“ und die Materialauswahl für Beete; Kacheln mit Gründecke zeigen Mähen bzw. Entfernen; Beete zeigen Laubmulch; Bäume zeigen im Winter den Beschnitt. Der Bereich „Gartenkreislauf“ im Seitenpanel zeigt Kompost, Laub, Holz, Häckselgut, Insekten und Vögel und bietet Häckseln und Laub kompostieren an. Alle Texte stehen in zehn Sprachen mit gleichen Schlüsseln und Platzhaltern; die Anleitungen bleiben bei acht H2-Abschnitten und beschreiben den Kreislauf in Abschnitt 3.
- **Umsetzung:** `index.html` (Bereich `cycle-panel`), `src/render.js` (`renderCycle`, `renderActions` mit `ui`, Feldtexte und Infozeilen, Symbole und Klassen für Gründecke und Laubmulch), `src/app.js` (`bedMaterial`, Aktionen `sow-meadow`, `sow-lawn`, `mow`, `clear-cover`, `mulch`, `prune`, `handleCycleAction`, Materialwechsel), `styles.css` (Gründecke, Laubmulch, Kreislaufbereich), `src/i18n.js` und `locales/*.js` (405 Schlüssel je Sprache), `docs/manual.{en,de,fr,es,it,pl,tr,ru,ja,ar}.md`, `scripts/check.js` (neue Platzhalter, Fehlercodes, Ereignis `snail_birds`), `README.md`, `CHANGELOG.md`, `BACKLOG.md`.
- **Prüfung:** `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen (405 Schlüssel je Sprache, Platzhalter, zehn Anleitungen mit je acht Abschnitten). Im Browser (Chromium, 432 × 646 px): Aktionen für A1 zeigen Blumenwiese, Rasen, Materialauswahl und Beetbau; mit „Häckselgut“ ist der Flachbeet-Knopf gesperrt und das Hochbeet kostet 12,25 €. Blumenwiese auf A1 und Rasen auf B1 gesät (Statusmeldungen, Budget 655 → 653,50 €). „Holz häckseln“ meldet „Not enough wood…“, „Laub kompostieren“ meldet „Build a compost place first.“. Nach 14 Tagesrunden bei 8× (Woche 12) zeigt der Kreislaufbereich Insekten 1 und Vögel 0,5. Kompostplatz auf C1 gebaut (2 × 2, ein Symbol auf der Ankerkachel), Rasen B1 gemäht: Status „Lawn on field B1 mown. Grass cuttings give 1 compost unit.“, Kompost 1. Flachbeet auf E1 gebaut. Sprachwechsel Deutsch: „Gartenkreislauf“, „Kompost: 1 · Laub: 0 · Holz: 0 · Häckselgut: 0“, „Insekten: 1 · Vögel: 0,5“. Screenshot `test-artifacts/22-cycle-mobile.png` (nicht Teil der Website). **Gefundener und behobener Fehler:** `renderActions` nutzte `ui.bedMaterial`, ohne `ui` übergeben zu bekommen („ui is not defined“); die Aktionsliste brach nach der Material-Beschriftung ab. Behoben in `src/render.js` (`renderActions(state, idx, ui)`), danach Build, Prüfskript, Tests und Browserprüfung erneut bestanden. Nicht geprüft: Firefox, Safari, Edge, echte Mobilgeräte, Screenreader, 200-%-Zoom und die acht weiteren Sprachen im Browser.

## 29 – Build, Prüfung, Browserprüfung und Vorschau des Gartenkreislaufs

- **Regeln:** Build bündelt das Browser-JS, schreibt die Cache-Version und lässt die Sprachdateien einzeln. Die Vorschau wird auf der Freebuff-Seite veröffentlicht, die Produktion bleibt unveröffentlicht, die Community erhält keinen Eintrag, kein Release und kein Tag.
- **Umsetzung:** `node scripts/build.js` (Version 1.0.0, `dist/game.min.js` 200963 Bytes, 28 Cache-Dateien), `node scripts/build-site.js` (29 Dateien in `site-dist/`), Veröffentlichung der Vorschauumgebung auf der Freebuff-Seite (Operation `503675b7-ff5d-4f15-9582-1c0bc9dbe060`, Request-ID `c7e2a9d4-3f81-4b6e-9a20-5d1f8b3c6e74`, URL `https://parzellen-profi-64qzsj-preview.freebuff.site/`).
- **Prüfung:** `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen. `node --test tests/*.test.js`: 32 Tests bestanden. Browserprüfung siehe Punkt 28. Nach dem Deploy: Vorschau liefert HTTP 200, das neue Bündel enthält die Kreislauf-Schlüssel (`cycle.title`, `handleCycleAction`); die Produktionsadresse liefert weiter HTTP 404, kein Community-Eintrag, kein Release und kein Tag. Offen bleiben die in Punkt 28 genannten nicht geprüften Umgebungen.

## 30 – Medaillen für Ertrag, Ökologie und Autarkie

- **Regeln:** Am Saisonende vergibt der Vorstand drei Medaillen; sie ändern weder Punktzahl noch Preisgeld. „Höchster Ertrag“ braucht 40 von 40 Erntepunkten (Erntewert ab 280). „Ökologischster Garten“ braucht 20 Punkte aus Insekten plus Vögeln am Saisonende. „Autarkie“ braucht 10 von 10 Punkten: Regenwasser 2, eigener Kompost bis 3, Beet mit eigenem Holz 2, Beet mit Häckselgut 1, Laubmulch 1, Laubkompost 1. Das Ergebnis speichert `result.medals` als Liste aus `id`, `value`, `target` und `earned`; die Zähler stehen in `stats` (`mowings`, `compostApplied`, `woodBeds`, `chipBeds`, `mulchedBeds`, `leavesComposted`). Alte Ergebnisstände ohne Medaillen werden beim Laden neu berechnet. Das Ergebnisfenster zeigt alle drei Medaillen mit Wert, Ziel und „Medaille erhalten“ oder „Nicht erreicht“; die Auszeichnung hängt nicht nur an Farbe oder Symbol.
- **Umsetzung:** `src/core.js` (Konstanten `YIELD_MEDAL_TARGET`, `ECO_MEDAL_TARGET`, `AUTARKY_TARGET`, `MEDAL_IDS`; Zähler in `createGame`, `buildBed`, `applyCompost`, `mowLawn`, `mulchBed`, `compostLeaves`; `autarkyRaw`, `computeMedals`, `finishSeason`, `normalizeState`, Exporte), `src/render.js` (`renderResultBody` mit Medaillenliste), `styles.css` (`.result-medals`, `.result-medal`, `.medal-icon`, `.medal-earned`, `.medal-missed`), `src/i18n.js` und `locales/*.js` (412 Schlüssel je Sprache), `docs/manual.{en,de,fr,es,it,pl,tr,ru,ja,ar}.md` (Medaillen-Absatz in Abschnitt 7), `docs/concept.de.md` (Abschnitt 6.1, Roadmap 30), `scripts/check.js` (Platzhalter `value`, `target`; dynamische Medaillen-Schlüssel), `tests/logic.test.js` (Medaillen-Test), `README.md`, `CHANGELOG.md`, `BACKLOG.md`.
- **Prüfung:** `node scripts/build.js` (Version 1.0.0, `dist/game.min.js` 205199 Bytes, 28 Cache-Dateien), `node scripts/check.js`: 65 bestanden, 0 fehlgeschlagen (412 Schlüssel je Sprache, neue Platzhalter `value` und `target`, zehn Anleitungen mit je acht Abschnitten), `node --test tests/*.test.js`: 33 Tests bestanden (neuer Medaillen-Test: leere Saison ohne Medaillen, nur Ertrag bei Erntewert 280, Zähler durch echte Aktionen, alle drei Medaillen bei Regenwasser, 3 × Kompost, Holz-, Häcksel- und Mulchbeet, Laubkompost, 12 Wiesenkacheln und 2 Bäumen, alter Ergebnisstand ohne `medals` wird beim Laden ergänzt). Browserprüfung (Chromium, 432 × 646 px): importierter Saisonendstand zeigt im Ergebnisfenster „Medals“ mit drei Zeilen („Most yield: 40 of 40 points – Medal earned“, „Most ecological garden: 21 of 20 points – Medal earned“, „Self-sufficiency: 10 of 10 points – Medal earned“), Symbol `aria-hidden`. **Gefundener und behobener Fehler:** Das Ergebnisfenster zeigte „Club rules: NaN of 20“, weil `renderResultBody` `result.rules` statt `result.compliance` las; behoben in `src/render.js`. Weitere Browserprüfung auf der veröffentlichten Vorschau (Chromium, 432 × 646 px): deutscher Endstand zeigt „Medaillen“ mit „Höchster Ertrag: 40 von 40 Punkten – Medaille erhalten“, „Ökologischster Garten: 21 von 20 Punkten – Medaille erhalten“ und „Autarkie: 10 von 10 Punkten – Medaille erhalten“; „Vereinsregeln: 12 von 20“ (kein NaN mehr). Englischer Endstand ohne Leistung zeigt alle drei Zeilen mit „Not reached“ (Klasse `medal-missed`); alter Ergebnisstand ohne `medals` zeigt nach dem Import wieder alle drei Medaillen als erhalten. Keine Seitenfehler. Screenshots `test-artifacts/23-medals-all-de-mobile.png` und `test-artifacts/24-medals-none-mobile.png` (nicht Teil der Website). `node scripts/build-site.js` (29 Dateien in `site-dist/`), Veröffentlichung der Vorschauumgebung auf der Freebuff-Seite (Operation `caac00a7-96be-4982-8a2d-cea196b06dfd`, Request-ID `b3d9a1e6-7c42-4f58-9e1d-2a6f0c8b5d31`, URL `https://parzellen-profi-64qzsj-preview.freebuff.site/`). Nach dem Deploy: Vorschau HTTP 200, Bündel 205199 Bytes enthält die Medaillen-Schlüssel (`result.medal`, `computeMedals`, `Most ecological`); Produktion liefert weiter HTTP 404, kein Community-Eintrag, kein Release, kein Tag. Nicht geprüft: Firefox, Safari, Edge, echte Mobilgeräte, Screenreader, 200-%-Zoom und die acht weiteren Sprachen im Browser.
