# Changelog

Alle wesentlichen Änderungen an Parzellen-Profi stehen in dieser Datei. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionen folgen [Semantischer Versionierung](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Pflanzenzustand und Pflanzenstatus auf den Feldern: Jede beetbewachsene Kachel zeichnet die Pflanze in ihrer Phase – Steckling (zwei kleine Blätter), Wachstum, Fruchtansatz mit kleinen Früchten, wachsende Früchte, erntereif (große Früchte und ✓) oder vertrocknet (braune, hängende Pflanze). Die Fruchtfarbe richtet sich nach der Kultur; Gründüngung zeigt gelbe Blüten. Ein kleines blaues Zeichen nennt den Wasserbedarf pro Woche (z. B. „💧2,5“). Ein oranges Ausrufezeichen warnt vor etwas Fehlendem (niedrige Gesundheit 31–60, ein trockener Tag, fehlende Nährstoffe bei Starkzehrern auf Fruchtbarkeit 2, zu viel Schatten für sonnenliebende Kulturen), ein rotes Ausrufezeichen markiert ein echtes Problem (Gesundheit ≤ 30, zwei trockene Wochen, Fruchtbarkeit 1 bei Starkzehrern, vertrocknete Pflanze). Die Feldinfo und der Screenreader-Text nennen Phase, Wasserbedarf und alle Warnungen im Klartext; die Legende erklärt beide Ausrufezeichen und das Wasserzeichen. Eine vertrocknete Pflanze bleibt als braunes Gerippe auf dem Beet stehen, bis das Beet geräumt wird.
- Strenge Regeln nach BKleingG: Regelbrüche sind nicht mehr wählbar. Die Mittagsruhe (13–15 Uhr) und die Nachtruhe (20–8 Uhr) gelten immer; Bauen, Räumen, Rasenmähen und Heckenschnitt sind nur von 8 bis 13 und von 15 bis 20 Uhr möglich. Es gibt keinen 20-%-Rabatt und keine neuen Verstöße mehr; der Tageslauf startet um 8:00 Uhr.
- Gewächshaus (2 × 2 Kacheln, 60 €, Gestaltung +3, höchstens eines): Beete direkt daneben dürfen 2 Wochen früher oder später angebaut werden und wachsen 8 % schneller.
- Direkte Feldauswahl: Ein Klick auf ein Feld zeigt alle in diesem Moment möglichen Aktionen als direkte Knöpfe – abhängig von Feld, Jahreszeit und Tageszeit (z. B. Rasen mähen, Hochbeet, Gewächshaus, Pflanze einsetzen). Erst die Pflanze, dann die Anbauweise; nicht erlaubte oder nicht mögliche Aktionen erscheinen nicht. Die früheren Auswahlfelder und der Baubereich sind entfernt.
- Regeln-Panel mit Häkchen für § 1 (Nutzung), § 3 (Parzelle und eine Laube), Vereinsregeln und § 5; zehn Anleitungen in allen Sprachen beschreiben die strengen Regeln, das Gewächshaus und die Feldauswahl.
- Tagesrunde: Jede Spielwoche besteht aus sieben Tagesrunden. Die Uhr zeigt Stunden und Minuten und läuft von 8:00 bis 24:00 Uhr. Das Tempo ist einstellbar und lässt sich pausieren. Jede reale Sekunde bringt 1, 5, 15 oder 60 Spielminuten: langsamste Stufe 1 Sekunde = 1 Spielminute (ein Tag dauert 24 Minuten), schnellste Stufe 1 Sekunde = 1 Spielstunde (ein Tag dauert 24 Sekunden), Standard 15 Spielminuten pro Sekunde (96 Sekunden je Tag).
- Um 24:00 stoppt die Runde automatisch. Bau-, Pflanz- und Gartenaktionen sind gesperrt, bis „Nächste Runde“ den nächsten Tag startet. Nach Tag 7 löst „Nächste Runde“ die Woche auf; nach Woche 52 endet die Saison.
- Sonnenverlauf: Sonnenaufgang und Sonnenuntergang richten sich nach der Jahreszeit (Frühling 6–20, Sommer 5–21, Herbst 7–19, Winter 8–17 Uhr). Die Oberfläche zeigt Tageszeit, Lichtphase und den Sonnenbogen.
- Schatten im Tagesverlauf: Laube und Bäume werfen morgens Schatten nach Westen, mittags nach Norden und abends nach Osten. Nachts werden keine Schatten gezeichnet. Der Schattenwurf für den Wochenertrag bleibt als Referenz erhalten.
- Tagesuhr im Spielstand: Die Uhr enthält jetzt Stunde und Minute. Alte Spielstände ohne Uhr werden beim Laden ergänzt (Tag 1, 8:00, pausiert, Standardtempo 15 Spielminuten pro Sekunde); alte Tempo-Werte außerhalb der neuen Liste fallen auf das Standardtempo zurück.
- Feinkacheln: Das 384-m²-Raster besteht jetzt aus 24 × 16 Kacheln mit je 1 m². Laube (4 × 2, 4 × 4, 6 × 4 Kacheln), Strukturen (2 × 2 Kacheln) und Schattenweiten sind angepasst. Beetkosten, Anbauweisen, Wasserbedarf und Erträge werden je Kachel skaliert; alte 12 × 8-Stände werden beim Laden automatisch auf das feinere Raster erweitert.
- Gartenkreislauf: Auf freiem Gras lassen sich je Kachel eine Blumenwiese (1,50 €) oder Rasen (2 €) säen. Die Blumenwiese blüht ab Woche 2 und lockt Insekten an; ein ab Woche 5 ungemähter Rasen blüht ebenfalls und lockt halb so viele Insekten an. Gemähter Rasen gibt Kompost.
- Insekten und Vögel: Blumenbeete, Teich, blühende Wiese und blühender Rasen liefern Insekten; Vögel folgen aus Insekten und Bäumen. Ab 8 Vögeln halten sie Schnecken fern, je 6 Vögel gibt es einen Gestaltungspunkt (höchstens 4).
- Kompostkreislauf: Kompostplatz, Rasenmahd und Laubkompost (4 Laub → 1 Kompost) füllen das Kompostlager. Im Herbst verlieren Bäume Laub, das als Mulch auf Beeten (20 % weniger Wasser, 5 % mehr Ertrag, Schneckenschutz bis zur Ernte) oder als Kompost dient.
- Holz und Häckselgut: Bäume werden im Winter (Woche 44–52) einmal jährlich beschnitten und liefern 6 Holz. 1 Holz wird zu 2 Häckselgut. Beete lassen sich mit eigenem Material günstiger bauen: Flachbeet mit Holz 2,25 € statt 3 €, Hochbeet mit Holz 10,50 € statt 17,50 €, Hochbeet mit 2 Häcksel 12,25 €. Häckselgut gilt nur für Hochbeete.
- Spielekonzept `docs/concept.de.md` mit Zahlenübersicht, wirtschaftlichen Leitplanken, Roadmap und offenen Ideen; Backlog-Punkte 25–29.
- Texte für Tagesrunde, Lichtphasen, Tempo und „Nächste Runde“ in allen zehn Sprachen; Anleitungen, Tests und Prüfskript erweitert.
- Texte für Gartenkreislauf, Gründecke, Tiere, Laub, Holz und Häckselgut in allen zehn Sprachen; Anleitungen in Abschnitt 3 ergänzt; Prüfskript um neue Platzhalter, Fehlercodes und Ereignis erweitert; Logik-Tests für Gründecke, Kreislauf, Vögel und Normalisierung ergänzt.
- Medaillen: Am Saisonende vergibt der Vorstand bis zu drei Medaillen — „Höchster Ertrag“ (40 von 40 Erntepunkten), „Ökologischster Garten“ (20 Punkte aus Insekten und Vögeln) und „Autarkie“ (10 von 10 Punkten aus Regenwasser, eigenem Kompost, Beet mit eigenem Holz, Beet mit Häckselgut, Laubmulch und Laubkompost). Das Ergebnisfenster zeigt alle drei Medaillen mit Wert, Ziel und „Medaille erhalten“ oder „Nicht erreicht“. Medaillen ändern weder Punktzahl noch Preisgeld.
- Spielstand: neue Zähler in `stats` (`mowings`, `compostApplied`, `woodBeds`, `chipBeds`, `mulchedBeds`, `leavesComposted`) und `result.medals`; alte Ergebnisstände ohne Medaillen werden beim Laden neu berechnet.
- Texte für Medaillen in allen zehn Sprachen; Anleitungen in Abschnitt 7 ergänzt; Prüfskript um die Platzhalter `value` und `target` erweitert; Logik-Test für Medaillen ergänzt.
- Saatgut: Jede Ernte gibt 2 Saatgut derselben Kultur, höchstens 20 je Kultur. Mit eigenem Saatgut sinkt der Anbaupreis auf die reinen Arbeitskosten (Direktsaat 0,35 € statt 0,75 €, Jungpflanzen 0,75 € statt 2,25 €, Reihensaat 0,50 €, Mischkultur 0,60 €, Mulchen 1,60 €, Quadratbeet 1,70 €); ohne eigenes Saatgut gilt der volle Preis. Der Vorrat bleibt für das nächste Jahr erhalten.
- Vorräte und Statistik: Der Bereich Gartenkreislauf zeigt Saatgut je Kultur mit Saisonhinweis sowie die Lagergrenzen für Kompost, Laub, Holz und Häckselgut. Der neue Bereich Statistik zeigt Ernten, Ernteeinheiten, Erntewert, Saatgut (gespeichert, verbraucht, gekauft, im Vorrat), Kompost, Mahden, Laubkompost, Beete aus eigenem Material und Wasserverbrauch; das Ergebnisfenster zeigt dieselben Zeilen als Saisonbilanz.
- Spielstand: `seeds`, neue Zähler `stats.seedsSaved`, `seedsUsed`, `seedsBought` und `result.stats`; alte Stände und Ergebnisstände werden beim Laden ergänzt.
- Texte für Saatgut, Vorräte und Statistik in allen zehn Sprachen; Anleitungen in Abschnitt 4 ergänzt; Prüfskript um neue Platzhalter erweitert; Logik-Test für Saatgut ergänzt.
- Texte für Pflanzenphasen, Warnungen, Wasserbedarf, Legende und vertrocknete Felder in allen zehn Sprachen (470 Schlüssel je Sprache); Anleitungen in Abschnitt 3 ergänzt; Prüfskript um die dynamischen Schlüssel `plant.stage.*` und `plant.alert.*` erweitert; Logik-Tests für Phasen, Warnstufen und vertrocknete Pflanzen ergänzt.

### Geändert

- Vertrocknete Pflanzen verschwinden nicht mehr sofort: Erreicht die Gesundheit 0, bleibt die Pflanze mit `withered: true` auf dem Beet. Sie wächst nicht weiter, braucht kein Wasser, lässt sich nicht ernten oder neu bepflanzen; erst „Feld räumen“ entfernt Beet und Gerippe. Alte Spielstände laden unverändert.
- Anbauregel korrigiert: Das Spiel verlangte bisher 25 % Anbaufläche und bezeichnete das als Vereinssatzung. Das war sachlich falsch. Das BKleingG nennt in § 1 Abs. 1 Nr. 1 keine Prozentzahl; der BGH hält in seinem Urteil vom 17. Juni 2004 (III ZR 281/03) den Charakter der Anlage in der Regel für gewahrt, wenn wenigstens ein Drittel der Fläche dem Anbau von Gartenerzeugnissen für den Eigenbedarf dient. Das Spiel verlangt jetzt 128 von 384 Kacheln (33,3 %), zeigt den Wert mit einer Nachkommastelle an und nennt die Rechtsgrundlage im Regelbereich. Der Vorstandslob greift ab 128 Anbauflächen; die Anleitung nennt die Quelle. Das Regelpanel heißt jetzt neutral „Regeln“.
- Regentonne nur am Regenabfluss: Die Laube hat jetzt einen sichtbaren Regenabfluss an der südöstlichen Dachecke. Eine Regentonne (2 × 2 Kacheln, 300 L) lässt sich nur auf freie Wiese direkt daneben bauen; die erlaubten Plätze sind blau gestrichelt umrandet und der Knopf erscheint nur dort. Andere Stellen lehnt die Spiellogik mit einer eigenen Meldung ab. Bei Wasseranschluss bleibt die Tonne wie bisher gesperrt. Der Wassertank passt weiter überall auf freie Wiese, alte Regentonnen bleiben stehen.
- Karte von oben: Der Gartenplan zeigt das Grundstück als zusammenhängende Draufsicht mit Holzzaun-Rahmen, heller Wiese (kleine Blumen und Grasbüschel, je Kachel leicht versetzt) und dünnen Beetgrenzen statt einzelner Kacheln. Die Laube zeigt ein klares Dach von oben: zwei Dachflächen in Hell und Dunkel, Firstlinie, helle Giebelkanten, Traufkanten und ein Schornstein. Bei gedrehter Laube verläuft der First längs. Das Dach erscheint auch beim Platzieren auf dem Startbildschirm.
- Optik: frische grüne Farbpalette, runde Karten und Buttons mit sanfter Tiefe, klebende Kopfzeile mit Verlauf, Startseite mit gezeichneter Gartenszene, Symbole in den HUD-Karten, größere Pflanzensymbole und weichere Kacheln mit Gras- und Bodenstruktur. Die Farben von Kopfzeile und Hauptknöpfen sind dunkler gewählt, damit weiße Schrift gut lesbar bleibt; `theme-color` ist jetzt `#23804b`.
- Mittagsruhe: Der Schalter auf dem Startbildschirm und in der Rundenleiste ist entfernt; die Rundenleiste zeigt nur noch die festen Ruhezeiten.
- Hohe Hecke (1,8 m) ist nicht mehr baubar. Vorhandene 1,8-m-Hecken aus alten Spielständen werden gemeldet und können auf 1,2 m zurückgeschnitten werden.
- Texte: neue Schlüssel für Feldauswahl, Gruppen, Gewächshaus, Fehlercodes und Regeln in allen zehn Sprachen (454 Schlüssel je Sprache).
- Weniger Text im Seitenpanel: Der Gartenkreislauf zeigt Kompost, Saatgut, Laub, Holz, Häckselgut, Insekten und Vögel als Karten mit Symbol, Wert und Balken; Saatgut erscheint als Chips mit Symbol, Menge und Punkt für „jetzt in Saison“. Lange Erklärungen stehen hinter einem Info-Knopf.
- Texte: kurze Bezeichnungen für die Vorräte und der Info-Knopf in allen zehn Sprachen (437 Schlüssel je Sprache).

### Behoben

- Das Ergebnisfenster zeigte bei „Vereinsregeln“ den Wert „NaN“, weil es `result.rules` statt `result.compliance` gelesen hat. Es zeigt jetzt die Regelpunkte aus `result.compliance`.
- Schraffur für Schatten war nie sichtbar, weil das CSS die Klassen `shade-some`/`shade-heavy` nutzte, das Raster aber `shade-1`/`shade-2` setzt. Das CSS verwendet jetzt die tatsächlich gesetzten Klassen.
- Das Seitenpanel zeigte beim Pausieren nach einem Tageswechsel noch die alte Tageszeit-Beschriftung. Es wird jetzt beim Takt (außer bei Fokus im Panel) und beim Tempowechsel aktualisiert.
- Die Sonnenanzeige brach wegen einer überdeckten Hilfsfunktion ab; behoben, bevor die Funktion ausgeliefert wurde.

## [1.0.0] – 2026-12-24

Erste vollständige Fassung von Parzellen-Profi (Schreber-Manager).

### Hinzugefügt

- Kleingarten-Simulation mit 12 × 8-Raster (384 m²), Laube in drei Größen (8, 16 und 24 m²), drehbar und am Anfang platzierbar.
- Saison von Woche 10 bis 52 mit Frühling, Sommer, Herbst und Winter, sechs Wetterlagen und Wochenberichten.
- 15 Obst-, Gemüse- und Kräuterkulturen mit Anbauzeitfenstern, Wachstumsdauern, Wasserbedarf, Lichtanspruch, Ertrag und Fruchtfolge.
- Sieben Anbauweisen: Direktsaat, Vorzucht, Reihensaat, Mischkultur, Mulchen, Quadratmeterbeet und Gründüngung; dazu Flach- und Hochbeet, Kompost und Bodenfruchtbarkeit.
- Schattenwurf durch Laube und Bäume mit zwei Schattenstufen und Ertragsverlust für sonnenliebende Kulturen.
- Wasseranschluss mit Grundgebühr und Verbrauchskosten oder Regenwasser mit Regentonne, Wassertank und Sammlung über die Laubendachfläche.
- Strukturen wie Obst- und Schattenbäume, Hecken, Bank, Blumenbeet, Kompostplatz, Teich und Wasserspeicher.
- Vereinsregeln mit BKleingG-Grundlage (§ 1, § 3, § 5), Mindestanbaufläche, Heckenhöhe, Mittagsruhe, Vorstandskontrollen, Gunstpunkten und Zufallsereignissen.
- Gartenwettbewerb nach Woche 52 mit vier Wertungsteilen, drei KI-Mitbewerbern und Preisgeldern.
- Spielstände im Browser (Autosave, bis zu 5 benannte Stände), JSON-Export und -Import mit Strukturprüfung, Fehlermeldungen und Migration alter Stände.
- PWA mit Manifest, Service Worker, selbst erzeugten Icons und Offline-Cache; Cache-Version aus `VERSION`.
- Zehn Sprachen (Englisch, Deutsch, Französisch, Spanisch, Italienisch, Polnisch, Türkisch, Russisch, Japanisch, Arabisch) mit nachgeladenen Sprachdateien, Rückfall auf Englisch, Pluralformen und RTL-Unterstützung.
- Anleitungen in allen zehn Sprachen mit einheitlicher Abschnittsstruktur.
- Barrierefreie Bedienung: Tastatursteuerung, sichtbarer Fokus, Sprunglink, Landmarken, Live-Bereich, Textbeschreibungen je Feld, 44 × 44 px Touch-Ziele, reduzierte Bewegung, `forced-colors` und 320 px Breite ohne waagerechtes Scrollen.
- Build-Skript ohne Zusatzpakete, Prüfskript `node scripts/check.js`, Node-Tests und GitHub-Action.
- Lizenz GPL-3.0-only mit vollständigem Lizenztext, Lizenzköpfe in allen Quelldateien, README auf Deutsch und Englisch, BACKLOG und Transparenz-Abschnitt.

### Behoben

- Aufbaubereich für Beete: Die Anbau-Steuerung (Kultur, Anbauweise, Pflanzen-Knopf) wurde nicht aktualisiert, weil das gemeinsame Aktualisieren von Anbau- und Struktur-Steuerung ein Struktur-Auswahlfeld verlangte. Anbau- und Struktur-Steuerung werden jetzt unabhängig voneinander aktualisiert. Vor dem ersten Release bei der Browserprüfung gefunden und behoben.
- Statusmeldung bleibt beim Sprachwechsel nicht in der alten Sprache stehen; die sichtbare Meldung wird geleert und neu angesagt.

[Unreleased]: https://github.com/Digiseb/Schreber-Manager/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Digiseb/Schreber-Manager/releases/tag/v1.0.0
