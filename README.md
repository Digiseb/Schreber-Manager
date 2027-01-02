# Schreber-Manager by Digiseb

![Schreber-Manager – Titelbild](docs/titelbild.jpg)

Schreber-Manager ist eine eigenständige Kleingarten-Simulation für den Browser. Du übernimmst eine verwilderte Parzelle, baust Beete, Laube und Strukturen, achtest auf Schatten, Wasser, Fruchtfolge und Vereinsregeln und stellst dich am Saisonende dem Gartenwettbewerb. Das Spiel läuft als reine HTML5/CSS/JavaScript-PWA ohne Backend, ohne Konto und ohne Fremdquellen.

**Deutsch** · [English](#english)

- Aktuelle Version: `1.2.0` (siehe [VERSION](VERSION))
- Lizenz: GPL-3.0-only (siehe [LICENSE](LICENSE))
- Anleitung: [Deutsch](docs/manual.de.md) · [English](docs/manual.en.md) · [Français](docs/manual.fr.md) · [Español](docs/manual.es.md) · [Italiano](docs/manual.it.md) · [Polski](docs/manual.pl.md) · [Türkçe](docs/manual.tr.md) · [Русский](docs/manual.ru.md) · [日本語](docs/manual.ja.md) · [العربية](docs/manual.ar.md)
- Spielekonzept: [Deutsch](docs/concept.de.md) (Grundlage der Roadmap, wird mit jedem Punkt aktualisiert)
- Arbeitsliste: [BACKLOG.md](BACKLOG.md) · Änderungen: [CHANGELOG.md](CHANGELOG.md)

---

## Deutsch

### Spielidee

Der Spieler übernimmt eine verwilderte Kleingarten-Parzelle, baut Obst und Gemüse an, hält die strengen Regeln der Kleingartenordnung nach BKleingG und des Vereins ein – Regelbrüche sind im Spiel nicht wählbar – und versucht, beim jährlichen Gartenwettbewerb den Vereinsvorstand zu überzeugen.

### Funktionen

- **Grafik:** Sonniger Storybook-Garten mit Creme, Garten-Grün, Koralle und Sonnengelb, weichen Karten, Texturgras, Holzbeeten, Schindeldach, Tageslichtstimmung und eigenen SVG-Pflanzen, Bäumen, Bienen und Schmetterlingen.
- **Gießen und Wege:** Von Hand gießen, Regentonnen auch am Wasseranschluss, Gartenschlauch und Erdleitung von der Wasserquelle zum Rasensprenger, Wege aus Beton-, Steinplatten oder Kies sowie die Drittel-Regel für versiegelte, Freizeit- und Anbaufläche.
- **Wetter und Tageszeit:** Auf der Gartenkarte wandert die Sonne mit dem Sonnenstand, bei Regen und Sturm fallen feine Regenstreifen, Wolken treiben bei Bewölkung, morgens und abends färbt warmes Licht den Garten. Bei Pause stehen die Effekte still; wer reduzierte Bewegung eingestellt hat, sieht sie ruhig ohne Animation.
- **Parzelle und Laube:** 24 × 16 Kacheln mit je 1 m² (384 m²). Jede frühere 4-m²-Fläche ist in vier Kacheln geteilt, die Größenverhältnisse bleiben. Die Laube ist klein (4 × 2 Kacheln, 8 m²), mittel (4 × 4, 16 m²) oder groß (6 × 4, 24 m²), drehbar und wird am Anfang gesetzt. Sie bleibt in der Saison stehen.
- **Feinkacheln:** Strukturen belegen 2 × 2 Kacheln. Beetkosten, Anbauweisen, Wasserbedarf und Erträge rechnen je Kachel (1 m²); die Rasteransicht zeigt auf schmalen Bildschirmen vier Teile A–F, G–L, M–R und S–X, auf breiten alle 24 Spalten. Alte Spielstände mit 12 × 8-Feldern werden beim Laden auf das feine Raster erweitert.
- **Jahreszeiten und Wochen:** Saison von Woche 10 bis 52; Frühling 10–21, Sommer 22–35, Herbst 36–47, Winter 48–52 (43 Spielwochen). Jede Woche hat sieben Spieltage. Im freien Spiel wiederholt sich der Jahreslauf ohne Ende: Nach Woche 52 beginnt das nächste Jahr mit Woche 10.
- **Spielzeit:** Die Uhr zeigt Tag, Stunde, Minute und Sekunde; du wählst jederzeit „Pause“, „1 s = 1 s“, „1 s = 1 Min.“, „1 s = 1 Std.“ oder „1 s = 1 Tag“. Bei „1 s = 1 s“ ist eine reale Sekunde eine Spielsekunde, bei „1 s = 1 Min.“ eine Spielminute, bei „1 s = 1 Std.“ eine Spielstunde; bei „1 s = 1 Tag“ springt die Uhr je reale Sekunde einen ganzen Tag weiter, die Tageszeit bleibt gleich. Ein neues Spiel startet an Tag 1 um 8:00 Uhr mit „1 s = 1 s“; geladene und importierte Stände starten pausiert. Bau-, Pflanz- und Gartenaktionen sind nur möglich, solange das Spiel läuft und die Tageszeit die Aktion erlaubt. Nach Tag 7 löst die Uhr automatisch die Woche auf und der Wochenbericht erscheint; nach Woche 52 endet die Saison. Sonnenaufgang, Lichtphasen und der wandernde Schatten von Laube und Bäumen werden auf dem Gartenplan dargestellt.
- **Laube mit Innenraum:** Die Laube lässt sich mit einem Schuppen in 8-m²-Schritten für je 160 € bis auf 24 m² ausbauen. Boden-Stellplätze (Fläche/2 + 2) begrenzen Werkzeuge und Möbel; das Werkzeugregal hält 4 Werkzeuge und gibt deren Plätze frei, das Saatgutregal erhöht die Saatgutlagerung je Kultur um 10, die Werkbank senkt den Werkzeugverschleiß um 25 % und arbeitet eigene und kaputte Werkzeuge gegen Geld wieder auf 100 % Zustand auf, und die Couch ermöglicht Ausruhen mit langsamer oder schneller Zeit und Pflanzenerholung (+1 Gesundheit je Spielstunde).
- **Datum und Arbeitsjahre:** Neben der Uhrzeit steht immer das aktuelle Spieldatum. Ein neues Gartenjahr beginnt am 1. Januar des ersten Arbeitsjahres; die Jahre werden als Arbeitsjahre gezählt („1. Jahr“, „2. Jahr“) und zeigen keine Jahrtausendzahlen. Monatsnamen und Datumsformat stehen in zehn Sprachen.
- **Beetabdeckung, Schädlinge und Spätfrost:** Beete lassen sich mit Schutznetz (6 €, gegen Kohlweißling an Kohl) oder Schutzplane (8 €, gegen Kälte, Sturm und Schnecken, Regen zählt nicht) abdecken. In den Wochen 16–38 kann eine Schneckeninvasion ausbrechen: ungeschützte Kulturen verlieren wöchentlich 12 Gesundheit; Absammeln (kostenlos) und Schneckenkorn (12 €) sind die Maßnahmen. Positive Ereignisse sind Marienkäfer (+8 Gesundheit) und sanfter Regen (+bis 25 L), negativ sind Kohlschädlinge und der Spätfrost in Woche 12: Ungekalkte Obstbäume verlieren ihre Blüten und tragen dieses Jahr keine Früchte, Kalken kostet 4 €.
- **Direkte Feldauswahl:** Ein Klick oder Tipp auf ein Feld zeigt in der Gartenansicht alle in diesem Moment möglichen Aktionen als direkte Knöpfe – abhängig vom Feld, der Jahreszeit und der Tageszeit, zum Beispiel Rasen mähen, ein Hochbeet oder Gewächshaus bauen oder eine Pflanze einsetzen. Erst die Pflanze, dann die Anbauweise. Verbotene oder gerade nicht mögliche Aktionen erscheinen nicht.
- **Hauptansichten und Shops:** Über dem Spielfeld wechseln vier Knöpfe zwischen Garten, Laube, Baumarkt und Kleinanzeigen. Die Ansichten wechseln sofort das Hauptspielfeld und scrollen nur mit der Seite, ohne eigenes Scrollfeld. Der Baumarkt vereint Werkzeuge, Regentonnen, Vorräte, Pflanzenmarkt (Saatgut) und Versicherungen: Du kaufst nur neue Werkzeuge, Regentonnen (35 €, 300 L), Bau- und Pflegewaren fürs Lager (Bereich „Vorräte“, z. B. Hochbeet-Bausatz 17,50 €, Gewächshaus-Kachel 15 €, Schuppen-Ausbau 160 €, Kalk, Schneckenkorn, Gras- und Gründüngungssaat), Saatgut für alle regulären Kulturen (0,40 € mit Direktsaat, 1,50 € sonst) und schließt Versicherungen ab; gebrauchte Werkzeuge leihst du für 14 Tage aus (Leihgebühr 1–6 €). Geld gibst du nur hier und auf den Kleinanzeigen aus: Garten und Laube verbrauchen ausschließlich die Ware und das Saatgut im Lager; fehlt etwas, ist der Knopf ausgegraut und ein Klick zeigt einen Hinweis, was fehlt und wo du es bekommst. Der Baumarkt ist nur Montag bis Samstag von 9 bis 18 Uhr (Spielzeit) geöffnet und am Sonntag geschlossen. Ist er zu, stehen dort der nächste Öffnungstag und die Uhrzeit („Der Baumarkt ist derzeit geschlossen und öffnet wieder am Montag um 9:00 Uhr.“) und die Kaufknöpfe sind gesperrt; solange er geöffnet ist, kannst du auch bei pausiertem Spiel kaufen.
- **Versicherungen:** Im Baumarkt schließt du drei monatliche Policen ab: Laubenschutz (3 €/Monat, 80 % bei Sturmschäden an Laube, Gewächshaus und Geräten), Gartenhaftpflicht (2 €/Monat, 80 % bei Schäden am Nachbargrundstück) und Werkzeug- und Diebstahlschutz (2 €/Monat, 80 % bei Diebstahl und Bruch von Werkzeugen). Der Monatsbeitrag wird sofort für den laufenden Monat bezahlt und alle vier Wochen neu abgebucht; reicht das Budget nicht, läuft die Police aus. Du kannst jederzeit kündigen, ohne Erstattung für den laufenden Monat.
- **Kleinanzeigen:** Jede Woche gibt es neue zufällige Angebote: 2–4 gebrauchte Werkzeuge mit 5–70 % Zustand, meist stark abgenutzt und sehr günstig, sowie 1–2 Spezialpflanzen (Andenbeere, Chili), die es im Baumarkt und Pflanzenmarkt nicht gibt. Dort verkaufst du auch eigene oder doppelte Werkzeuge (als Ersatzgerät in der Laube), Saatgut und Ernte aus dem Erntelager gegen Geld, jeweils in Teilmengen, Saatgut zusätzlich als ganze Charge. Jede Woche gibt es außerdem 1–2 befristete Gesuche für Ernte, Saatgut oder Werkzeuge, die nur in dieser Woche gelten und 50 % mehr als der normale Verkauf bringen. Ersatzgeräte belegen einen Lauben-Stellplatz und rücken bei Bruch automatisch nach. Werkzeugangebote zeigen Neupreis, Ersparnis und erwartete Resteinsätze; eine Marke „Neu“ am Tab weist auf neue Wochenangebote hin.
- **Werkzeug und Beetkosten:** Ein Flachbeet kostet kein Geld; du gräbst es mit dem Spaten um. Für Gartenarbeiten kaufst du vorher neues Werkzeug im Baumarkt (100 % Zustand); gebrauchtes Werkzeug (40 % Zustand) leihst du dort für 14 Tage gegen 1–6 € Leihgebühr aus. Nach 14 Tagen geht es zurück; ausgeliehenes Werkzeug kannst du nicht verkaufen oder aufarbeiten, und Bruch oder Diebstahl beenden die Leihe ohne Ersatz. Jede Arbeit nutzt das Werkzeug langsam ab (0,2 bis 0,5 Punkte); bei 0 % bricht es: Ein passendes Ersatzgerät mit dem besten Zustand übernimmt automatisch, der Rest bleibt im Inventar; sonst kaufst du Ersatz. An der Werkbank in der Laube arbeitest du eigene und kaputte Werkzeuge kostenlos wieder auf 100 % Zustand auf. Spaten für Beete, Wege, Erdleitungen und Räumen; Harke für Anbau, Gründüngung, Wiese und Rasen; Schubkarre für Hochbeete, Kompost und Mulch; Heckenschere für Hecken; Säge für Baumschnitt und Häckseln; Rasenmäher fürs Mähen.
- **Gartenkreislauf:** Auf freiem Gras wachsen Blumenwiese (1,50 € je Kachel) und Rasen (2 € je Kachel). Blumenwiese und blühender Rasen locken Insekten an, Insekten und Bäume locken Vögel an. Vögel halten ab 8 Vögeln Schnecken fern und geben bis zu 4 Gestaltungspunkte. Gemähter Rasen gibt Kompost. Im Herbst liefern Bäume Laub für Beetmulch oder Kompost; im Winter liefert Baumschnitt Holz, das Beetbau verbilligt oder zu Häckselgut für Hochbeete wird. Das Spielekonzept steht in [docs/concept.de.md](docs/concept.de.md).
- **Medaillen:** Am Saisonende gibt es bis zu drei Medaillen: „Höchster Ertrag“ (40 von 40 Erntepunkten), „Ökologischster Garten“ (20 Punkte aus Insekten und Vögeln) und „Autarkie“ (10 von 10 Punkten aus Regenwasser, eigenem Kompost, Beet mit eigenem Holz, Beet mit Häckselgut, Laubmulch und Laubkompost). Das Ergebnisfenster zeigt Wert, Ziel und „Medaille erhalten“ oder „Nicht erreicht“. Medaillen ändern weder Punktzahl noch Preisgeld.
- **Saatgut und Statistik:** Jede Ernte liefert 2 Saatgut derselben Kultur (höchstens 20 je Kultur, mit Saatgutregal 30); im Baumarkt (Bereich Pflanzenmarkt) kaufst du Saatgut nach. Jedes Anbauen verbraucht 1 Saatgut aus dem Lager und kostet kein Geld; fehlt Saatgut, ist der Knopf ausgegraut und ein Hinweis nennt die fehlende Kultur und wo du sie kaufst (Spezialkulturen auf den Kleinanzeigen). Der Gartenkreislauf zeigt Saatgut je Kultur mit Saisonhinweis und die Lagergrenzen; der Bereich Statistik zeigt Ernten, Saatgut, Kompost, Mahden, Laubkompost, Beete aus eigenem Material und Wasserverbrauch. Das Ergebnisfenster zeigt die Saisonbilanz.
- **Pflanzenzustand auf dem Feld:** Jede Beetkachel zeichnet die Pflanze von oben als Steckling, wachsende Pflanze, Fruchtansatz, wachsende Frucht, erntereif oder vertrocknet; die Fruchtfarbe folgt der Kultur. Ein kleines Wasserzeichen nennt den Wasserbedarf pro Woche. Ein oranges Ausrufezeichen warnt vor fehlenden Nährstoffen, Schatten oder niedriger Gesundheit, ein rotes Ausrufezeichen markiert ein echtes Problem wie Wassermangel, schwere Schäden oder eine vertrocknete Pflanze. Vertrocknete Pflanzen bleiben bis zum Räumen auf dem Beet. Die Feldinfo erklärt jede Meldung in Worten.
- **15 Kulturen plus 2 Spezialkulturen** mit eigenen Anbauzeitfenstern, Wachstumsdauern, Wasserbedarf, Lichttyp (Sonne, Mischlicht oder Schatten), Wärmeliebe, Ertrag und Fruchtfolge-Effekten. Sonnenkulturen sind Karotte, Kartoffel, Tomate, Gurke, Zucchini, Buschbohne, Zwiebel, Kohlrabi und Kürbis; Mischlicht mögen Radieschen, Erbse, Kräuter und Ringelblume; Salat und Spinat mögen Schatten.
- **7 Anbauweisen:** Direktsaat, Vorzucht, Reihensaat, Mischkultur, Mulchen, Quadratmeterbeet und Gründüngung. Dazu Flach- und Hochbeet, Kompost, Fruchtfolge und Bodenfruchtbarkeit.
- **Licht und Schatten:** Laube und Bäume werfen im Tageslauf wandernde Schatten. Für jedes Feld berechnet das Spiel den zeitgewichteten Schattenanteil über alle Tagesstunden. Aus Wochensonnenstunden und Schattenanteil folgt das Lichtangebot des Feldes und daraus der Lichtfaktor der Kultur. Der Faktor wirkt voll auf den Ertrag und als 60 % + 40 % davon auf das Wachstum; unter 0,78 sinkt die Gesundheit. Schatten senkt außerdem den Wasserbedarf und mildert Hitzestress. Die Feldinfo nennt Sonnenstunden, Schattenanteil und Ertragsfaktor im Klartext.
- **Wetter und Versorgung:** sechs Wetterlagen (sonnig, bewölkt, Regen, Hitzewelle, Sturm, Trockenphase) mit Regen, Temperatur, Tageslicht und Sonnenstunden. Wasseranschluss mit Grundgebühr und Verbrauchskosten oder Regenwasser mit Regentonne (im Baumarkt kaufen, 300 L, nur direkt am Regenabfluss an der Laubenecke) und Tank (1000 L, überall auf freier Wiese). Bei Regenwassermangel wächst eine Pflanze nur mit dem verfügbaren Anteil und verliert anteilig Gesundheit. Bodenfruchtbarkeit beschleunigt das Wachstum, Starkzehrer leiden auf armen Böden zusätzlich. Ab 28 °C entsteht Hitzestress (Salat und Spinat am stärksten, Schatten und Laubmulch mildern ihn), unter 8 °C Kältestress bei wärmeliebenden Kulturen. Der Wochenbericht erklärt Sonnenstunden und alle Stressfolgen mit Feldern.
- **Strukturen:** Obst- und Schattenbäume, Hecke (1,2 m), Gewächshaus (nur eines, 1–10 m² Kachel für Kachel), Bank, Blumenbeet, Kompostplatz, Teich, Regentonne (muss vor dem Aufstellen im Baumarkt gekauft werden; beim Abbau zurück ins Lager) und Wassertank.
- **Vereinsregeln und BKleingG:** § 1, § 3 und § 5 BKleingG als Grundlage; Mindestanbaufläche ein Drittel (128 von 384 Feldern, 33,3 %), Hecken höchstens 1,2 m, Mittagsruhe 13–15 Uhr und Nachtruhe 20–8 Uhr (leise Arbeiten wie Pflanzen, Gießen und Beetbau 8–20 Uhr, auch in der Mittagsruhe; Motorarbeiten wie Mähen, Heckenschnitt und Häckseln nur 8–13 und 15–20 Uhr), ein Gewächshaus, Vorstandskontrollen und Gunstpunkte als Vereinsregeln. Das Spiel setzt die Regeln durch: Regelbrüche sind nicht wählbar. Das BKleingG selbst nennt keine Prozentzahl; für die Anbaufläche gilt § 1 BKleingG in der Auslegung des BGH (Urteil vom 17. Juni 2004, III ZR 281/03): In der Regel muss wenigstens ein Drittel der Fläche dem Anbau von Gartenerzeugnissen für den Eigenbedarf dienen. Das Gewächshaus besteht aus 1 bis 10 Kacheln (1 m² pro Kachel, höchstens 10 m², 15 € pro Kachel): Jede Kachel ist ein bepflanzbares Hochbeet, du baust und erweiterst Kachel für Kachel nur angrenzend. Regen wirkt innen nicht, du musst auch in Regenwochen gießen; in sonnigen Wochen wachsen die Pflanzen bis zu 25 % schneller und brauchen bis zu 30 % mehr Wasser. Tomate, Gurke, Zucchini, Kürbis, Buschbohne, Kräuter und Ringelblume gedeihen besser, Radieschen, Salat, Spinat und Erbse schlechter. Beete direkt daneben lassen sich 2 Wochen früher oder später anbauen und wachsen 8 % schneller.
- **Wettbewerb:** Nach Woche 52 bewerten Ertrag (40), Gestaltung (20), Pflege (20) und Regeln (20) die Parzelle. Drei KI-Mitbewerber treten an; die Preise sind 120 €, 60 € und 30 €. Im freien Spiel (Sandkasten) ist nach der Bewertung nicht Schluss: Das nächste Gartenjahr beginnt mit Woche 10. Parzelle, Laube, Werkzeuge, Saatgut und Budget bleiben; Jahresstatistik, Wetter und Kleinanzeigen starten neu. Kampagnen enden nach ihrer Frist.
- **Budget:** Im freien Spiel wählst du „Sparsam“ (schwer, 350 € Start, +40 € alle 4 Wochen), „Hobby“ (mittel, 700 € / +100 €), „Reich“ (einfach, 1.600 € / +250 €) oder ein eigenes Start- und Monatsbudget. Der Zuschuss kommt nach jeweils vier Wochen und steht im Wochenbericht.
- **Kampagne:** Fünf Szenarien vom Tutorial durch den Garten über den verwilderten Garten, den perfekten Garten und den Reihenhausgarten bis zum Trocken-Sommer. Jedes geschaffte Szenario schaltet das nächste frei; Fortschritt und Ziele stehen im Kampagnenfeld über dem Garten.
- **Geführte erste Woche:** In der ersten Woche eines neuen freien Spiels begleitet dich ein Panel über dem Garten mit fünf kleinen Zielen: Beet bauen, säen oder pflanzen, von Hand gießen, mit „1 s = 1 Tag“ einen Tag vergehen lassen und die erste Woche beenden. Ein Tipp zeigt den nächsten Schritt; „Führung überspringen“ blendet die Führung jederzeit aus. Kampagnen und alte Spielstände starten ohne Führung.
- **Rückgängig:** Nach einer erfolgreichen Aktion zeigt die Rundenleiste 15 Sekunden lang „Rückgängig (… s)“. Ein Klick stellt den Stand vor der letzten Aktion wieder her. Der Stand bleibt nur im Arbeitsspeicher; ein neuer Tag, ein Wochenwechsel, Neuladen oder Ablauf der Frist löscht ihn.
- **Jahresrückblick und Gartenchronik:** Nach Woche 52 zeigt das Ergebnisfenster den Jahresrückblick mit Ernte (Ernten, Einheiten, Erntewert), Medaillen, Ausgaben (gesamt, Wasser, Garten, Budget am Jahresende) und Stoffkreislauf (Kompost, Laub, Mahdungen, eigene Holz- und Häckselbeete, Mulch, Saatgut, Wasser). Darunter steht die Gartenchronik mit einem Eintrag je abgeschlossenem Gartenjahr (Jahr, Punkte, Platz, Medaillen, Ernte, Ausgaben); sie bleibt im Spielstand erhalten. Im freien Spiel schließt das Fenster mit „Weiter mit Jahr 2“ und dem Hinweis, dass das nächste Jahr mit Woche 10 beginnt; die Uhr läuft weiter. Alte freie Spielstände, die nach Woche 52 beendet waren, starten mit Jahr 2 in Woche 10.
- **Breitbild und Pflanzkalender:** Auf 16:9-Monitoren nutzt das Spiel die volle Breite mit kompaktem Kopfbereich. Ab 1560 px stehen in der Gartenansicht Gartenplan, Feldpanel und Pflanzkalender in drei Spalten; von 1100 bis 1559 px stehen Gartenplan und Feldpanel nebeneinander, der Pflanzkalender darunter. Der Kalender listet Gemüse im aktuellen Saatfenster (Aussäen/Vorziehen), Starts der nächsten vier Wochen sowie Apfel- und Birnbaum mit Erntebeginn. Jeder Eintrag nennt außerdem die Wochen bis zur möglichen Ernte. Beete direkt am Gewächshaus haben zwei Wochen früher oder später ein Fenster.
- **Zufallsereignisse:** Nachbarn, Vorstandskontrollen, Schnecken, Stürme und weitere Ereignisse werden im Wochenbericht erklärt.
- **Spielstände:** Autosave im Browser, bis zu 5 benannte Stände, JSON-Export und -Import mit Strukturprüfung, klaren Fehlermeldungen und Migration alter Stände.
- **PWA:** Manifest, Service Worker, erzeugte Icons und Offline-Cache für die wichtigsten Dateien. HTML lädt der Service Worker zuerst aus dem Netz, alle anderen Dateien aus dem Cache. Ein neuer Build-Stand löst den Hinweis „Neue Version verfügbar“ mit einem Knopf zum Neuladen aus.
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
docs/titelbild.jpg         Titelbild „Schreber-Manager – by Digiseb“, Motto für README und Anleitungen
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
- Der Cache-Name im Service Worker enthält `VERSION` und einen zwölfstelligen Build-Stand. Den Stand berechnet `scripts/build.js` als SHA-256 über die Version und alle vorab gespeicherten Dateien einschließlich `dist/game.min.js`; jede Änderung an einer öffentlichen Datei erzeugt damit einen neuen Cache. Ein neuer Service Worker wartet, bis der Nutzer den Hinweis „Neue Version verfügbar“ mit „Jetzt neu laden“ bestätigt.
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
- den Build-Ausgabestand und den Service Worker (Antwort, Version, Build-Stand, Cache-Name, Precache-Liste, HTML netz-zuerst, Offline-Rückfall und Freigabe per `SKIP_WAITING`),
- das Sprachmodul in einem nachgebauten Browser: Laden nur der gewählten Sprache, Laden nur der neuen Sprache beim Wechsel, Rückfall auf Englisch bei Fehlern,
- Lizenzköpfe und Schutz-Kopfzeilen des Servers.

Die Node-Tests decken Kernlogik (Anbau, Wasser, Schatten, Lichtprofil und Lichttypen, Teilwassergabe, Hitze- und Kältestress, Regeln, Scoring, Migration), Speicherung (Limit, Export/Import, ungültige Daten, Namensersetzung) und den Server (Whitelist, Kopfzeilen, Pfadausbrüche) ab.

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
- Urheberrecht: © 2026 Schreber-Manager by Digiseb.
- Jede Quelldatei trägt einen kurzen Kopf mit Zweck, Rechteinhaber und SPDX-Kennung. Die Oberfläche zeigt Urheberrecht, Lizenz, Version und den Link zum GitHub-Repository im Fußbereich; der GitHub-Link steht auch im Kopfbereich.
- Fremde Inhalte wurden nicht übernommen: keine Musik, keine fremden Bilder, keine fremden Schriften, keine fremden Namen. Icons sind eigene Inline-SVGs oder werden über die Systemschrift des Betriebssystems als Emoji dargestellt.
- Wer das Spiel oder geänderte Fassungen weitergibt oder öffentlich betreibt, muss die GPL-Bedingungen einhalten, insbesondere den Quellcode unter derselben Lizenz verfügbar machen.
- Das Spiel ist eine Simulation und ersetzt keine Rechtsberatung. Für einen echten Garten gelten Gesetz, Pachtvertrag und örtliche Vereinssatzung.

### Transparenz

Das Spiel ist vom Menschen in Auftrag gegeben und kuratiert. Der Code und die Texte wurden mit einem KI-Agenten erstellt: **Buffy, dem Coding-Agenten von Freebuff** (Freebuff Coding Agent). Die genaue Kennung des zugrunde liegenden Sprachmodells wird von Freebuff verwaltet und ist im Projekt nicht festgelegt. Die Rechenleistung kam aus der Cloud-Sandbox von Freebuff. **Vielen Dank an Freebuff für die Bereitstellung der Rechenleistung und der Werkzeuge.**

Die maschinellen Übersetzungen sollten von Muttersprachlern geprüft werden. Die inhaltliche Verantwortung für die veröffentlichte Fassung liegt beim Menschen, der das Projekt in Auftrag gibt und kuratiert.

### GitHub-Repository

Repository: <https://github.com/Digiseb/Schreber-Manager>

Vorgesehene Metadaten für das Repository:

- **Beschreibung (DE):** Schreber-Manager – Kleingarten-Simulation als Browser-PWA mit Jahreszeiten, Wetter, Wasser, Anbauweisen und BKleingG-Regeln.
- **Beschreibung (EN):** Schreber-Manager – allotment garden simulation as a browser PWA with seasons, weather, water, growing methods and German allotment law rules.
- **Homepage:** `https://digiseb.github.io/Schreber-Manager/` (sobald GitHub Pages aktiviert ist)
- **Themen (Topics):** `allotment-garden`, `kleingarten`, `schrebergarten`, `gardening`, `simulation-game`, `browser-game`, `pwa`, `html5`, `javascript`, `i18n`, `gpl-3-0`

---

## English

### Game idea

The player takes over a neglected allotment plot, grows fruit and vegetables, follows the strict rules of the German allotment garden law (BKleingG) and the club – breaking rules is not an option in the game – and tries to convince the club board at the annual garden competition.

### Features

- **Graphics:** sunny storybook garden with cream, garden green, coral and sun yellow, soft cards, textured grass, wooden beds, a shingle roof, daylight mood and custom SVG plants, trees, bees and butterflies.
- **Plot and lodge:** A 24 × 16 grid of 1 m² tiles (384 m²). Each former 4 m² field is split into four tiles and the size relations stay the same. The lodge is small (4 × 2 tiles, 8 m²), medium (4 × 4, 16 m²) or large (6 × 4, 24 m²), can be rotated and is placed at the start. It stays for the season.
- **Main views and shops:** Four buttons above the playing field switch between Garden, Lodge, Hardware store and Classifieds. The views switch the main playing field at once and scroll only with the page, without their own scroll box. The Hardware store combines tools, rain barrels, supplies, the plant market (seeds) and insurances: you buy only new tools, rain barrels (€35, 300 L), building and care goods for your stock (section “Supplies”, e.g. raised bed kit €17.50, greenhouse tile €15, shed extension €160, lime, slug pellets, meadow and green manure seed), seeds for all regular crops (€0.40 with direct sowing, €1.50 otherwise) and take out insurances; used tools there are lent for 14 days (loan fee €1–6). You spend money only here and on the Classifieds: the garden and the lodge only use goods and seed from stock; if something is missing, the button is greyed out and a click shows a hint that says what is missing and where to get it. The Hardware store is open only Monday to Saturday from 9 to 18 (game time) and closed on Sunday. While it is closed, the view names the next opening day and time (“The hardware store is currently closed and opens again on Monday at 9:00.”) and the buy buttons are locked; while it is open you can buy even when the game is paused.
- **Insurance:** In the Hardware store you book three monthly policies: building cover (€3/month, 80 % for storm damage to the lodge, greenhouse and equipment), garden liability (€2/month, 80 % for damage to the neighbour's plot) and tool and theft cover (€2/month, 80 % for theft and breakage of tools). The monthly premium is paid right away for the current month and charged again every four weeks; if the budget is not enough, the policy lapses. You can cancel at any time without a refund for the current month.
- **Classifieds:** Every week brings new random offers: 2–4 used tools at 5–70 % condition, mostly heavily worn and very cheap, plus 1–2 special plants (cape gooseberry, chili) that are not in the Hardware store or Plant market. There you can also sell your own or spare tools (spares sit in the lodge), seeds and harvest from the harvest storage for money, harvest and seeds in partial amounts and seeds also as a whole batch. Each week also brings 1–2 limited requests for harvest, seed or tools that are valid only that week and pay 50 % more than the normal sale. Spare tools use one lodge slot and take over automatically when a matching tool breaks. Tool offers show the new price, savings and expected remaining uses; a “New” badge on the tab marks new weekly offers.
- **Tools and bed costs:** A flat bed costs no money; you dig it with a spade. For garden jobs you buy new tools first in the Hardware store (100 % condition); used tools (40 % condition) are lent there for 14 days for a loan fee of €1–6. After 14 days the tool goes back; borrowed tools cannot be sold or refurbished, and breakage or theft ends the loan without a replacement. Every job wears the tool slowly (0.2 to 0.5 points); at 0 % it breaks: a matching spare with the best condition takes over automatically, the rest stays in your inventory; otherwise you buy a replacement. At the workbench in the lodge you refurbish owned and broken tools to 100 % condition for free. Spade for beds, paths, underground pipes and clearing; rake for planting, green manure, meadow and lawn; wheelbarrow for raised beds, compost and mulch; hedge shears for hedges; saw for pruning and chipping wood; lawn mower for mowing.
- **Garden cycle:** Free grass carries a flower meadow (€1.50 per tile) or a lawn (€2 per tile). Flower meadow and flowering lawn feed insects; insects and trees attract birds. From 8 birds on they keep slugs away and they give up to 4 design points. Mown grass gives compost. In autumn trees drop leaves for leaf mulch or compost; in winter pruning gives wood that lowers the price of beds or becomes wood chips for raised beds. The game concept is in [docs/concept.de.md](docs/concept.de.md) (German).
- **Medals:** At the end of the season up to three medals are awarded: Most yield (40 of 40 harvest points), Most ecological garden (20 points from insects and birds) and Self-sufficiency (10 of 10 points from rainwater, own compost, a bed with own wood, a bed with wood chips, leaf mulch and compost from leaves). The result window shows value, target and “Medal earned” or “Not reached”. Medals do not change the score or the prize money.
- **Seeds and statistics:** Each harvest gives 2 seeds of the same crop (at most 20 per crop, 30 with a seed rack); you can buy more seed in the Hardware store (Plant market section). Every planting uses 1 seed from stock and costs no money; if seed is missing, the button is greyed out and a hint names the missing crop and where to get it (special crops on the Classifieds). The garden cycle shows seeds per crop with a season note and the storage limits; the statistics area shows harvests, seeds, compost, mowings, leaf compost, beds from own material and water use. The result window shows the season balance.
- **Fine tiles:** Structures take 2 × 2 tiles. Bed costs, growing methods, water need and yields are calculated per tile (1 m²). On narrow screens the plan shows four parts A–F, G–L, M–R and S–X; on wide screens all 24 columns are visible. Old saves with 12 × 8 fields are expanded to the fine grid when loaded.
- **Seasons and weeks:** The season runs from week 10 to week 52; spring 10–21, summer 22–35, autumn 36–47, winter 48–52 (43 game weeks). Each week has seven game days. In free mode the yearly cycle repeats without end: after week 52 the next year starts with week 10.
- **Game time:** The clock shows day, hour, minute and second; at any time you choose "Pause", "1 s = 1 s", "1 s = 1 min", "1 s = 1 hour" or "1 s = 1 day". At "1 s = 1 s" one real second is one game second, at "1 s = 1 min" one game minute and at "1 s = 1 hour" one game hour; at "1 s = 1 day" the clock jumps one whole day per real second and the time of day stays the same. A new game starts on day 1 at 8:00 with "1 s = 1 s"; loaded and imported saves start paused. Building, planting and garden actions are possible only while the game runs and the time of day allows the action. After day 7 the clock automatically resolves the week and the weekly report appears; after week 52 the season ends. Sunrise, light phases and the moving shadows of the lodge and trees are shown on the garden plan.
- **Direct field selection:** A click or tap on a field shows in the Garden view every action that is possible there at this moment as direct buttons – depending on the field, the season and the time of day, for example mow the lawn, build a raised bed or a greenhouse, or plant a crop. First the crop, then the growing method. Actions that are forbidden or not possible right now do not appear.
- **Plant state on the field:** Every bed tile draws the plant from above as a seedling, growing plant, first fruit, growing fruit, ripe or withered; fruit colour follows the crop. A small water sign shows the weekly water need. An orange exclamation mark warns of missing nutrients, shade or low health; a red exclamation mark marks a real problem such as water shortage, severe damage or a withered plant. Withered plants stay on the bed until you clear it. The field info explains every alert in words.
- **15 crops plus 2 special crops** with their own sowing windows, growth times, water needs, light type (sun, mixed light or shade), heat preference, yields and crop-rotation effects. Sun crops are carrot, potato, tomato, cucumber, zucchini, bush bean, onion, kohlrabi and pumpkin; radish, pea, herbs and marigold like mixed light; lettuce and spinach like shade.
- **7 growing methods:** direct sowing, seedlings, row sowing, mixed culture, mulching, square-foot bed and green manure. Plus flat and raised beds, compost, crop rotation and soil fertility.
- **Light and shade:** Lodge and trees cast moving shadows through the day. For every field, the game calculates the time-weighted shade share over all daylight hours. Weekly sun hours and the field's shade share give its light supply, and from that the crop's light factor. The factor applies in full to yield and as 60 % + 40 % of it to growth; below 0.78 the plant loses health. Shade also lowers water need and softens heat stress. The field info states sun hours, shade share and yield factor in plain words.
- **Weather and supply:** six weather types (sunny, cloudy, rain, heatwave, storm, dry spell) with rain, temperature, daylight and sun hours. Tap water with a base fee and usage cost, or rainwater with a rain barrel (buy it at the Hardware store, 300 L, only directly at the downpipe at the lodge corner) and a tank (1000 L, anywhere on free grass). When rain water runs short, a plant grows only by the available share and loses health in proportion. Soil fertility speeds up growth, and heavy feeders suffer more on poor soil. From 28 °C heat causes stress (lettuce and spinach most, softened by shade and leaf mulch); below 8 °C cold stress hits warmth-loving crops. The weekly report explains sun hours and all stress effects with their fields.
- **Structures:** fruit and shade trees, hedge (1.2 m), greenhouse (only one, 1–10 m² tile by tile), bench, flower bed, compost place, pond, rain barrel (must be bought at the Hardware store before placing it; returns to stock when taken down) and water tank.
- **Club rules and BKleingG:** Sections 1, 3 and 5 of the German Allotment Gardens Act (BKleingG) as the legal basis; minimum growing area one third (128 of 384 fields, 33.3 %), hedges at most 1.2 m, midday quiet from 13 to 15 and night rest from 20 to 8 (quiet work such as planting, watering and building beds 8–20, including midday quiet; motor work such as mowing, hedge cutting and chipping only 8–13 and 15–20), one greenhouse, board inspections and goodwill points as club rules. The game enforces the rules: breaking them is not an option. The BKleingG itself names no percentage; for the growing area, section 1 BKleingG applies as interpreted by the Federal Court of Justice (ruling of 17 June 2004, III ZR 281/03): as a rule, at least one third of the area must be used to grow garden produce for your own needs. The greenhouse has 1 to 10 tiles (1 m² per tile, at most 10 m², 15 € per tile): each tile is a plantable raised bed, built and extended tile by tile only on adjacent tiles. Rain does not reach inside, so you must water even in rainy weeks; in sunny weeks plants grow up to 25 % faster and need up to 30 % more water. Tomato, cucumber, zucchini, pumpkin, bush bean, herbs and marigold do better; radish, lettuce, spinach and pea do worse. Beds directly next to it may be planted 2 weeks earlier or later and grow 8 % faster.
- **Competition:** After week 52, yield (40), design (20), care (20) and rules (20) score the plot. Three computer competitors take part; prizes are €120, €60 and €30. Free mode (sandbox) does not end after the judging: the next garden year starts with week 10. Plot, lodge, tools, seeds and budget stay; year statistics, weather and classifieds start fresh. Campaigns end at their deadline.
- **Budget:** In free play choose “Saving” (hard, 350 € start, +40 € every 4 weeks), “Hobby” (medium, 700 € / +100 €), “Rich” (easy, 1,600 € / +250 €) or your own starting and monthly budget. The grant arrives every four weeks and appears in the weekly report.
- **Campaign:** Five scenarios from the garden tutorial through the overgrown garden, the perfect garden and the terraced garden to the dry summer. Each completed scenario unlocks the next; progress and goals appear in the campaign panel above the garden.
- **Guided first week:** In the first week of a new free game, a panel above the garden guides you with five small goals: build a bed, sow or plant a crop, water by hand, let a day pass with “1 s = 1 day” and finish the first week. A tip names the next step; “Skip guide” hides the guide at any time. Campaigns and old saves start without the guide.
- **Undo:** After a successful action, the turn bar shows “Undo (… s)” for 15 seconds. One click restores the state before the last action. The state is kept only in memory; a new day, a week change, a reload or the end of the time limit clears it.
- **Year in review and garden chronicle:** After week 52, the result window shows the year in review with harvest (harvests, units, harvest value), medals, expenses (total, water, garden, budget at year end) and the material cycle (compost, leaves, mowings, own wood and wood-chip beds, mulch, seeds, water). Below it is the garden chronicle with one entry for each completed garden year (year, points, place, medals, harvest, expenses); it stays in the save. In free mode the window closes with “Continue to year 2” and a note that the next year starts with week 10; the clock keeps running. Old free saves that were closed after week 52 continue with year 2 in week 10.
- **Widescreen layout and planting calendar:** On 16:9 monitors the game uses the full width with a compact header. From 1560 px the Garden view shows garden plan, field panel and planting calendar in three columns; from 1100 to 1559 px garden plan and field panel sit side by side with the planting calendar below. The calendar lists crops in their current sowing window (sow direct/pre-grow), starts in the next four weeks, and apple and pear trees with the start of harvest. Each entry also shows the weeks until harvest is possible. Beds next to the greenhouse have a window two weeks earlier or later.
- **Random events:** neighbours, board inspections, slugs, storms and more, explained in the weekly report.
- **Saves:** autosave in the browser, up to 5 named saves, JSON export and import with structure checks, clear error messages and migration of old saves.
- **PWA:** manifest, service worker, generated icons and offline cache for the main files. The service worker loads HTML from the network first and all other files from the cache. A new build state shows the notice “New version available” with a button to reload.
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
docs/titelbild.jpg         Title picture “Schreber-Manager – by Digiseb” for the README and manuals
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
- The service worker cache name contains `VERSION` and a twelve-character build state. `scripts/build.js` computes the state as SHA-256 over the version and all precached files including `dist/game.min.js`; every change to a public file therefore creates a new cache. A new service worker waits until the user confirms the notice “New version available” with “Reload now”.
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
- the build output and the service worker (response, version, build state, cache name, precache list, HTML network-first, offline fallback and release via `SKIP_WAITING`),
- the language module in a mock browser: only the selected language at start, only the new one on change, fallback to English on errors,
- license headers and security headers of the server.

The Node tests cover core logic (growing, water, shade, light profile and light types, rationed water, heat and cold stress, rules, scoring, migration), storage (limit, export/import, invalid data, name replacement) and the server (allowlist, headers, path traversal).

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
- Copyright: © 2026 Schreber-Manager by Digiseb.
- Every source file has a short header with purpose, copyright holder and SPDX identifier. The UI shows copyright, license, version and the GitHub repository link in the footer; the GitHub link is also in the header.
- No third-party content was used: no music, no foreign images, no foreign fonts, no foreign names. Icons are own inline SVGs or system emojis rendered by the operating system font.
- Anyone who distributes the game or modified versions, or runs it publicly, must follow the GPL terms, in particular making the source code available under the same license.
- The game is a simulation and not legal advice. For a real garden, the law, lease contract and local club statutes apply.

### Transparency

The game was commissioned and curated by a human. The code and texts were created with an AI agent: **Buffy, the coding agent behind Freebuff** (Freebuff Coding Agent). The exact identifier of the underlying language model is managed by Freebuff and is not fixed in the project. Compute came from Freebuff's cloud sandbox. **Thank you to Freebuff for providing the compute and the tools.**

The machine translations should be reviewed by native speakers. The human who commissions and curates the project is responsible for the published release.

### GitHub repository

Repository: <https://github.com/Digiseb/Schreber-Manager>

Intended repository metadata:

- **Description (DE):** Schreber-Manager – Kleingarten-Simulation als Browser-PWA mit Jahreszeiten, Wetter, Wasser, Anbauweisen und BKleingG-Regeln.
- **Description (EN):** Schreber-Manager – allotment garden simulation as a browser PWA with seasons, weather, water, growing methods and German allotment law rules.
- **Homepage:** `https://digiseb.github.io/Schreber-Manager/` (once GitHub Pages is enabled)
- **Topics:** `allotment-garden`, `kleingarten`, `schrebergarten`, `gardening`, `simulation-game`, `browser-game`, `pwa`, `html5`, `javascript`, `i18n`, `gpl-3-0`
