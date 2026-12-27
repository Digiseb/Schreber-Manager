# Parzellen-Profi (Schreber-Manager)

Parzellen-Profi ist eine eigenständige Kleingarten-Simulation für den Browser. Du übernimmst eine verwilderte Parzelle, baust Beete, Laube und Strukturen, achtest auf Schatten, Wasser, Fruchtfolge und Vereinsregeln und stellst dich am Saisonende dem Gartenwettbewerb. Das Spiel läuft als reine HTML5/CSS/JavaScript-PWA ohne Backend, ohne Konto und ohne Fremdquellen.

**Deutsch** · [English](#english)

- Aktuelle Version: `1.0.0` (siehe [VERSION](VERSION))
- Lizenz: GPL-3.0-only (siehe [LICENSE](LICENSE))
- Anleitung: [Deutsch](docs/manual.de.md) · [English](docs/manual.en.md) · [Français](docs/manual.fr.md) · [Español](docs/manual.es.md) · [Italiano](docs/manual.it.md) · [Polski](docs/manual.pl.md) · [Türkçe](docs/manual.tr.md) · [Русский](docs/manual.ru.md) · [日本語](docs/manual.ja.md) · [العربية](docs/manual.ar.md)
- Spielekonzept: [Deutsch](docs/concept.de.md) (Grundlage der Roadmap, wird mit jedem Punkt aktualisiert)
- Arbeitsliste: [BACKLOG.md](BACKLOG.md) · Änderungen: [CHANGELOG.md](CHANGELOG.md)

---

## Deutsch

### Spielidee

Der Spieler übernimmt eine verwilderte Kleingarten-Parzelle, baut Obst und Gemüse an, hält die strengen Regeln der Kleingartenordnung nach BKleingG und des Vereins ein – Regelbrüche sind im Spiel nicht wählbar – und versucht, beim jährlichen Gartenwettbewerb den Vereinsvorstand zu überzeugen.

### Funktionen

- **Parzelle und Laube:** 24 × 16 Kacheln mit je 1 m² (384 m²). Jede frühere 4-m²-Fläche ist in vier Kacheln geteilt, die Größenverhältnisse bleiben. Die Laube ist klein (4 × 2 Kacheln, 8 m²), mittel (4 × 4, 16 m²) oder groß (6 × 4, 24 m²), drehbar und wird am Anfang gesetzt. Sie bleibt in der Saison stehen.
- **Feinkacheln:** Strukturen belegen 2 × 2 Kacheln. Beetkosten, Anbauweisen, Wasserbedarf und Erträge rechnen je Kachel (1 m²); die Rasteransicht zeigt auf schmalen Bildschirmen vier Teile A–F, G–L, M–R und S–X, auf breiten alle 24 Spalten. Alte Spielstände mit 12 × 8-Feldern werden beim Laden auf das feine Raster erweitert.
- **Jahreszeiten und Wochen:** Saison von Woche 10 bis 52; Frühling 10–21, Sommer 22–35, Herbst 36–47, Winter 48–52 (43 Spielwochen). Jede Woche hat sieben Tagesrunden.
- **Tagesrunde:** Die Uhr zeigt Stunden und Minuten und läuft von 8:00 bis 24:00 Uhr. Das Tempo ist 1, 5, 15 oder 60 Spielminuten pro realer Sekunde und lässt sich pausieren: langsamste Stufe 1 Sekunde = 1 Spielminute (ein Tag dauert 24 Minuten), schnellste Stufe 1 Sekunde = 1 Spielstunde (ein Tag dauert 24 Sekunden). Standard sind 15 Spielminuten pro Sekunde. Um 24:00 stoppt die Runde; „Nächste Runde“ startet den nächsten Tag, nach Tag 7 die nächste Woche. Sonnenaufgang, Lichtphasen und der wandernde Schatten von Laube und Bäumen werden auf dem Gartenplan dargestellt.
- **Direkte Feldauswahl:** Ein Klick oder Tipp auf ein Feld zeigt alle in diesem Moment möglichen Aktionen als direkte Knöpfe – abhängig vom Feld, der Jahreszeit und der Tageszeit, zum Beispiel Rasen mähen, ein Hochbeet oder Gewächshaus bauen oder eine Pflanze einsetzen. Erst die Pflanze, dann die Anbauweise. Verbotene oder gerade nicht mögliche Aktionen erscheinen nicht.
- **Gartenkreislauf:** Auf freiem Gras wachsen Blumenwiese (1,50 € je Kachel) und Rasen (2 € je Kachel). Blumenwiese und blühender Rasen locken Insekten an, Insekten und Bäume locken Vögel an. Vögel halten ab 8 Vögeln Schnecken fern und geben bis zu 4 Gestaltungspunkte. Gemähter Rasen gibt Kompost. Im Herbst liefern Bäume Laub für Beetmulch oder Kompost; im Winter liefert Baumschnitt Holz, das Beetbau verbilligt oder zu Häckselgut für Hochbeete wird. Das Spielekonzept steht in [docs/concept.de.md](docs/concept.de.md).
- **Medaillen:** Am Saisonende gibt es bis zu drei Medaillen: „Höchster Ertrag“ (40 von 40 Erntepunkten), „Ökologischster Garten“ (20 Punkte aus Insekten und Vögeln) und „Autarkie“ (10 von 10 Punkten aus Regenwasser, eigenem Kompost, Beet mit eigenem Holz, Beet mit Häckselgut, Laubmulch und Laubkompost). Das Ergebnisfenster zeigt Wert, Ziel und „Medaille erhalten“ oder „Nicht erreicht“. Medaillen ändern weder Punktzahl noch Preisgeld.
- **Saatgut und Statistik:** Jede Ernte liefert 2 Saatgut derselben Kultur (höchstens 20 je Kultur). Mit eigenem Saatgut zahlst du beim Anbau nur die Arbeitskosten, z. B. 0,35 € statt 0,75 € bei Direktsaat. Der Gartenkreislauf zeigt Saatgut je Kultur mit Saisonhinweis und die Lagergrenzen; der Bereich Statistik zeigt Ernten, Saatgut, Kompost, Mahden, Laubkompost, Beete aus eigenem Material und Wasserverbrauch. Das Ergebnisfenster zeigt die Saisonbilanz.
- **Pflanzenzustand auf dem Feld:** Jede Beetkachel zeichnet die Pflanze von oben als Steckling, wachsende Pflanze, Fruchtansatz, wachsende Frucht, erntereif oder vertrocknet; die Fruchtfarbe folgt der Kultur. Ein kleines Wasserzeichen nennt den Wasserbedarf pro Woche. Ein oranges Ausrufezeichen warnt vor fehlenden Nährstoffen, Schatten oder niedriger Gesundheit, ein rotes Ausrufezeichen markiert ein echtes Problem wie Wassermangel, schwere Schäden oder eine vertrocknete Pflanze. Vertrocknete Pflanzen bleiben bis zum Räumen auf dem Beet. Die Feldinfo erklärt jede Meldung in Worten.
- **15 Kulturen** mit eigenen Anbauzeitfenstern, Wachstumsdauern, Wasserbedarf, Lichtanspruch, Ertrag und Fruchtfolge-Effekten.
- **7 Anbauweisen:** Direktsaat, Vorzucht, Reihensaat, Mischkultur, Mulchen, Quadratmeterbeet und Gründüngung. Dazu Flach- und Hochbeet, Kompost, Fruchtfolge und Bodenfruchtbarkeit.
- **Schatten:** Die Sonne steht im Südwesten. Laube und Bäume werfen Schatten nach Norden und Osten. Sonnenliebende Kulturen verlieren 15 % (leichter Schatten) oder 35 % (starker Schatten) Ertrag.
- **Wetter und Wasser:** sechs Wetterlagen (sonnig, bewölkt, Regen, Hitzewelle, Sturm, Trockenphase). Wasseranschluss mit Grundgebühr und Verbrauchskosten oder Regenwasser mit Regentonne (300 L, nur direkt am Regenabfluss an der Laubenecke) und Tank (1000 L, überall auf freier Wiese); Regensammlung über die Laubendachfläche.
- **Strukturen:** Obst- und Schattenbäume, Hecke (1,2 m), Gewächshaus (nur eines), Bank, Blumenbeet, Kompostplatz, Teich, Regentonne und Wassertank.
- **Vereinsregeln und BKleingG:** § 1, § 3 und § 5 BKleingG als Grundlage; Mindestanbaufläche ein Drittel (128 von 384 Feldern, 33,3 %), Hecken höchstens 1,2 m, Mittagsruhe 13–15 Uhr und Nachtruhe 20–8 Uhr (Lärmarbeiten nur 8–13 und 15–20 Uhr), ein Gewächshaus, Vorstandskontrollen und Gunstpunkte als Vereinsregeln. Das Spiel setzt die Regeln durch: Regelbrüche sind nicht wählbar. Das BKleingG selbst nennt keine Prozentzahl; für die Anbaufläche gilt § 1 BKleingG in der Auslegung des BGH (Urteil vom 17. Juni 2004, III ZR 281/03): In der Regel muss wenigstens ein Drittel der Fläche dem Anbau von Gartenerzeugnissen für den Eigenbedarf dienen. Ein Gewächshaus lässt Beete direkt daneben 2 Wochen früher oder später anbauen und 8 % schneller wachsen.
- **Wettbewerb:** Nach Woche 52 bewerten Ertrag (40), Gestaltung (20), Pflege (20) und Regeln (20) die Parzelle. Drei KI-Mitbewerber treten an; die Preise sind 120 €, 60 € und 30 €.
- **Zufallsereignisse:** Nachbarn, Vorstandskontrollen, Schnecken, Stürme und weitere Ereignisse werden im Wochenbericht erklärt.
- **Spielstände:** Autosave im Browser, bis zu 5 benannte Stände, JSON-Export und -Import mit Strukturprüfung, klaren Fehlermeldungen und Migration alter Stände.
- **PWA:** Manifest, Service Worker, erzeugte Icons und Offline-Cache für die wichtigsten Dateien.
- **Barrierefreiheit:** Tastaturbedienung, sichtbarer Fokus, Sprunglink, Landmarken, höflicher Live-Bereich, Textbeschreibungen für jedes Feld, 44 × 44 px Touch-Ziele, Unterstützung für reduzierte Bewegung und RTL.
- **10 Sprachen:** Englisch (Grundsprache), Deutsch, Französisch, Spanisch, Italienisch, Polnisch, Türkisch, Russisch, Japanisch und Arabisch.

Die vollständigen Spielregeln stehen in der [Anleitung](docs/manual.de.md).

### Schnellstart

Voraussetzungen: Node.js (empfohlen: 22 oder neuer) und ein aktueller Browser. Es gibt keine Abhängigkeiten und kein `npm install`.

```sh
# Lokalen Server starten (Port 3000, Host 0.0.0.0)
node server.js
# Im Browser öffnen: http://localhost:3000
```

Andere Ports gehen über `PORT=8080 node server.js`.

Das Spiel läuft auch als reine statische Website. Dafür den Projektordner mit einem beliebigen statischen Server ausliefern. Für den Betrieb werden nur diese Dateien benötigt:

`index.html`, `styles.css`, `dist/game.min.js`, `locales/`, `docs/`, `icons/`, `manifest.webmanifest`, `sw.js`.

Der Service Worker und die Installierbarkeit als PWA brauchen HTTPS (localhost gilt als Ausnahme).

### Aufbau des Projekts

```text
index.html                 Semantisches Grundgerüst, alle sichtbaren Texte über Sprachschlüssel
styles.css                 Zentrales Design mit CSS-Variablen, responsive, RTL, reduzierte Bewegung
server.js                  Lokaler statischer Server mit Schutz-Kopfzeilen (nur Node-Bordmodule)
manifest.webmanifest       PWA-Manifest
sw.js                      Erzeugter Service Worker (nicht direkt bearbeiten)
dist/game.min.js           Erzeugtes Browser-Bündel (nicht direkt bearbeiten)
src/core.js                Reine Spiellogik ohne DOM: Kulturen, Anbauweisen, Regeln, Scoring
src/storage.js             Speicher, Validierung, JSON-Export/Import, Migration
src/i18n.js                Sprachmodul: englischer Grundtext, Laden, Rückfall, Pluralformen
src/render.js              Zeichnen der Oberfläche ohne Spiellogik
src/app.js                 Start, Ablauf, Eingabe, Dialoge, Autosave, Sprache
src/sw.template.js         Vorlage für den Service Worker
locales/<code>.js          Übersetzungen (de, fr, es, it, pl, tr, ru, ja, ar)
docs/manual.<code>.md      Anleitungen in 10 Sprachen mit gleicher Abschnittsstruktur
docs/concept.de.md         Spielekonzept „Kleingartenkreislauf“ und Grundlage der Roadmap
scripts/build.js           Build: Bündeln, Minimieren, Service Worker erzeugen
scripts/check.js           Prüfskript ohne Zusatzpakete
scripts/gen-icons.js       Erzeugt die PWA-Icons ohne Handarbeit
tests/                     Node-Tests für Logik, Speicher und Server
icons/                     Erzeugte PNG-Icons
.github/workflows/check.yml GitHub-Action für Prüfung und Tests
VERSION                    Aktuelle Version (Semantische Versionierung)
CHANGELOG.md               Änderungen, Abschnitt Unreleased und Release-Abschnitte
BACKLOG.md                 Arbeitsliste mit Regeln, Umsetzung und Prüfung je Punkt
LICENSE                    Vollständiger Text der GNU GPL v3
```

### Entwicklung

- Kein Framework, keine externen Pakete, keine Schriften, Bilder oder CDs von außen. Icons sind Inline-SVG oder System-Emojis.
- Die Spiellogik in `src/core.js` und der Speicher in `src/storage.js` kommen ohne DOM aus und laufen auch in Node.
- Alle sichtbaren Texte stehen im englischen Grundpaket in `src/i18n.js` und in den Übersetzungsdateien unter `locales/`. Neue Schlüssel müssen in allen zehn Sprachen ergänzt werden, sonst schlägt `node scripts/check.js` fehl.
- Platzhalter wie `{cost}`, `{count}` oder `{name}` müssen in allen Sprachen gleich heißen. Zahlen mit Einheiten nutzen `Intl.PluralRules`.
- Nach jeder Änderung an `src/`, `locales/` oder `docs/` den Build ausführen:

```sh
node scripts/build.js       # schreibt dist/game.min.js und sw.js
node scripts/gen-icons.js   # nur nötig, wenn sich die Icons ändern sollen
```

- `dist/game.min.js` und `sw.js` sind erzeugte Dateien. Direkte Änderungen gehen beim nächsten Build verloren.
- Die Cache-Version im Service Worker kommt aus `VERSION`. Solange die Version nicht steigt, kann ein alter Cache noch alte Dateien liefern; beim Release steigt die Version und setzt den Cache zurück.
- Neue Anleitungen oder Sprachen werden zentral in `scripts/build.js`, `src/i18n.js` und im Prüfskript gepflegt.

### Prüfung

```sh
node scripts/check.js            # vollständiges Prüfskript, Exitcode 1 bei Fehlern
node --test tests/*.test.js      # Node-Tests (Logik, Speicher, Server)
```

Das Prüfskript prüft unter anderem:

- Syntax aller JavaScript-Dateien,
- gleiche Schlüssel und Platzhalter sowie keine leeren Texte in allen Sprachpaketen,
- dass alle sichtbaren Texte aus HTML und Code im englischen Paket stehen,
- Struktur und Pflichtmerkmale aller zehn Anleitungen,
- übereinstimmende Versionsnummern,
- den Build-Ausgabestand und den Service Worker (Antwort, Cache-Version, Precache-Liste),
- das Sprachmodul in einem nachgebauten Browser: Laden nur der gewählten Sprache, Laden nur der neuen Sprache beim Wechsel, Rückfall auf Englisch bei Fehlern,
- Lizenzköpfe und Schutz-Kopfzeilen des Servers.

Die Node-Tests decken Kernlogik (Anbau, Wasser, Schatten, Regeln, Scoring, Migration), Speicherung (Limit, Export/Import, ungültige Daten, Namensersetzung) und den Server (Whitelist, Kopfzeilen, Pfadausbrüche) ab.

Die GitHub-Action `.github/workflows/check.yml` führt bei jedem Push und Pull Request `node scripts/check.js` und `node --test tests/*.test.js` mit Node 22 aus.

Vor einem Release zusätzlich im echten Browser prüfen: Start und Setup, Beet anlegen und anbauen, Wochen abschließen, ernten, Speichern/Exportieren/Importieren, Sprachwechsel inklusive Arabisch (RTL), Tastatur und Screenreader, 320–1440 px Breite, 200 % Zoom, reduzierte Bewegung und Offline-Modus.

### Veröffentlichung

Die Anwendung ist eine statische Website. Empfohlen ist HTTPS, damit Service Worker und Installation funktionieren.

- Alle Dateien aus dem Projektstamm ausliefern; `server.js`, `scripts/`, `src/`, `tests/` und `.github/` müssen nicht öffentlich sein (der lokale Server blockiert sie).
- `sw.js` mit `Cache-Control: no-cache` ausliefern, damit neue Versionen ankommen.
- Richtige Medientypen setzen: JavaScript als `text/javascript`, Manifest als `application/manifest+json`, Icons als `image/png`.
- Die Schutz-Kopfzeilen aus `server.js` als Vorlage nutzen: Content-Security-Policy ohne Fremdquellen und ohne `unsafe-inline`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
- GitHub Pages: Im Repository `Digiseb/Schreber-Manager` den Branch `main` mit Ordner `/ (root)` veröffentlichen. `dist/game.min.js` und `sw.js` müssen vorher gebaut und eingecheckt sein.

### Versionierung und Release

- `VERSION` enthält die Version nach Semantischer Versionierung (`MAJOR.MINOR.PATCH`).
- Neue Änderungen kommen unter `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md).
- Ein Release nur auf ausdrückliche Ansage: Version in `VERSION` und im Meta-Tag `app-version` in `index.html` erhöhen, Changelog-Abschnitt mit Datum anlegen, `node scripts/build.js` ausführen, Prüfskript und Tests laufen lassen, auf `main` veröffentlichen, Tag setzen und ein GitHub-Release anlegen.
- Bestehende Releases und Tags werden nicht gelöscht.

### Datenschutz

- Spielstände und Einstellungen bleiben im Browser. Gespeichert werden nur diese localStorage-Schlüssel: `pp.current.v1` (Autosave), `pp.saves.v1` (bis zu 5 benannte Stände) und `pp.lang.v1` (gewählte Sprache).
- Es gibt keine Konten, keine E-Mail-Adressen, keine Passwörter, keinen Online-Mehrspieler-Modus und keine Synchronisierung.
- Keine Analytics, keine Werbung, keine Tracker, keine Cookies, keine fremden Schriften, Bilder oder CDs. Das Spiel lädt nur Dateien der eigenen Website.
- JSON-Export und -Import laufen vollständig lokal. Der Export enthält den aktuellen Stand; importierte Dateien werden vor dem Laden geprüft und bei Fehlern abgelehnt.
- Der lokale Server schreibt keine Zugriffsprotokolle. Beim Hosten können Plattform-Protokolle anfallen; das liegt außerhalb des Spiels.
- Wer den Browser-Speicher löscht, verliert die lokalen Stände. Vorher exportieren.

### Barrierefreiheit

Das Spiel orientiert sich an WCAG 2.2 Stufe AA, soweit das für ein Spiel möglich ist:

- Alle Funktionen sind mit Tastatur bedienbar. Der Sprunglink führt direkt zum Hauptinhalt; die Fokus-Reihenfolge ist logisch und der Fokus deutlich sichtbar.
- Der Gartenplan ist ein Raster aus echten Knöpfen, keine Zeichenfläche. Pfeiltasten bewegen den Fokus, Pos1/Ende springen an den Spaltenrand, Eingabe oder Leertaste wählt das Feld. In RTL-Sprachen folgen die Pfeile der Schreibrichtung.
- Jedes Feld hat eine vollständige Textbeschreibung für Screenreader. Ergebnisse, Fehler, Wochenberichte und das Saisonende werden über einen höflichen Live-Bereich angesagt.
- Informationen hängen nicht nur an Farbe: Symbole, Schraffur und Text beschreiben Schatten, Zustände und Ereignisse.
- Touch-Ziele sind mindestens 44 × 44 px. Unter 720 px wird der Plan in vier Teile (A–F, G–L, M–R und S–X) mit Kacheln von mindestens 44 × 44 px geteilt. Auf breiten Bildschirmen sind die Kacheln kleiner und für Maus oder Finger gedacht.
- Das Layout funktioniert ab 320 px Breite ohne waagerechtes Scrollen und ist auf 200 % Zoom ausgelegt.
- `prefers-reduced-motion` schaltet Animationen und weiches Scrollen ab; `forced-colors` wird berücksichtigt.
- Die Sprache der Seite (`lang`) und die Schreibrichtung (`dir`) werden bei jedem Sprachwechsel gesetzt; Arabisch wird von rechts nach links gespiegelt.
- Formularfehler werden als Text gemeldet und dem Formular zugeordnet.

### Sprachen und Übersetzungen

Englisch ist Grundsprache und Schlüssel. Jede weitere Sprache liegt in einer eigenen Datei unter `locales/` und wird nur bei Bedarf geladen. Fehlt eine Datei oder schlägt das Laden fehl, läuft das Spiel ohne Fehlermeldung auf Englisch weiter. Die Sprachwahl steht auf dem Startbildschirm und im Spiel zur Verfügung und zeigt jede Sprache in ihrer eigenen Schrift.

Englisch und Deutsch wurden im Projekt gepflegt. Die Übersetzungen für Französisch, Spanisch, Italienisch, Polnisch, Türkisch, Russisch, Japanisch und Arabisch sind maschinell erstellt. **Muttersprachler sollten diese Übersetzungen prüfen**, bevor das Spiel breit veröffentlicht wird.

### Lizenz und Urheberrecht

- Lizenz: **GPL-3.0-only** (GNU General Public License, Version 3). Der vollständige Text steht in [LICENSE](LICENSE).
- Urheberrecht: © 2026 Parzellen-Profi Contributors.
- Jede Quelldatei trägt einen kurzen Kopf mit Zweck, Rechteinhaber und SPDX-Kennung. Die Oberfläche zeigt Urheberrecht, Lizenz und Version im Fußbereich.
- Fremde Inhalte wurden nicht übernommen: keine Musik, keine fremden Bilder, keine fremden Schriften, keine fremden Namen. Icons sind eigene Inline-SVGs oder werden über die Systemschrift des Betriebssystems als Emoji dargestellt.
- Wer das Spiel oder geänderte Fassungen weitergibt oder öffentlich betreibt, muss die GPL-Bedingungen einhalten, insbesondere den Quellcode unter derselben Lizenz verfügbar machen.
- Das Spiel ist eine Simulation und ersetzt keine Rechtsberatung. Für einen echten Garten gelten Gesetz, Pachtvertrag und örtliche Vereinssatzung.

### Transparenz

Das Spiel ist vom Menschen in Auftrag gegeben und kuratiert. Der Code und die Texte wurden mit einem KI-Agenten erstellt: **Buffy, dem Coding-Agenten von Freebuff** (Freebuff Coding Agent). Die genaue Kennung des zugrunde liegenden Sprachmodells wird von Freebuff verwaltet und ist im Projekt nicht festgelegt. Die Rechenleistung kam aus der Cloud-Sandbox von Freebuff. **Vielen Dank an Freebuff für die Bereitstellung der Rechenleistung und der Werkzeuge.**

Die maschinellen Übersetzungen sollten von Muttersprachlern geprüft werden. Die inhaltliche Verantwortung für die veröffentlichte Fassung liegt beim Menschen, der das Projekt in Auftrag gibt und kuratiert.

### GitHub-Repository

Repository: <https://github.com/Digiseb/Schreber-Manager>

Vorgesehene Metadaten für das Repository:

- **Beschreibung (DE):** Parzellen-Profi – Kleingarten-Simulation als Browser-PWA mit Jahreszeiten, Wetter, Wasser, Anbauweisen und BKleingG-Regeln.
- **Beschreibung (EN):** Parzellen-Profi – allotment garden simulation as a browser PWA with seasons, weather, water, growing methods and German allotment law rules.
- **Homepage:** `https://digiseb.github.io/Schreber-Manager/` (sobald GitHub Pages aktiviert ist)
- **Themen (Topics):** `allotment-garden`, `kleingarten`, `schrebergarten`, `gardening`, `simulation-game`, `browser-game`, `pwa`, `html5`, `javascript`, `i18n`, `gpl-3-0`

---

## English

### Game idea

The player takes over a neglected allotment plot, grows fruit and vegetables, follows the strict rules of the German allotment garden law (BKleingG) and the club – breaking rules is not an option in the game – and tries to convince the club board at the annual garden competition.

### Features

- **Plot and lodge:** A 24 × 16 grid of 1 m² tiles (384 m²). Each former 4 m² field is split into four tiles and the size relations stay the same. The lodge is small (4 × 2 tiles, 8 m²), medium (4 × 4, 16 m²) or large (6 × 4, 24 m²), can be rotated and is placed at the start. It stays for the season.
- **Garden cycle:** Free grass carries a flower meadow (€1.50 per tile) or a lawn (€2 per tile). Flower meadow and flowering lawn feed insects; insects and trees attract birds. From 8 birds on they keep slugs away and they give up to 4 design points. Mown grass gives compost. In autumn trees drop leaves for leaf mulch or compost; in winter pruning gives wood that lowers the price of beds or becomes wood chips for raised beds. The game concept is in [docs/concept.de.md](docs/concept.de.md) (German).
- **Medals:** At the end of the season up to three medals are awarded: Most yield (40 of 40 harvest points), Most ecological garden (20 points from insects and birds) and Self-sufficiency (10 of 10 points from rainwater, own compost, a bed with own wood, a bed with wood chips, leaf mulch and compost from leaves). The result window shows value, target and “Medal earned” or “Not reached”. Medals do not change the score or the prize money.
- **Seeds and statistics:** Each harvest gives 2 seeds of the same crop (at most 20 per crop). With own seed you pay only the work when planting, e.g. €0.35 instead of €0.75 for direct sowing. The garden cycle shows seeds per crop with a season note and the storage limits; the statistics area shows harvests, seeds, compost, mowings, leaf compost, beds from own material and water use. The result window shows the season balance.
- **Fine tiles:** Structures take 2 × 2 tiles. Bed costs, growing methods, water need and yields are calculated per tile (1 m²). On narrow screens the plan shows four parts A–F, G–L, M–R and S–X; on wide screens all 24 columns are visible. Old saves with 12 × 8 fields are expanded to the fine grid when loaded.
- **Seasons and weeks:** The season runs from week 10 to week 52; spring 10–21, summer 22–35, autumn 36–47, winter 48–52 (43 game weeks). Each week has seven day rounds.
- **Day round:** The clock shows hours and minutes and runs from 8:00 to 24:00. The speed is 1, 5, 15 or 60 game minutes per real second and can be paused: slowest 1 second = 1 game minute (a day lasts 24 minutes), fastest 1 second = 1 game hour (a day lasts 24 seconds). The default is 15 game minutes per second. At 24:00 the round stops; "Next round" starts the next day, and after day 7 the next week. Sunrise, light phases and the moving shadows of the lodge and trees are shown on the garden plan.
- **Direct field selection:** A click or tap on a field shows every action that is possible there at this moment as direct buttons – depending on the field, the season and the time of day, for example mow the lawn, build a raised bed or a greenhouse, or plant a crop. First the crop, then the growing method. Actions that are forbidden or not possible right now do not appear.
- **Plant state on the field:** Every bed tile draws the plant from above as a seedling, growing plant, first fruit, growing fruit, ripe or withered; fruit colour follows the crop. A small water sign shows the weekly water need. An orange exclamation mark warns of missing nutrients, shade or low health; a red exclamation mark marks a real problem such as water shortage, severe damage or a withered plant. Withered plants stay on the bed until you clear it. The field info explains every alert in words.
- **15 crops** with their own sowing windows, growth times, water needs, light needs, yields and crop-rotation effects.
- **7 growing methods:** direct sowing, seedlings, row sowing, mixed culture, mulching, square-foot bed and green manure. Plus flat and raised beds, compost, crop rotation and soil fertility.
- **Shade:** The sun is in the south-west. Lodge and trees cast shade to the north and east. Sun-loving crops lose 15 % (light shade) or 35 % (deep shade) of their yield.
- **Weather and water:** six weather types (sunny, cloudy, rain, heatwave, storm, dry spell). Tap water with a base fee and usage cost, or rainwater with a rain barrel (300 L, only directly at the downpipe at the lodge corner) and a tank (1000 L, anywhere on free grass); rain is collected from the lodge roof.
- **Structures:** fruit and shade trees, hedge (1.2 m), greenhouse (only one), bench, flower bed, compost place, pond, rain barrel and water tank.
- **Club rules and BKleingG:** Sections 1, 3 and 5 of the German Allotment Gardens Act (BKleingG) as the legal basis; minimum growing area one third (128 of 384 fields, 33.3 %), hedges at most 1.2 m, midday quiet from 13 to 15 and night rest from 20 to 8 (noisy work only 8–13 and 15–20), one greenhouse, board inspections and goodwill points as club rules. The game enforces the rules: breaking them is not an option. The BKleingG itself names no percentage; for the growing area, section 1 BKleingG applies as interpreted by the Federal Court of Justice (ruling of 17 June 2004, III ZR 281/03): as a rule, at least one third of the area must be used to grow garden produce for your own needs. A greenhouse lets beds directly next to it be planted 2 weeks earlier or later and grow 8 % faster.
- **Competition:** After week 52, yield (40), design (20), care (20) and rules (20) score the plot. Three computer competitors take part; prizes are €120, €60 and €30.
- **Random events:** neighbours, board inspections, slugs, storms and more, explained in the weekly report.
- **Saves:** autosave in the browser, up to 5 named saves, JSON export and import with structure checks, clear error messages and migration of old saves.
- **PWA:** manifest, service worker, generated icons and offline cache for the main files.
- **Accessibility:** keyboard control, visible focus, skip link, landmarks, polite live region, text descriptions for every field, 44 × 44 px touch targets, reduced-motion support and RTL.
- **10 languages:** English (base language), German, French, Spanish, Italian, Polish, Turkish, Russian, Japanese and Arabic.

The complete rules are in the [manual](docs/manual.en.md).

### Quick start

Requires Node.js (recommended: 22 or newer) and a current browser. There are no dependencies and no `npm install`.

```sh
# Start the local server (port 3000, host 0.0.0.0)
node server.js
# Open in the browser: http://localhost:3000
```

Use another port with `PORT=8080 node server.js`.

The game also runs as a pure static website. Serve the project folder with any static server. These files are needed at runtime:

`index.html`, `styles.css`, `dist/game.min.js`, `locales/`, `docs/`, `icons/`, `manifest.webmanifest`, `sw.js`.

The service worker and PWA installation need HTTPS (localhost is treated as secure).

### Project structure

```text
index.html                 Semantic page skeleton; all visible texts come from language keys
styles.css                 Central design with CSS variables, responsive, RTL, reduced motion
server.js                  Local static server with security headers (Node built-ins only)
manifest.webmanifest       PWA manifest
sw.js                      Generated service worker (do not edit directly)
dist/game.min.js           Generated browser bundle (do not edit directly)
src/core.js                Pure game logic without DOM: crops, methods, rules, scoring
src/storage.js             Saves, validation, JSON export/import, migration
src/i18n.js                Language module: English base texts, loading, fallback, plurals
src/render.js              UI rendering without game logic
src/app.js                 Start, flow, input, dialogs, autosave, language switching
src/sw.template.js         Service worker template
locales/<code>.js          Translation files (de, fr, es, it, pl, tr, ru, ja, ar)
docs/manual.<code>.md      Manuals in 10 languages with the same section structure
docs/concept.de.md         Game concept “Allotment cycle” and basis of the roadmap (German)
scripts/build.js           Build: bundle, minify, generate service worker
scripts/check.js           Check script without extra packages
scripts/gen-icons.js       Generates the PWA icons
tests/                     Node tests for logic, storage and server
icons/                     Generated PNG icons
.github/workflows/check.yml GitHub Action for checks and tests
VERSION                    Current version (semantic versioning)
CHANGELOG.md               Changes with Unreleased section and release sections
BACKLOG.md                 Work list with rules, implementation and verification per item
LICENSE                    Full GNU GPL v3 text
```

### Development

- No framework, no external packages, no external fonts, images or CDs. Icons are inline SVG or system emojis.
- The game logic in `src/core.js` and the store in `src/storage.js` do not use the DOM and also run in Node.
- All visible texts live in the English base package in `src/i18n.js` and in the translation files under `locales/`. New keys must be added in all ten languages, or `node scripts/check.js` fails.
- Placeholders such as `{cost}`, `{count}` or `{name}` must be identical in all languages. Numbers with units use `Intl.PluralRules`.
- Run the build after every change to `src/`, `locales/` or `docs/`:

```sh
node scripts/build.js       # writes dist/game.min.js and sw.js
node scripts/gen-icons.js   # only needed when the icons should change
```

- `dist/game.min.js` and `sw.js` are generated files. Direct edits are lost on the next build.
- The cache version in the service worker comes from `VERSION`. If the version does not rise, an old cache can still serve old files; a release raises the version and resets the cache.
- New manuals or languages are maintained centrally in `scripts/build.js`, `src/i18n.js` and the check script.

### Checking

```sh
node scripts/check.js            # full check, exit code 1 on errors
node --test tests/*.test.js      # Node tests (logic, storage, server)
```

The check script verifies, among other things:

- syntax of all JavaScript files,
- identical keys and placeholders and no empty texts in all language packages,
- that all visible texts from HTML and code are in the English package,
- structure and required features of all ten manuals,
- matching version numbers,
- the build output and the service worker (response, cache version, precache list),
- the language module in a mock browser: only the selected language at start, only the new one on change, fallback to English on errors,
- license headers and security headers of the server.

The Node tests cover core logic (growing, water, shade, rules, scoring, migration), storage (limit, export/import, invalid data, name replacement) and the server (allowlist, headers, path traversal).

The GitHub Action `.github/workflows/check.yml` runs `node scripts/check.js` and `node --test tests/*.test.js` on Node 22 for every push and pull request.

Before a release, also check in a real browser: start and setup, build a bed and plant, finish weeks, harvest, save/export/import, language switching including Arabic (RTL), keyboard and screen reader, 320–1440 px width, 200 % zoom, reduced motion and offline mode.

### Publishing

The app is a static website. HTTPS is recommended so that the service worker and installation work.

- Serve all files from the project root; `server.js`, `scripts/`, `src/`, `tests/` and `.github/` do not need to be public (the local server blocks them).
- Serve `sw.js` with `Cache-Control: no-cache` so new versions arrive.
- Set correct media types: JavaScript as `text/javascript`, manifest as `application/manifest+json`, icons as `image/png`.
- Use the security headers from `server.js` as a template: Content Security Policy without external sources and without `unsafe-inline`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
- GitHub Pages: publish branch `main`, folder `/ (root)` in the repository `Digiseb/Schreber-Manager`. `dist/game.min.js` and `sw.js` must be built and committed first.

### Versioning and release

- `VERSION` holds the semantic version (`MAJOR.MINOR.PATCH`).
- New changes go under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md).
- Release only on explicit request: raise the version in `VERSION` and in the meta tag `app-version` in `index.html`, add the dated changelog section, run `node scripts/build.js`, run the checks and tests, publish to `main`, create a tag and a GitHub release.
- Existing releases and tags are not deleted.

### Privacy

- Saves and settings stay in the browser. Only these localStorage keys are used: `pp.current.v1` (autosave), `pp.saves.v1` (up to 5 named saves) and `pp.lang.v1` (selected language).
- There are no accounts, email addresses, passwords, online multiplayer mode or synchronisation.
- No analytics, no ads, no trackers, no cookies, no external fonts, images or CDs. The game loads only files from its own website.
- JSON export and import work fully offline. The export contains the current game; imported files are checked before loading and rejected on errors.
- The local server writes no access logs. Hosting platforms may keep server logs; that is outside the game.
- Clearing the browser storage removes local saves. Export first.

### Accessibility

The game aims at WCAG 2.2 level AA as far as possible for a game:

- All functions work with the keyboard. The skip link leads straight to the main content; focus order is logical and focus is clearly visible.
- The garden plan is a grid of real buttons, not a canvas. Arrow keys move focus, Home/End jump to the column edge, Enter or Space selects the field. In RTL languages the arrows follow the writing direction.
- Every field has a full text description for screen readers. Results, errors, weekly reports and the end of the season are announced through a polite live region.
- Information never relies on colour alone: symbols, hatching and text describe shade, states and events.
- Touch targets are at least 44 × 44 px. Below 720 px the plan is split into four parts (A–F, G–L, M–R and S–X) with tiles of at least 44 × 44 px. On wide screens the tiles are smaller and made for mouse or touch.
- The layout works from 320 px width without horizontal scrolling and is designed for 200 % zoom.
- `prefers-reduced-motion` disables animations and smooth scrolling; `forced-colors` is supported.
- The page language (`lang`) and direction (`dir`) are set on every language change; Arabic is mirrored right to left.
- Form errors are reported as text and linked to the form.

### Languages and translations

English is the base language and key set. Each other language is a separate file under `locales/` and is loaded only on demand. If a file is missing or fails to load, the game continues in English without an error message. The language selector is available on the start screen and in the game and shows each language in its own script.

English and German are maintained in the project. The translations for French, Spanish, Italian, Polish, Turkish, Russian, Japanese and Arabic are machine-made. **Native speakers should review these translations** before a broad release.

### License and copyright

- License: **GPL-3.0-only** (GNU General Public License, version 3). The full text is in [LICENSE](LICENSE).
- Copyright: © 2026 Parzellen-Profi Contributors.
- Every source file has a short header with purpose, copyright holder and SPDX identifier. The UI shows copyright, license and version in the footer.
- No third-party content was used: no music, no foreign images, no foreign fonts, no foreign names. Icons are own inline SVGs or system emojis rendered by the operating system font.
- Anyone who distributes the game or modified versions, or runs it publicly, must follow the GPL terms, in particular making the source code available under the same license.
- The game is a simulation and not legal advice. For a real garden, the law, lease contract and local club statutes apply.

### Transparency

The game was commissioned and curated by a human. The code and texts were created with an AI agent: **Buffy, the coding agent behind Freebuff** (Freebuff Coding Agent). The exact identifier of the underlying language model is managed by Freebuff and is not fixed in the project. Compute came from Freebuff's cloud sandbox. **Thank you to Freebuff for providing the compute and the tools.**

The machine translations should be reviewed by native speakers. The human who commissions and curates the project is responsible for the published release.

### GitHub repository

Repository: <https://github.com/Digiseb/Schreber-Manager>

Intended repository metadata:

- **Description (DE):** Parzellen-Profi – Kleingarten-Simulation als Browser-PWA mit Jahreszeiten, Wetter, Wasser, Anbauweisen und BKleingG-Regeln.
- **Description (EN):** Parzellen-Profi – allotment garden simulation as a browser PWA with seasons, weather, water, growing methods and German allotment law rules.
- **Homepage:** `https://digiseb.github.io/Schreber-Manager/` (once GitHub Pages is enabled)
- **Topics:** `allotment-garden`, `kleingarten`, `schrebergarten`, `gardening`, `simulation-game`, `browser-game`, `pwa`, `html5`, `javascript`, `i18n`, `gpl-3-0`
