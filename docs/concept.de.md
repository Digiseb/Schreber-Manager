# Spielekonzept – Der Kleingarten als Kreislauf

Dieses Dokument beschreibt die Spielidee von Schreber-Manager als Ganzes und ist die Grundlage für die Roadmap in `BACKLOG.md`. Es wird mit jedem erledigten Roadmap-Punkt aktualisiert. Der Stand unten nennt, was bereits spielbar ist und was noch offen ist.

- **Stand:** Dezember 2026, Roadmap-Punkte 25–44 umgesetzt. Neu sind das Wetter- und Lichtmodell (Sonnenstunden, Tageslicht, zeitgewichteter Schattenanteil je Feld, drei Lichttypen), die Versorgungs- und Stressmechanik (Teilwassergabe, Nährstoffe, Hitze, Kälte) sowie Anzeige, Berichte, Tests und Dokumentation. Version 1.2.1 (Stand 02.01.2027; Release 1.2.0 vom 29.12.2026), neue Änderungen stehen unter `Unreleased`.
- **Geltung:** Konzept und Umsetzung. Wenn sich Zahlen ändern, werden zuerst `src/core.js` und die Tabelle in diesem Dokument geändert, danach Anleitungen und Tests.

## 1. Leitidee

Schreber-Manager ist eine Kleingarten-Simulation, die den Garten nicht als Sammlung einzelner Kulturen zeigt, sondern als **Kreislauf**. Alles, was im Garten wächst, wächst nicht nur für die Ernte, sondern hat eine zweite Aufgabe: Blumen ernähren Insekten, Insekten ernähren Vögel, Vögel fressen Schädlinge, Gras und Laub werden zu Kompost, Kompost wird zu Bodenfruchtbarkeit, Holz wird zu Beetrahmen und Häckselgut.

Der Spieler erlebt dadurch drei Dinge gleichzeitig:

1. **Anbau:** Kulturen, Anbauweisen, Fruchtfolge, Wasser und Schatten (bestehende Punkte 01–24).
2. **Lebendiger Garten:** Blumenwiese, Rasen, Mahd, Insekten und Vögel als sichtbarer ökologischer Kreislauf.
3. **Stoffkreislauf:** Kompost, Laub, Grasschnitt, Holz und Häckselgut als Rohstoffe, die Geld und Arbeit sparen.

Die Konkurrenz zum Nachbargarten bleibt der sportliche Rahmen: Der Vorstand bewertet Ernte, Gestaltung, Pflege und Regelinhaltung. Der Kreislauf zahlt auf alle vier Bereiche ein, ohne dass ein einzelner Kniff das Spiel entscheidet.

## 2. Spielschichten

| Schicht | Takt | Was der Spieler entscheidet |
| --- | --- | --- |
| Saison | 43 Wochen (10–52) | Anbauplan, Investitionen, Gestaltung, Umgang mit Regeln |
| Woche | ein Wochenwechsel | Wachstum, Wasser, Ereignisse, Gartenkreislauf (Gründecke, Laub, Insekten, Vögel) |
| Tag | 24 Stunden in Minuten, sieben Tage je Woche | Tempo (1–60 Spielminuten je realer Sekunde), Pausen und der sichtbare Sonnen- und Schattenlauf |

Der Wochenwechsel bleibt die wirtschaftliche Recheneinheit. Der Tageslauf ist eine Zeit- und Beobachtungsschicht. Die Gründecke wächst und die Tiere werden zur Wochenauflösung berechnet, damit alle Werte deterministisch, speicherbar und testbar bleiben.

## 3. Der Garten als Ökosystem

### 3.1 Gründecke auf freien Kacheln

Jede freie Gras-Kachel kann eine **Gründecke** tragen. Sie ist kein Bauwerk, belegt also keine 2 × 2-Fläche und zählt nicht als produktive Anbaufläche.

| Gründecke | Saatkosten je Kachel | Saatfenster | Verhalten |
| --- | --- | --- | --- |
| Blumenwiese | 1,50 € | Woche 10–36 | Blüht ab Woche 2, lockt 1 Insekt je Kachel |
| Rasen | 2,00 € | Woche 10–40 | Mähbar ab Woche 2, gibt Kompost; ab Woche 5 blüht er und lockt 0,5 Insekt je Kachel |

- **Säen:** nur auf Gras ohne Gründecke. Auf einer Kachel mit Gründecke meldet das Spiel `error.coverOccupied`; erst „Gründecke entfernen“ (kostenlos) macht den Weg für Beet oder Bauwerk frei.
- **Mähen:** nur Rasen ab zwei Wochen Wuchshöhe, für 0,50 €. Mähen ist Lärmarbeit und nur von 8 bis 13 und von 15 bis 20 Uhr möglich. Die Mahd setzt die Wuchshöhe auf 0 zurück und gibt **1 Kompost**, wenn ein Kompostplatz existiert und Platz im Lager ist. Ohne Platz bleibt der Schnitt auf dem Feld.
- **Blumenwiese mähen** ist nicht erlaubt (`error.notLawn`). Sie wird geräumt, nicht gemäht.
- **Laubmulch** auf einem Beet zählt nicht zur Gründecke, sondern schützt das Beet (siehe 4.3).

### 3.2 Insekten und Vögel

Die Tiere werden jede Woche aus dem Garten gemessen. Es gibt keine versteckten Zufallszahlen; der Spieler kann den Wert aus seinem Plan ablesen.

| Quelle | Insekten |
| --- | --- |
| Blühende Blumenwiese (ab Woche 2) | 1,0 je Kachel |
| Blühender Rasen (ab Woche 5) | 0,5 je Kachel |
| Blumenbeet (Bauwerk) | 2,0 je Beet |
| Teich (Bauwerk) | 1,5 je Teich |

**Vögel** = 0,5 × Insekten + 1,5 × Bäume (Obst- und Schattbaum).

Wirkung:

- **Schnecken:** Ab 8 Vögeln halten die Vögel Schnecken von den Kulturen fern (`event.snail_birds`). Darunter schützen wie bisher Mischkultur, Ringelblumen-Nachbarn und neu Laubmulch.
- **Gestaltung:** Je 6 Vögel gibt es 1 Gestaltungspunkt, höchstens 4 Punkte. Damit lohnt sich eine blühende Randfläche auch für die Wettbewerbsnote.
- **Anzeige:** Der Bereich „Gartenkreislauf“ in der Gartenansicht zeigt Insekten und Vögel jede Woche sowie die Stoffmengen. Die Feldbeschreibung nennt Art und Alter der Gründecke.

### 3.3 Warum die Vögel nicht alles lösen

Die Schwelle von 8 Vögeln entspricht etwa zehn blühenden Wiesenkacheln oder zwei Bäumen mit vier blühenden Kacheln. Das ist erreichbar, kostet aber Fläche und etwas Geduld (zwei Wochen Wachstum). Das Spiel bleibt damit auch ohne Tiere spielbar; der Kreislauf ist ein Vorteil, kein Zwang.

## 4. Der Kompostkomplex

Kompost ist die zentrale Währung des Bodens. Er hebt die Bodenfruchtbarkeit je Beet um 1 Stufe (höchstens 5) und verbessert damit den Ertrag. Das Kompostlager fasst höchstens 10 Einheiten.

### 4.1 Quellen

| Quelle | Menge | Bedingung |
| --- | --- | --- |
| Kompostplatz | +1 Einheit pro Woche | Bauwerk vorhanden, Lager nicht voll |
| Rasen mahden | +1 Einheit | Rasen ab Woche 2, Platz im Lager |
| Laub kompostieren | +1 Einheit je 4 Laub | Kompostplatz vorhanden, Lager nicht voll |
| Heckenschnitt (nur alte Spielstände) | +0,25 Gestaltungspunkt je Kachel | Rückschnitt einer 1,8-m-Hecke auf 1,2 m |
| Nachbar bringt Kompost (Ereignis) | +2 Einheiten | Zufallsereignis, Lager nicht voll |

Es gibt weiterhin nur **einen** Kompostplatz. Das verhindert, dass der Kompost die Wirtschaft dominiert, und entspricht der kleinen Gartenfläche.

### 4.2 Verwendung

- **Kompost ausbringen:** 1 Einheit auf ein Beet, Bodenfruchtbarkeit +1 (bestehend).
- **Gründüngung:** +2 Bodenfruchtbarkeit nach 8 Wochen (bestehend).
- **Laub als Mulch:** siehe 4.3.

### 4.3 Laub im Herbst

- Jeder Baum (Apfel, Birne, Linde) verliert im Herbst (Woche 36–47) **2 Laub pro Woche**. Das Laub kommt in das Materiallager (höchstens 100).
- **Laub kompostieren:** 4 Laub → 1 Kompost am Kompostplatz.
- **Beet mit Laub abdecken:** 1 Laub je Beet. Wirkung bis zur Ernte: 20 % weniger Wasserbedarf, 5 % mehr Ertrag, Schutz vor Schnecken. Nach der Ernte ist das Laub verbraucht.
- Laub verrottet nicht von selbst. Wer im Herbst nicht aufräumt, verliert die Chance auf Mulch und Kompost im nächsten Frühjahr.

## 5. Holz und Häckselgut

### 5.1 Baumschnitt

- Bäume werden im Winter beschnitten: Woche 44–52, einmal je Baum und Jahr.
- Jeder Schnitt liefert **6 Holz** ins Materiallager.
- Außerhalb des Fensters meldet das Spiel `error.pruneSeason`, ein zweiter Schnitt `error.alreadyPruned`.
- Der Schnitt ist kostenlos und erzeugt keinen Lärmverstoß, weil er in der erlaubten Jahreszeit liegt.

### 5.2 Häckseln

- **1 Holz → 2 Häckselgut**, jederzeit im Gartenkreislauf-Bereich.
- Häckselgut ist ein Baustoff, kein Brennstoff: Es ersetzt gekaufte Beetfüllung.

### 5.3 Beetbau mit eigenem Material

| Beet | Ohne Material | Mit 1 Holz | Mit 2 Häckselgut |
| --- | --- | --- | --- |
| Flachbeet | 0,00 € | nicht nötig | nicht erlaubt |
| Hochbeet | 17,50 € | 10,50 € (−40 %) | 12,25 € (−30 %) |

- Der Preisvorteil gilt je Kachel für Hochbeete. Flachbeete werden mit dem Spaten umgegraben und kosten kein Geld. Bauen ist leise und von 8 bis 20 Uhr möglich, auch in der Mittagsruhe.
- Fehlt Material, meldet das Spiel `error.noWood` oder `error.noChips`; Häckselgut für ein Flachbeet wird mit `error.chipsRaisedOnly` abgelehnt.
- Ein Beet speichert sein Baumaterial (`bedMaterial`) für die Anzeige. Es ändert die Erträge nicht, sondern nur den Baupreis.

### 5.4 Mengen im Gleichgewicht

Ein Baum liefert im Winter 6 Holz. Damit lassen sich sechs Flachbeete oder ein Hochbeet plus zwei Flachbeete günstiger bauen, oder drei Hochbeete mit Häckselgut füllen. Das ist ein spürbarer, aber begrenzter Vorteil: Holz gibt es nur einmal im Jahr, und junge Gärten müssen erst Bäume pflanzen und bis zum Winter wachsen lassen. Wer zu spät pflanzt, hat im ersten Jahr kein Holz.

## 6. Zahlenübersicht

| Größe | Wert |
| --- | --- |
| Raster | 24 × 16 Kacheln, 1 m² je Kachel, 384 m² |
| Blumenwiese säen | 1,50 €, Fenster Woche 10–36 |
| Rasen säen | 2,00 €, Fenster Woche 10–40 |
| Rasen mähen | 0,50 €, ab 2 Wochen Wuchs, 1 Kompost |
| Blüte Blumenwiese / Rasen | ab Woche 2 / ab Woche 5 |
| Insekten | Wiese 1, Rasenblüte 0,5, Blumenbeet 2, Teich 1,5 |
| Vögel | 0,5 × Insekten + 1,5 × Bäume |
| Vogelschutz gegen Schnecken | ab 8 Vögeln |
| Gestaltung durch Vögel | 1 Punkt je 6 Vögel, höchstens 4 |
| Laub je Baum und Herbstwoche | 2 |
| Laub kompostieren | 4 Laub → 1 Kompost |
| Laubmulch je Beet | 1 Laub, −20 % Wasser, +5 % Ertrag, Schneckenschutz |
| Baumschnitt | Woche 44–52, einmal je Baum, 6 Holz |
| Häckseln | 1 Holz → 2 Häckselgut |
| Beet mit Holz | Flachbeet 2,25 €, Hochbeet 10,50 € |
| Hochbeet mit Häckselgut | 12,25 € |
| Kompostlager | höchstens 10 Einheiten |
| Materiallager | je Stoff höchstens 100 |

Alle neuen Felder sind Teil des Spielstands der Version 1 (`materials`, `garden` und Felder je Kachel). Alte Stände laden mit Material 0, ohne Gründecke und mit neu berechneten Tierwerten.

### 6.1 Medaillen

Am Saisonende vergibt der Vorstand drei Medaillen. Sie ändern weder Punktzahl noch Preisgeld und sind eine Auszeichnung, kein Geld.

| Medaille | Ziel | Wert im Ergebnis |
| --- | --- | --- |
| Höchster Ertrag | 40 von 40 Erntepunkten (Erntewert ab 280) | Erntepunkte aus der Erntewertung |
| Ökologischster Garten | 20 Punkte | Insekten plus Vögel am Saisonende |
| Autarkie | 10 von 10 Punkten | Regenwasser 2, eigener Kompost bis 3, Beet mit eigenem Holz 2, Beet mit Häckselgut 1, Laubmulch 1, Laubkompost 1 |

Das Ergebnis speichert `result.medals` als Liste aus `id`, `value`, `target` und `earned`. Die Zähler dafür stehen in `stats` (`mowings`, `compostApplied`, `woodBeds`, `chipBeds`, `mulchedBeds`, `leavesComposted`). Alte Ergebnisstände ohne Medaillen werden beim Laden aus dem Stand neu berechnet. Das Ergebnisfenster zeigt alle drei Medaillen mit Wert, Ziel und dem Text „Medaille erhalten“ oder „Nicht erreicht“, damit die Auszeichnung nicht nur an Farbe oder Symbol erkennbar ist.

### 6.2 Saatgut und Statistik

- **Saatgut ernten:** Jede Ernte einer Kultur gibt 2 Saatgut derselben Kultur, höchstens 20 je Kultur. Der Vorrat bleibt über den Winter und bis in das nächste Jahr erhalten.
- **Eigenes Saatgut spart Geld:** Hat der Spieler Saatgut einer Kultur, verbraucht das Anbauen 1 Saatgut und es bleiben nur die Arbeitskosten. Der Saatgutanteil je Anbauweise: Direktsaat 0,40 €, Jungpflanzen 1,50 €, Reihensaat 0,50 €, Mischkultur 0,65 €, Mulchen 0,40 €, Quadratbeet 0,80 €. Der Rest des Preises ist Arbeit. Ohne eigenes Saatgut gilt der bisherige Preis.
- **Anzeige:** Der Bereich Gartenkreislauf zeigt Saatgutbestand, je Kultur die Menge und ob sie jetzt in Saison ist, dazu die Lagergrenzen (Kompost 10, Material 100, Saatgut 20 je Kultur). Der Bereich Statistik zeigt Ernten, Ernteeinheiten, Erntewert, Saatgut (gespeichert, verbraucht, gekauft, im Vorrat), Kompost, Mahden, Laubkompost, Beete aus eigenem Material und Wasserverbrauch. Das Ergebnisfenster zeigt dieselben Statistikzeilen als Saisonbilanz.
- **Kein Geld aus dem Nichts:** Eigenes Saatgut senkt nur Kosten; es gibt kein Bargeld aus. Die Startausstattung bleibt 700 € ohne Startsaatgut.

### 6.3 Strenge Regeln nach BKleingG

Das Spiel unterscheidet gesetzliche Regeln (BKleingG) und Vereinsregeln. Beide werden durchgesetzt; es gibt keinen Schalter und keinen Rabatt für einen Regelbruch. Die Anbauregel folgt § 1 Abs. 1 Nr. 1 BKleingG in der Auslegung des BGH (Urteil vom 17. Juni 2004, III ZR 281/03): Das Gesetz selbst nennt keine Prozentzahl; der BGH hält den Charakter einer Kleingartenanlage in der Regel für gewahrt, wenn wenigstens ein Drittel der Fläche zum Anbau von Gartenerzeugnissen für den Eigenbedarf genutzt wird. Das Spiel setzt deshalb 128 von 384 Kacheln (33,3 %) an.

| Bereich | Regel im Spiel | Grundlage |
| --- | --- | --- |
| Nutzung | nicht erwerbsmäßige gärtnerische Nutzung für Eigenbedarf und Erholung, kein Verkauf für Gewinn | § 1 BKleingG |
| Parzelle | 384 m² (24 × 16 Kacheln), unter der Sollgrenze von 400 m² | § 3 Abs. 1 BKleingG |
| Laube | eine Laube, 8/16/24 m², nicht zum dauernden Wohnen | § 3 Abs. 2 BKleingG |
| Pacht | nicht berechnet; die Anleitung erklärt die Grenze der ortsüblichen Pacht | § 5 BKleingG |
| Anbaufläche | mindestens ein Drittel (128 von 384 Kacheln, 33,3 %) produktiv | § 1 BKleingG, ausgelegt durch BGH, Urteil vom 17.06.2004 – III ZR 281/03 (das Gesetz nennt keine Prozentzahl) |
| Hecke | höchstens 1,2 m; höhere Hecken lassen sich nicht bauen | Vereinsregel |
| Ruhezeiten | Mittagsruhe 13–15 Uhr, Nachtruhe 20–8 Uhr; leise Arbeiten (Bauen, Pflanzen, Gießen, Räumen, Ernten) 8–20 Uhr, auch in der Mittagsruhe; Lärmarbeiten mit Motor (Mähen, Heckenschnitt, Häckseln) nur 8–13 und 15–20 Uhr; kein Rabatt, kein Verstoßzähler | Vereinsregel |
| Gewächshaus | höchstens eines, 1 bis 10 Kacheln (1 m² pro Kachel, höchstens 10 m²), 15 € pro Kachel, Gestaltung +3; jede Kachel ein bepflanzbares Hochbeet; Erweitern nur angrenzend; Regen wirkt innen nicht, Sonne bringt bis zu 25 % Wachstum und bis zu 30 % mehr Wasserbedarf; Kulturverträglichkeit; angrenzende Beete 2 Wochen früher oder später, 8 % schnelleres Wachstum | Vereinsregel |

- **Alte Spielstände:** Eine 1,8-m-Hecke aus früheren Versionen bleibt erhalten, wird als Problem gemeldet und kann auf 1,2 m zurückgeschnitten werden. Der Verstoßzähler bleibt für die Statistik erhalten, löst aber keine neuen Verstöße mehr aus.
- **Tempo und Spielzeit:** Das Spiel startet an Tag 1 um 8:00 Uhr mit „1 s = 1 s“; eine reale Sekunde ist eine Spielsekunde. Mit „1 s = 1 Min.“ bringt jede reale Sekunde eine Spielminute (60 Spielsekunden), mit „1 s = 1 Std.“ eine Spielstunde (3600 Spielsekunden); die Tageszeit läuft entsprechend weiter. Mit „1 s = 1 Tag“ springt die Uhr je reale Sekunde um einen ganzen Tag weiter, die Tageszeit bleibt gleich (z. B. 8:00). „Pause“ hält die Uhr an. Bau-, Pflanz- und Gartenaktionen sind nur möglich, solange das Spiel läuft und die Tageszeit die Aktion erlaubt; die Oberfläche nennt den Grund bei Pause. Einkäufe im Baumarkt (Werkzeuge, Saatgut, Versicherungen) richten sich dagegen nach den Öffnungszeiten Montag bis Samstag 9–18 Uhr und gehen auch bei pausiertem Spiel (siehe 6.21). Nach Tag 7 löst die Uhr automatisch die Woche mit `advanceWeek` auf; nach Woche 52 endet die Saison, im freien Spiel beginnt das nächste Jahr (siehe 6.19). Die Uhr zeigt Tag, Stunde, Minute und Sekunde. Geladene und importierte Stände starten pausiert.
- **Keine Abweichung:** Nicht erlaubte Aktionen erscheinen gar nicht erst in der Auswahl. Ein Gewächshaus ist nur einmal baubar; Bäume und Beete direkt daneben folgen der verschobenen Anbauzeit.

### 6.4 Direkte Feldauswahl

Ein Klick oder Tipp auf ein Feld öffnet in der Gartenansicht im Feldpanel die Liste aller jetzt möglichen Aktionen als direkte Knöpfe, gruppiert nach Bauen, Bauwerke, Säen, Pflanzen und Pflege. Die Liste filtert nach Feldzustand, Jahreszeit (Anbauzeitfenster), Tageszeit (Ruhezeiten: Lärmfenster, Mittagsruhe für leise Arbeiten offen) und Bestand (z. B. kein zweites Gewächshaus, nur verfügbares Material).

- **Pflanze zuerst:** Ein Klick auf eine Pflanze zeigt nur die erlaubten Anbauweisen mit Preis und einen Knopf „Andere Pflanze wählen“; ein weiterer Klick pflanzt.
- **Schmale Bildschirme:** Unter 900 px scrollt die Seite die Auswahl automatisch ins Feldpanel, außer beim Klick auf die Laube.
- **Keine Auswahlfelder:** Die früheren Select-Felder und der Baubereich sind entfernt; die Auswahl besteht aus echten Knöpfen mit mindestens 44 × 44 px und Tastaturfokus.

### 6.5 Gartenplan von oben

Der Gartenplan zeigt das Grundstück wie von oben, damit der Spieler den Garten als zusammenhängende Fläche liest und nicht als Sammlung einzelner Kacheln.

- **Rahmen und Fläche:** Ein Holzzaun umschließt das 24 × 16-Raster. Die Kacheln haben keine Fugen und keine runden Ecken mehr; ihre dünnen Grenzen zeigen weiter, welches Feld ein Klick trifft.
- **Helle Wiese:** Freie Flächen sind eine helle Wiese mit kleinen Blumen und Grasbüscheln. Die Muster sind je Kachel leicht versetzt, damit die Fläche lebendig wirkt. Blumenwiese (gelb) und Rasen (mit Mähstreifen) bleiben eigene Gründecken.
- **Laubendach:** Die Laube wird als Dach von oben gezeichnet: helle und dunkle Dachfläche, Firstlinie, helle Giebelkanten an den Enden des Firsts, dunkle Traufkanten und ein Schornstein. Der First läuft bei waagerechter Laube quer und bei gedrehter Laube längs. Das Dach ist CSS, keine Bilddatei, und erscheint auch beim Platzieren.
- **Barrierefreiheit:** Die Laube bleibt ein Knopf mit Beschreibung, Fokusrahmen und Auswahlmarkierung; Schatten, Tagesphasen und die Zeichen für „erntereif“ und „durstig“ bleiben sichtbar.

### 6.6 Regentonnen am Regenabfluss

- **Ein Abfluss pro Dach:** Die Laube hat genau einen Regenabfluss an der südöstlichen Dachecke. Er ist auf der Karte als kleines rundes Rohr mit blauem Kern gezeichnet und dreht sich mit der Laube.
- **Nur direkt daneben:** Eine Regentonne belegt 2 × 2 Kacheln und lässt sich nur auf freier Wiese bauen, die direkt an den Abfluss grenzt. Das sind bis zu vier Plätze (zwei unterhalb, zwei rechts daneben). Die erlaubten Kacheln sind blau gestrichelt umrandet, solange die Versorgung Regenwasser ist. In der Feldauswahl erscheint „Regentonne“ nur an diesen Plätzen; überall sonst fehlt der Knopf.
- **Kauf im Baumarkt:** Regentonnen stehen nicht mehr direkt zum Bauen bereit. `buyBarrel(state)` kauft eine Tonne im Baumarkt für `STRUCTURES.rain_barrel.cost` (35 €) und legt sie in `state.barrels` (0–9999); der Kauf verlangt geöffneten Markt (`shopClosed`) und genug Budget (`noMoney`) und meldet `kind: 'barrel'`. `buildStructure(state, idx, 'rain_barrel')` braucht eine Tonne im Lager (sonst `noBarrel`) und verbraucht sie beim Aufstellen; der Aufbau kostet kein Geld. Kampagnen setzen Tonnen weiter ohne Lager direkt per `campaignStructure`.
- **Abbau:** `clearCell` eines Regentonnen-Ankers gibt eine Tonne zurück ins Lager (`barrelReturned`, Meldung `status.barrelReturned`); der Abbau kostet kein Geld.
- **Schutz in der Kernlogik:** `rainBarrelSpot` prüft Versorgung, Nähe zum Abfluss und freie Wiese; `buildStructure` lehnt jede andere Stelle mit `error.rainBarrelDownpipe` ab. Bei Wasseranschluss bleibt es bei `error.rainOnly`.
- **Alte Spielstände und Tank:** Regentonnen aus früheren Ständen bleiben stehen und zählen weiter mit. Der Wassertank (1000 L) ist nicht an den Abfluss gebunden und passt überall auf freie Wiese.
- **Sammelmenge:** Die Regensammlung bleibt die Laubendachfläche in m² × Regen in mm × 0.8. Jede Tonne fasst 300 L; die Tonnen bestimmen nur die Speichermenge.

### 6.7 Pflanzenzustand und Pflanzenstatus

Jede Beetkachel mit Pflanze zeigt von oben, wie die Pflanze steht. Die Zeichnung ist ein pflanzenartspezifisches Inline-SVG, keine Fremdbilder, mit runden Blättern, klaren Farben und eigenen Fruchtfarben je Kultur. Die Pflanzenart folgt der Kultur: Wurzel (Radieschen, Möhre, Kartoffel, Zwiebel, Kohlrabi), Blatt (Salat, Spinat), Frucht (Tomate, Buschbohne), Ranke (Gurke, Zucchini, Erbse, Kürbis), Kraut (Kräuter) und Blüte (Ringelblume, Gründüngung).

| Phase | Anteil der Wachstumswochen | Darstellung |
| --- | --- | --- |
| Steckling | unter 20 % | zwei bis vier runde Blätter, kurzer Stängel |
| Wachstum | 20 % bis unter 55 % | mehr und größere Blätter |
| Fruchtansatz | 55 % bis unter 80 % | Knospen oder kleine Früchte, bei Blütenpflanzen erste Blüten |
| Frucht wächst | 80 % bis unter 100 % | größere Früchte oder mehr Blüten |
| Erntereif | ab 100 % | volle Pflanze mit großen Früchten oder Blüten, Glanzstern und ✓ |
| Vertrocknet | Gesundheit 0 | braune, hängende Blätter und Stängel |

Gründüngung und Ringelblume zeigen gelbe bzw. orange Blüten; Wurzeln sitzen als runde Knolle am Boden, Blattkulturen als Rosette. Reife Pflanzen bekommen einen kurzen Glanz. Im Wind wiegen sich die Pflanzen leicht; über blühenden Wiesen, Rasenflächen und Blumen flattern Bienen und Schmetterlinge. Diese Animationen laufen nur bei `prefers-reduced-motion: no-preference`. Auch die Symbole für Blumenwiese und Rasen sind eigene Inline-SVGs (Gras, Klee, Blüten) statt Emoji, ebenso die Pflanzen in der Kulturauswahl und bei den Saatgut-Chips. Unter der Pflanze sitzt ein kleines blaues Wasserzeichen mit dem Wasserbedarf pro Woche (z. B. „💧2,5“; die Feldinfo nennt Liter und Woche ausgeschrieben). Vertrocknete Pflanzen zeigen kein Wasserzeichen.

Ein Ausrufezeichen oben links fasst den Zustand zusammen:

| Stufe | Bedeutung | Regeln |
| --- | --- | --- |
| Orange `!` | Warnung: etwas fehlt | Gesundheit 31–60, ein trockener Tag, Fruchtbarkeit 2 bei Starkzehrern, Schatten für sonnenliebende Kulturen |
| Rot `!` | Problem: jetzt handeln | Gesundheit ≤ 30, zwei trockene Wochen, Fruchtbarkeit 1 bei Starkzehrern, Pflanze vertrocknet |

Bei mehreren Meldungen zeigt die Kachel die schwerste Stufe; die Feldinfo listet jede Meldung einzeln auf. Die Unterscheidung hängt nicht allein an der Farbe: Das Ausrufezeichen, die Umrandung der Kachel und die Klartextzeilen in der Feldinfo und im Screenreader-Text tragen dieselbe Information.

Eine Pflanze, deren Gesundheit auf 0 fällt, wird nicht mehr still entfernt. Sie bleibt als vertrocknetes Gerippe auf dem Beet (`withered: true`), wächst nicht weiter, braucht kein Wasser und lässt sich weder ernten noch überpflanzen. Erst „Feld räumen“ entfernt Beet und Gerippe; danach ist das Beet wieder frei. Das gilt auch für Gründüngung. Alte Spielstände kennen das Merkmal nicht und laden mit `withered: false`.

### 6.8 Grafik: Sonniger Storybook-Garten

Die Oberfläche folgt der Richtung „Sonniger Storybook-Garten“: Creme-Hintergrund, sattes Garten-Grün, Korallenrot und Sonnengelb als Akzente. Karten haben 20–24 px Rundung, eine helle Oberkante, weiche farbige Schatten und je Karte eine eigene Akzentfarbe (Wetter gelb, Budget orange, Wasser blau, Garten grün, Bericht sonnig gelb). Kopfzeile und Hauptknöpfe bleiben dunkel genug für weiße Schrift; alle Farben stehen als CSS-Variablen in `styles.css`.

Die Gartenkarte ist die Bühne: Gras hat weiche Farbflecken, helle Lichtinseln und ein leichtes Raster. Beete tragen einen Holzrahmen mit sichtbarer Erde und Schatten, Hochbeete stehen höher. Das Laubendach hat zwei Schindelflächen, einen Grat, helle Traufbretter, Schornstein, Regenrohr und Schlagschatten an Süd- und Ostkante. Das ausgewählte Feld hebt sich an, bekommt einen gelben Leuchtring und ein kleines Vorschau-Plus. Morgen und Abend legen ein warmes Licht über den Rasen, nachts liegt ein kühles Blau auf der Karte; das leistet reines CSS über `data-phase`.

Pflanzen, Bäume, Wiese und Rasen sind eigene Inline-SVGs ohne Emoji (siehe 6.7); Bäume zeigen außerhalb der Erntezeit Blüten und in der Erntezeit Früchte mit Glanz. Animationen (Wiegen, Glanz, Bienen, Schmetterlinge) stehen nur in `prefers-reduced-motion: no-preference`; bei reduzierter Bewegung bleibt die Karte ruhig. `forced-colors` behält Systemränder.

Eine dekorative Wetterebene `#plot-weather` liegt schützend über der Gartenkarte (`aria-hidden`, `pointer-events: none`). Der Sonnenball wandert mit dem Sonnenstand von links nach rechts und sinkt zum Rand hin ab; morgens und abends färben Sonne und Glanz warm, nachts ist die Sonne aus und das kühle Blau bleibt. Bei Bewölkung treiben weiche Wolken, bei Regen und Sturm fallen feine, schräge Regenstreifen, bei Hitze und Trockenheit steigt ein leichtes Flimmern auf. `renderSunPanel` setzt je Aktualisierung `data-weather`, `data-phase` und die Sonnenposition als CSS-Variablen; die Bewegung selbst ist reines CSS. Bei Pause stehen die Animationen still (`animation-play-state: paused`), bei `prefers-reduced-motion: reduce` sind sie aus.

### 6.9 Gießen, Wege und Drittel-Regel

Grundsätzlich wird von Hand gegossen: Der Wochenbedarf jeder Pflanze wird am Wochenende aus dem Regenspeicher und danach aus der Leitung gedeckt. Bei Anschluss wird zuerst gespeichertes Regenwasser verbraucht, erst der Rest kostet Leitungswasser. Der Knopf „Von Hand gießen“ auf einem Beet zieht den Wochenbedarf sofort ab, gibt 8 Gesundheitspunkte und deckt die Woche; danach wird dasselbe Beet nicht doppelt belastet. Regentonnen und Wassertanks sind jetzt bei beiden Wasserquellen erlaubt. Eine Regentonne passt weiterhin nur an den Regenabfluss der Laube; mit Wasseranschluss gesammeltes Regenwasser senkt die Wasserrechnung.

Ein Rasensprenger (2 × 2 Felder, 25 €) bewässert Beete im Umkreis von 2 Feldern und senkt deren Wasserbedarf um 15 %. Er braucht am Rand ein angeschlossenes Netz. Gartenschlauch (3 €) und Erdleitung (6 €) werden Feld für Feld auf freiem Gras verlegt. Das erste Stück muss an die Wasserquelle grenzen (Wasserhahn an der Laube bei Anschluss oder ein Regenspeicher), jedes weitere an ein angeschlossenes Schlauch- oder Rohrfeld. Wird ein mittleres Stück entfernt, verlieren die Felder dahinter den Anschluss; der Rasensprenger bewässert dann nicht mehr. Das Feldinfo zeigt „angeschlossen“ oder „nicht angeschlossen“.

Wege werden auf freiem Gras verlegt: Betonplatten (6 €) und Steinplatten (5 €) sind versiegelt, ein Kiesweg (4 €) ist offen und zählt zur Freizeitfläche. Für die Drittel-Regel gilt: Höchstens ein Drittel der 384 m² (128 Felder) darf versiegelt sein (Laube, Beton- und Steinplatten). Höchstens ein Drittel darf Freizeitfläche sein (Wiese, Rasen, Kiesweg, Bänke, Teich, Blumenbeet, Hecken, Schattenbaum, Kompost, Gewächshaus). Mindestens ein Drittel muss Anbaufläche sein (Beete, Obstbäume, Gewächshaus); diese Regel prüft weiterhin `inspectRules` mit der bisherigen Anbauzählung. Die Bauhandlungen lehnen ein Überschreiten mit `sealedLimit` oder `leisureLimit` ab; alte Stände werden nur gemeldet. Die HUD-Zeile zeigt Anbau, versiegelte Fläche und Freizeitfläche in Prozent.

### 6.10 Werkzeuge und Beetkosten

Ein Flachbeet kostet kein Geld mehr: Es wird mit dem Spaten umgegraben. Für bestimmte Arbeiten wird vorher ein Werkzeug gebraucht. Der Spaten gilt für Flach- und Hochbeete, Wege, Erdleitungen und das Räumen von Feldern; die Harke für Anbau, Gründüngung, Wiese und Rasen; die Schubkarre für Hochbeete, Kompost und Mulch; die Heckenschere für den Schnitt der hohen Hecke; die Säge für Baumschnitt und Häckseln; der Rasenmäher fürs Mähen. Fehlt das Werkzeug, lehnt die Aktion mit `toolMissing` ab; ist es kaputt, mit `toolBroken`. Jedes Werkzeug hat einen Zustand von 0 bis 100 %. Jede passende Arbeit senkt ihn langsam: Spaten 0,25, Harke 0,2, Schubkarre 0,3, Heckenschere 0,4, Säge 0,5, Rasenmäher 0,35 Punkte je Einsatz. Der Baumarkt verkauft nur neue Werkzeuge zum vollen Neupreis (Spaten 18 €, Harke 12 €, Schubkarre 35 €, Heckenschere 15 €, Säge 20 €, Rasenmäher 60 €); sie starten bei 100 %. Gebrauchte Werkzeuge (40 %) leiht der Baumarkt über `borrowTool(state, id)` für `LOAN_DAYS = 14` Spieltage gegen eine Leihgebühr von 1–6 € aus (Spaten 2, Harke 1, Schubkarre 4, Heckenschere 2, Säge 2, Rasenmäher 6 €); `buyTool(state, id, 'used')` meldet `toolNotForSale`. Ein geliehenes Werkzeug trägt `loanDays` und `quality: 'used'`; `advanceLoans(state, days)` zählt die Resttage bei jedem Tageswechsel herunter und gibt es bei 0 zurück (`returnedTools`, Meldung `status.loanEnded`). Ausgeliehenes Werkzeug lässt sich nicht verkaufen, nicht aufarbeiten (`toolLoaned`) und nicht für Gesuche abgeben; Bruch und Diebstahl beenden die Leihe ohne Ersatz oder Erstattung. Der Gebrauchtpreis `usedCost` bleibt für Kleinanzeigen, Ersatzgeräte und Versicherung. Neues Werkzeug hält 2,5-mal so lange wie gebrauchtes; bei 0 % ist es kaputt: Ist ein passendes Ersatzgerät in `state.spares`, übernimmt automatisch das mit dem höchsten Zustand als eigenes Werkzeug (Qualität „gebraucht“) und belegt weiterhin denselben Lauben-Stellplatz; alle übrigen Ersatzgeräte bleiben im Inventar. Ohne passendes Ersatzgerät muss es als neues Werkzeug ersetzt werden. Der Bereich „Baumarkt“ zeigt Zustand, Qualität, Leihstatus (Resttage) sowie die Knöpfe „Neu“ (Kauf) und „Ausleihen“; der Hinweis `tools.hint` erklärt, dass es nur neue Werkzeuge zu kaufen gibt und gebrauchte für 14 Tage ausgeliehen werden. Ein Werkzeug bricht erst nach der Arbeit, die es erledigt hat; die Meldung nennt den Bruch und bei automatischem Tausch den Zustand des übernommenen Ersatzgeräts. Alte Stände ohne Werkzeugfeld erhalten gebrauchtes Werkzeug geschenkt; freie Stände aus der Zeit vor der ersten-Woche-Führung (ohne `firstWeek`), in denen nie ein Werkzeug gekauft wurde, erhalten beim Laden ebenfalls gebrauchtes Startwerkzeug, damit Beete möglich bleiben. Neue freie Spiele starten ohne Werkzeug, Kampagnen mit neuem Werkzeug. Fehlt ein Werkzeug, nennt `error.toolMissing` zusätzlich den Baumarkt als Bezugsort.

### 6.11 Gewächshaus als bepflanzbares Hochbeet

Das Gewächshaus besteht aus 1 bis 10 Kacheln (1 m² pro Kachel, höchstens 10 m²) und braucht je Kachel eine Gewächshaus-Kachel aus dem Lager (im Baumarkt 15 €); es gibt weiterhin höchstens eines und einmal 3 Gestaltungspunkte. Die erste Kachel baust du auf freiem Gras, jede weitere Kachel muss orthogonal an eine vorhandene Gewächshaus-Kachel angrenzen und wird über `extendGreenhouse` mit einer weiteren Kachel aus dem Lager ergänzt. Jede Kachel ist ein bepflanzbares Beet (`kind: 'bed'`, `greenhouse: true`, `raised: true`, `structure: 'greenhouse'`, `structureAnchor`). Du säst, pflanzt, gießt, erntest, kompostierst, mulchst und säst Gründüngung darauf wie auf einem Hochbeet; die Anbauweisen, Fruchtfolge, Nachbarn, Laubmulch, Rasensprenger und Handgießen gelten unverändert. Die Anbauzeit der eigenen Kacheln und der angrenzenden Beete verschiebt sich um 2 Wochen; Beete direkt daneben wachsen außerhalb des Glases weiterhin 8 % schneller. Die eigenen Gewächshaus-Kacheln bekommen diesen Nachbarschaftsbonus nicht doppelt.

- **Regen und Bewölkung:** Innen zählt der Wetterfaktor für den Wasserbedarf nicht (`waterNeedFor` ignoriert `weather.waterMul`). Der Bedarf ist `def.water × method.waterMul / 4 × 1,15 (Glas) × 1,2 (Hochbeet) × (1 + 0,30 × Sonne)`, dazu Laubmulch (20 % weniger) und Rasensprenger (15 % weniger). Auch in Regenwochen musst du also gießen; gespeichertes Regenwasser und Leitungswasser werden wie gewohnt verbraucht. Regen und Wolken geben innen weder Wachstumsbonus noch -malus.
- **Sonne:** Als Sonnenwoche zählen Wochen mit `sunShare >= 0,7` (sonnig 0,82, Hitze 0,86, Trockenheit 0,80). Die Sonne innen ist `clamp(lightShare, 0, 1)` des Feldes; Schatten von Bäumen oder Laube mindert sie. Der Wasserbedarf steigt um bis zu 30 %, das Wachstum um bis zu 25 %. Die Wachstumsrate innen ist `method.growMul × lightFactor × nutrientGrowth × (1 + 0,25 × Sonne) × Kulturfaktor × 1,08 (Hochbeet)`; der Wetter-Wachstumsfaktor, Sturmschäden und Kältestress werden innen ignoriert. Hitze- und Lichtstress werden weiterhin geprüft.
- **Kulturen:** Wärmeliebende, fruchtende und Kräuterpflanzen gedeihen besser: `heat: 'high'`, Familie `fruiting`, Kräuter, Buschbohne und Ringelblume mit +15 % Wachstum und +10 % Ertrag. Kühle Kulturen mit `heat: 'low'` (Radieschen, Salat, Spinat, Erbse) wachsen und tragen 10 % weniger. Alle übrigen Kulturen bleiben neutral. Der Ertrag innen ist der Hochbeet-Ertrag (×1,12) mal Kulturfaktor (1,10 / 0,90 / 1,0).
- **Räumen und alte Stände:** Räumst du eine bepflanzte Gewächshaus-Kachel, wird nur die Pflanze entfernt (kostenlos); die Kachel bleibt. Eine leere Kachel entfernst du kostenlos und bekommst sie ins Lager zurück; die übrigen Kacheln bleiben dasselbe Gewächshaus, und der Anker wandert zur ersten verbleibenden Kachel. Erst die letzte Kachel entfernt das Gewächshaus. Alte Spielstände mit Gewächshaus-Struktur werden beim Laden in Gewächshaus-Beete umgewandelt (aus dem alten 2 × 2-Block werden vier Kacheln); unvollständige Blöcke bleiben als kleinere Gewächshäuser erhalten, mehr als 10 Kacheln werden auf 10 gekürzt.

### 6.12 Beetabdeckungen, Schneckeninvasion und Spätfrost

Beete lassen sich mit einem Schutznetz oder einer Schutzplane abdecken (`cell.bedCover`: `null`, `net` oder `tarp`). Netz (6 €) und Plane (8 €) kaufst du im Baumarkt; Auflegen verbraucht die Ware aus dem Lager, Entfernen gibt sie zurück ins Lager und ist kostenlos, braucht kein Werkzeug und ist wie alle Beetarbeiten von 8 bis 20 Uhr erlaubt. Ein Gewächshaus braucht keine zusätzliche Abdeckung. Alte Spielstände ohne diese Felder werden beim Laden auf `null` gesetzt.

- **Schutznetz (`net`):** Hält Kohlschädlinge fern. Das Ereignis `pest_cabbage` (Wochen 14–36, befallt Kohlgewächse der Familie `brassica`) trifft ein Beet mit Netz oder Gewächshaus nicht; stattdessen meldet der Bericht `pest_net` ohne Schaden. Gegen Schnecken, Kälte und Sturm hilft das Netz nicht.
- **Schutzplane (`tarp`):** Schützt vor Kältestress, Sturmschäden und Schnecken. Regen zählt für den Wasserbedarf nicht (wie im Gewächshaus), einen Sonnenbonus gibt es nicht; der Bedarf ist `def.water × method.waterMul × Schattenfaktor / 4` und muss von Hand gedeckt werden.
- **Schneckeninvasion:** Ein Zufallsereignis in den Wochen 16–38 (nur wenn `state.snails` 0 ist und Kulturen stehen) setzt `state.snails` auf 2 Wochen. Jede Woche kostet jede ungeschützte Kultur 12 Gesundheitspunkte (`SNAIL_DAMAGE`); geschützt sind Gewächshaus, Plane, Mischkultur, ein Ringelblumen-Nachbar, Laubmulch und mindestens 8 Vögel. Danach sinkt `state.snails` um 1. Maßnahmen bei laufender Invasion: „Schnecken absammeln“ ist kostenlos und senkt `state.snails` um 1; „Schneckenkorn streuen“ verbraucht eine Packung Schneckenkorn aus dem Lager (im Baumarkt 12 €) und setzt `state.snails` auf 0. Ohne Invasion melden beide `error.noSnails`.
- **Weitere Zufallsereignisse:** Das bisherige Einzelereignis `snail` bleibt. Neu sind `ladybugs` (Wochen 14–36: +8 Gesundheit für alle Pflanzen, höchstens 100), `mild_rain` (bei Regenversorgung und freiem Speicher: +bis zu 25 L), `pest_cabbage` / `pest_net` (siehe Netz) und `snail_invasion`. Gezogen wird weiterhin genau ein Ereignis je Woche.
- **Spätfrost und Kalk:** In Woche 12 kann Spätfrost mit 55 % Wahrscheinlichkeit auftreten (`rand(seed, 1201, 12) < 0,55`). Ein Apfel- oder Birnbaum mit gekalktem Stamm (`whitewashed`) schützt seine Blüten und meldet `frost_protected`. Ein ungekalkter Baum setzt `frostLost` auf alle vier Baumteile, meldet `late_frost` und liefert in diesem Jahr keine Obsternte: `isHarvestable` ist falsch und `harvest` meldet `error.noFruitThisYear`. „Stamm kalken“ verbraucht 1× Kalk aus dem Lager (im Baumarkt 4 €), braucht kein Werkzeug, ist nur bei laufendem Spiel und 8–20 Uhr erlaubt und setzt `whitewashed` auf alle Baumteile; ein bereits gekalkter Baum meldet `error.alreadyWhitewashed`, ein erfrorener `error.noFruitThisYear`, ein anderer Untergrund `error.notTree`.

### 6.13 Spieldatum und Arbeitsjahre

Die Uhr im Sonnenpanel zeigt neben der Uhrzeit immer das aktuelle Spieldatum an (`#sun-date`). Ein neues Gartenjahr beginnt immer am 1. Januar des ersten Arbeitsjahres; jede Spielwoche zählt sieben Tage, jeder Spieltag einen Tag. Die zentrale Funktion `gameDate(state)` berechnet aus `state.startWeek`, `state.week`, `state.clock.day` und `state.year` den Tag im Monat, den Monat und das Arbeitsjahr (ohne Schaltjahre, 365 Tage je Jahr). Die Jahre sind reine Arbeitsjahre („1. Jahr“, „2. Jahr“) und tragen keine Kalender- oder Jahrtausendzahlen. Die Monatsnamen stehen in allen zehn Sprachen als eigene Textschlüssel (`date.month.1` bis `date.month.12`); das Format heißt `date.format` mit den Platzhaltern `{day}`, `{month}` und `{year}`. Ein neues Spiel startet am 1. Januar, 1. Jahr, Tag 1 um 8:00 Uhr.

### 6.14 Laube: Schuppen-Ausbau, Stellplätze und Innenraum

Die Laube ist mehr als ein Dach: Sie lässt sich nach dem Platzieren schrittweise mit einem Schuppen bis auf die vollen 24 m² ausbauen, und ihr Innenraum beeinflusst Werkzeuge, Saatgut und den Tageslauf. Alte Stände ohne Innenraum werden beim Laden mit leeren Möbeln ergänzt.

- **Ausbau:** `expandLodge` erweitert die Laube in 8-m²-Schritten (klein 8 → mittel 16 → groß 24 m²) mit je 1× Schuppen-Ausbau aus dem Lager (im Baumarkt 160 €). Der neue Streifen muss aus freiem Gras ohne Gründecke bestehen; zuerst wird rechts bzw. unten angebaut, sonst links bzw. oben (dabei wandert die Laube mit). Ist beides blockiert, meldet das Spiel `lodgeExpandBlocked`, ab 24 m² `lodgeMaxArea`. Die Kacheln werden echte Laubenkacheln im Gartenplan; Schatten, Dachfläche für Regen und die Drittel-Regel passen sich automatisch an. Ausbau ist leise Arbeit von 8 bis 20 Uhr.
- **Stellplätze:** Die Laube hat `floor(Fläche / 2) + 2` Boden-Stellplätze (8 m² = 6, 16 m² = 10, 24 m² = 14). Jedes gekaufte Werkzeug belegt 1 Stellplatz, jedes Möbelstück 1 Stellplatz. Ist kein Platz frei, meldet der Werkzeugkauf `noLodgeSpace`. Werkzeuge im Regal belegen keine eigenen Bodenplätze, zählen aber über das Regal (siehe unten).
- **Werkzeugregal (im Baumarkt 45 €, 1 Stellplatz):** Hält bis zu 4 Werkzeuge und gibt deren Bodenplätze frei. Aus 6 Werkzeugen plus Regal werden so 1 + 2 = 3 belegte Plätze statt 6. Die Werkzeugliste zeigt „im Werkzeugregal“ oder „am Boden“.
- **Saatgutregal (im Baumarkt 35 €, 1 Stellplatz):** Erhöht die Saatgutlagerung je Kultur um 10 auf höchstens 30 (`seedCapacity`). Die Ernte und alte Spielstände nutzen die erhöhte Grenze.
- **Werkbank (im Baumarkt 55 €, 1 Stellplatz):** Werkzeuge verschleißen 25 % langsamer (`wearTools` mit Faktor 0,75). Außerdem lassen sich an der Werkbank eigene und kaputte Werkzeuge kostenlos wieder auf 100 % Zustand aufarbeiten (`repairTool`; `toolRepairCost` bleibt nur als Richtwert erhalten). Ein kaputtes Werkzeug braucht danach wieder einen freien Stellplatz (`noLodgeSpace`); sonst melden `noWorkbench`, `toolFull`, `toolMissing` oder `paused` den Fehler. Die Qualität bleibt erhalten, bei kaputten Werkzeugen gilt „gebraucht“. Die Laubenansicht listet alle aufarbeitbaren Werkzeuge mit Knopf und meldet `status.repairedTool`.
- **Couch (im Baumarkt 70 €, 1 Stellplatz):** Schaltet das Ausruhen frei (`toggleRest`). Beim Ausruhen läuft die Zeit weiter, startet langsam („1 s = 1 s“) und darf auf „1 s = 1 Min.“, „1 s = 1 Std.“ oder „1 s = 1 Tag“ umgestellt werden. Gartenarbeiten sind währenddessen gesperrt (`error.resting`); jede volle Spielstunde heilt lebende Kulturen um 1 Gesundheit (höchstens 100). Das verbindet die Couch mit Stress, Schnecken und Erholungspausen.
- **Zusammenspiel:** Mit sechs gekauften Werkzeugen ist eine kleine Laube voll; erst das Werkzeugregal schafft Platz für Saatgutregal, Werkbank oder Couch. Wer alle vier Möbel und alle sechs Werkzeuge will, braucht die mittlere oder große Laube. Der Ausbau konkurriert mit Beet- und Wegefläche auf dem Gartenplan, bringt aber mehr Regen-Dachfläche und Stellplätze.

### 6.15 Name, by Digiseb und GitHub-Link

Das Spiel heißt sichtbar **Schreber-Manager by Digiseb**. Der Name steht im Seitentitel (`<title>` und `document.title`), im Kopfbereich, auf der Startseite, im Fußbereich und im Manifest (Name „Schreber-Manager by Digiseb“, Kurzname „Schreber-Manager“). Die Sprachpakete liefern `app.title` („Schreber-Manager“) und `app.by` („by Digiseb“); der Zusatz wird kleiner neben dem Namen dargestellt (`.brand-by`). Der alte Name „Parzellen-Profi“ kommt in Oberfläche, Code, Doku und Anleitungen nicht mehr vor. Nur der interne Speicherbezeichner `parzellen-profi-save` im Export und der Cache-Präfix des Service Workers bleiben unverändert, damit alte Spielstände und Caches weiter funktionieren.

Der Link zum GitHub-Repository (`https://github.com/Digiseb/Schreber-Manager`) steht immer im Kopfbereich (dort auch auf jedem Bildschirm sichtbar, weil der Kopfbereich am oberen Rand haftet) und im Fußbereich. Er öffnet ein neues Fenster mit `target="_blank"` und `rel="noopener noreferrer"`; der Linktext `app.github` („GitHub“) und die Beschriftung `app.githubLabel` für Screenreader kommen aus den Sprachpaketen. Der Fußbereich zeigt außerdem `app.copyright` („© 2026 Schreber-Manager by Digiseb“), die Lizenz und die Version. Auf schmalen Bildschirmen (bis 719 px) bekommt der Fußbereich zusätzlichen Abstand, damit er über der festen Rundenleiste lesbar bleibt. Für automatische Prüfungen und Tests wird `document.title` über `src/app.js` gesetzt; das Manifest wird in `scripts/check.js` auf Name und Kurznamen geprüft.

### 6.16 Updatesicherung: HTML netz-zuerst, Build-Stand und Hinweis

Der Service Worker speichert seinen Cache unter `CACHE_NAME = 'parzellen-profi-' + CACHE_VERSION + '-' + BUILD_STAMP`. `BUILD_STAMP` sind die ersten zwölf Hex-Zeichen eines SHA-256 über `VERSION` und den Inhalt aller 28 vorab gespeicherten Dateien einschließlich `dist/game.min.js`. Damit ändert sich der Cache-Name bei jeder Änderung an einer öffentlichen Datei, auch ohne neue Versionsnummer. `scripts/check.js` prüft Format und Übereinstimmung mit dem aktuellen Build.

HTML-Anfragen (`mode: 'navigate'`, `Accept: text/html`, `/` oder `/index.html`) beantwortet der Service Worker netz-zuerst: Die erfolgreiche Netzantwort wird als `./index.html` gespeichert und ausgeliefert; ohne Netz dient diese gespeicherte Seite als Rückfall, auch für andere Navigationsrouten. Alle übrigen Dateien bleiben cache-first. Der neue Service Worker ruft bei der Installation kein `skipWaiting()` auf, sondern wartet auf die Botschaft `{ type: 'SKIP_WAITING' }`.

`src/app.js` zeigt den Hinweis `#update-banner` im Kopfbereich („Neue Version verfügbar“) mit dem Knopf „Jetzt neu laden“, sobald ein neuer Worker installiert ist und die Seite noch von einem alten Worker kontrolliert wird. Beim Klick sendet die Seite `SKIP_WAITING` und lädt nach `controllerchange` neu. Die Registrierung prüft beim Zurückkehren zur Seite, beim Online-Gehen und alle 30 Minuten auf eine neue `sw.js`. Die Texte `update.available` und `update.reload` stehen in allen zehn Sprachen.

### 6.17 Geführte erste Woche mit Zielen

Neue freie Spiele (`mode: 'free'`) starten mit einer überspringbaren Führung aus fünf kleinen Zielen. Der Fortschritt steht in `state.firstWeek` mit `active`, `skipped`, `completed`, `startWeek` und dem Merkerobjekt `done` für die Schlüssel `bed`, `plant`, `water`, `day` und `week`. Jeder Merker wird nur gesetzt, nie zurückgenommen (Latch): Beet bauen setzt `bed`, Direktsaat, Vorzucht, Reihensaat, Mischkultur, Mulch, Quadratmeterbeet, Gründüngung und Obstbaum setzen `plant`, Handgießen setzt `water`, ein vergangener Spieltag setzt `day`, und der erste Wochenwechsel setzt `week`.

Das Panel `#first-week-panel` über dem Garten zeigt Fortschritt, Ziele mit Häkchen und einen Tipp zum nächsten offenen Ziel. „Führung überspringen“ beendet die Führung jederzeit ohne Abschluss (`skipFirstWeekGuide`). Beim ersten Wochenwechsel schließt die Führung automatisch; `completed` wird nur gesetzt, wenn zu diesem Zeitpunkt alle fünf Ziele erfüllt sind. Danach spielt das Spiel frei weiter. Kampagnen und alte Spielstände ohne `firstWeek` starten inaktiv; ein aktiver Stand wird gespeichert und nach dem Laden fortgesetzt. Die Texte `firstWeek.*` stehen in allen zehn Sprachen, die Oberfläche nutzt ausschließlich i18n-Schlüssel.

### 6.18 Fehlklick zurücknehmen: Rückgängig für die letzte Aktion

Nach jeder erfolgreichen Aktion legt die Oberfläche einen Snapshot des Standes vor der Aktion im Arbeitsspeicher ab (`createUndoEntry`, 15 Sekunden gültig). Die Rundenleiste zeigt dann „Rückgängig (… s)“ mit Countdown. Ein Klick stellt den Stand wieder her (`restoreUndo`) und speichert ihn als Autosave; laufendes Tempo und Pause-Zustand bleiben erhalten. Es gibt nur einen Platz für die letzte Aktion: Jede neue Aktion ersetzt den vorherigen Stand. Ein neuer Tag oder Wochenwechsel, ein neues Spiel, Laden/Import und Ablauf der 15 Sekunden löschen ihn. Der Snapshot wird nicht in Spielständen oder im localStorage gespeichert. Tempo- und Pausenwahl sind keine rückgängig machenden Aktionen.

### 6.19 Jahresrückblick und Gartenchronik

Am Jahresende, wenn Woche 52 aufgelöst wird, legt `recordSeasonResult` zusätzlich zum Wettbewerbsergebnis einen Eintrag in `state.chronicle` an. `finishSeason` setzt danach `state.finished = true` und beendet das Spiel (Kampagne bzw. alter Abschluss); im freien Spiel folgt stattdessen das nächste Jahr. Der Eintrag enthält Jahr, Start- und Endwoche, Punkte, Platz, Preisgeld, Ernte (Ernten, Einheiten, Erntewert), Medaillen mit Wert und Ziel, Ausgaben (gesamt, Wasser, Garten), Budget am Jahresende und den Stoffkreislauf (Kompost, Laubkompost, Mahdungen, Beete aus Holz und Häckselgut, Mulch, Saatgut und Wasser). Pro Jahr gibt es genau einen Eintrag; ein erneuter Abschluss desselben Jahres ersetzt ihn. Die Chronik wird in `state.chronicle` gespeichert, in `normalizeState` geprüft, nach Jahr sortiert und für alte abgeschlossene Spielstände ohne Chronik aus dem Ergebnis ergänzt. Sie bleibt über mehrere Jahre erhalten.

**Freies Spiel ohne Ende:** Im freien Modus (`mode: 'free'`) endet das Spiel nicht nach einer Saison. Nach Woche 52 startet `startNextYear` das nächste Gartenjahr: `state.year` steigt um 1, `state.week` geht auf `state.startWeek` (10, also der 1. Januar des neuen Arbeitsjahres), die Jahresstatistik (`state.stats`) und der Wasserverbrauch des Jahres werden auf null gesetzt, und Jahresmarken wie `pruned` an den Kacheln werden gelöscht. Parzelle, Laube, Werkzeuge, Saatgut, Vorräte, Versicherungen und das Budget (mit Preisgeld) bleiben. `advanceWeek` meldet `yearEnded: true`, `finished: false`, `year` (neues Jahr), `newWeek` (10) und `result`; die Uhr und `tickClock` laufen weiter. Wetter, Zufallsereignisse und Kleinanzeigen nutzen je Jahr einen verschobenen Zufallsstart (`yearSeed`, Versatz 7919 pro Jahr), damit jedes Jahr eigenes Wetter und eigene Angebote hat. Die Oberfläche öffnet am Jahresende den Jahresrückblick mit dem Hinweis „Jahr {year} ist abgeschlossen. Dein Garten bleibt deiner: Jahr {next} beginnt jetzt mit Woche {week}.“ (`result.nextYear`) und dem Knopf „Weiter mit Jahr {year}“ (`result.continue`); der Wochenbericht meldet `report.yearEnded`. Der Knopf `#btn-result` bleibt sichtbar, solange ein Ergebnis vorliegt, und öffnet es erneut. Alte freie Spielstände, die nach Woche 52 beendet gespeichert wurden, setzt `normalizeState` auf das nächste Jahr (Woche 10) zurück; Ergebnisse aus dem Vorjahr bleiben im Spielstand erhalten. Kampagnen enden weiter bei ihrer Frist und melden danach `finished`.

Die Ausgaben werden in `state.stats` als `spentTotal`, `spentWater` und `spentGarden` mitgeführt: Die Wasseranschluss-Grundgebühr, Handgießen und Wochenwasser zählen zu Wasser, alle übrigen Ausgaben über `spend` (Beete, Wege, Strukturen, Werkzeuge, Saatgut, Laube) zum Garten. Das Ergebnisfenster zeigt den Jahresrückblick im Abschnitt `Jahresrückblick` und die Chronik als `Gartenchronik`, jeweils aus dem Chronik-Eintrag des Jahres; alte Ergebnisse ohne Eintrag nutzen einen Rückfall aus `result.stats`. Die Texte `yearReview.*`, `result.nextYear`, `result.continue` und `report.yearEnded` stehen in allen zehn Sprachen.

### 6.20 Breitbild-Layout und Pflanzkalender

Für Monitore im 16:9-Format nutzt die Spielansicht auf breiten Bildschirmen die volle Breite bis 118 rem. Der Kopfbereich wird kompakter: die Spielüberschrift ist nur noch für Screenreader vorhanden, Führungs- und Kampagnenleisten liegen in einem flachen Raster, die HUD-Karten sind niedriger, und die Tagesleiste ordnet Kopfdaten, Sonnenbogen und Tempo-Auswahl nebeneinander an. Ab 1560 px stehen in der Gartenansicht Gartenplan, Feldpanel und Pflanzkalender in drei Spalten; zwischen 1100 und 1559 px stehen Gartenplan und Feldpanel nebeneinander, der Pflanzkalender folgt darunter über die volle Breite mit „Jetzt“ und „Bald“ nebeneinander. Unter 1100 px stehen alle Bereiche in normaler Reihenfolge. Kein Bereich haftet beim Scrollen oder scrollt in einem eigenen Kasten; die Seite scrollt normal.

Der Pflanzkalender (`Core.plantingCalendar(state)`) zeigt für die aktuelle Woche alle Kulturen aus `CROPS`, deren Saatfenster gilt, mit den zutreffenden Aktionen `direct` (Aussäen) und `seedling` (Vorziehen). Dazu kommen Kulturen, deren nächstes Fenster in den nächsten vier Wochen beginnt (`PLANTING_HORIZON = 4`, mit Startwoche), und die Obstbäume `tree_apple` und `tree_pear`, die jederzeit gepflanzt werden können und deren Erntebeginn aus `STRUCTURES` stammt. Jeder Eintrag enthält `harvestIn`: die Zahl der Wochen ab der aktuellen Woche bis zur möglichen Ernte. Bei Kulturen im aktuellen Fenster sind das ihre Wachstumswochen (`growWeeks`), bei bald startenden Kulturen Startwochen plus Wachstumswochen und bei Obstbäumen die Wochen bis zum Beginn des Erntefensters (0, wenn das Fenster gerade läuft). Die Darstellung nutzt `renderPlantingCalendar`, zeigt die Erntewochen als eigene Marke in der Zeitspalte mit Einzahl- und Sofort-Text (`calendar.harvestIn`, `calendar.harvestInOne`, `calendar.harvestNow`) und die Texte `calendar.*` in zehn Sprachen. Beete direkt am Gewächshaus haben wie bisher ein um zwei Wochen verschobenes Fenster; ein Hinweis im Kalender nennt das.

### 6.21 Hauptansichten und Shop-System

Die rechte Seitenspalte mit innen scrollenden Panels ist entfernt. Stattdessen zeigt das Hauptspielfeld über der Tab-Leiste `#game-tabs` vier Hauptansichten, die ohne Seitenwechsel sofort umschalten: **Garten** (`#view-garden`) mit Gartenplan, Feldpanel, Pflanzkalender, Gartenkreislauf und den Details Statistik und Regeln; **Laube** (`#view-lodge`) mit Ausbau, Stellplätzen und Möbeln; **Baumarkt** (`#view-market`) mit Werkzeugen, Regentonnen, Vorräten (siehe 6.25), Pflanzenmarkt (Saatgut für alle 15 regulären Kulturen) und Versicherungen (siehe 6.23 und 6.24); **Kleinanzeigen** (`#view-classifieds`) mit wöchentlichen Zufallsangeboten und Verkauf (siehe 6.22). Baumarkt und Pflanzenmarkt sind eine Ansicht: Der frühere Tab Pflanzenmarkt entfällt, die Saatgutkarten stehen als eigener Bereich im Baumarkt. Die Tabs sind `role="tab"`-Knöpfe mit `aria-selected`, die Ansichten `role="tabpanel"`; Pfeiltasten, Pos1 und Ende wechseln die Ansicht.

**Öffnungszeiten:** Baumarkt und Pflanzenmarkt sind nur Montag bis Samstag von 9 bis 18 Uhr geöffnet und am Sonntag geschlossen; Spieltag 1 ist Montag, Tag 7 Sonntag. `SHOP_OPEN_HOUR = 9`, `SHOP_CLOSE_HOUR = 18` und `SHOP_DAYS = [1..6]`. `shopIsOpen(state)` ist ab 9:00:00 bis 17:59:59 wahr (ab 18:00:00 geschlossen), `shopNextOpen(state)` liefert `{ weekday, hour }` der nächsten Öffnung (Samstag nach 18:00 und Sonntag → Montag 9:00), `shopWeekday(state)` den Wochentag 1–7. Die Kopfzeile der Ansicht (`#shop-hours`, `renderShopHours`) zeigt offen „Geöffnet · Montag bis Samstag, 9 bis 18 Uhr“ oder geschlossen „Der Baumarkt ist derzeit geschlossen und öffnet wieder am {weekday} um {time} Uhr.“ (`shop.open`, `shop.closed`, `date.weekday.1`–`7`). Ist der Markt geschlossen, sind die Kauf- und Leihknöpfe für Werkzeuge, Regentonnen, Saatgut und Versicherungen gesperrt; das betrifft auch Kauf und Kündigung von Versicherungen. `buyTool`, `borrowTool`, `buyBarrel`, `buySeed`, `buyInsurance` und `cancelInsurance` prüfen `requireShopOpen(state)`: außerhalb der Zeiten melden sie `shopClosed`, bei beendetem Spiel `finished`. Sie hängen nicht mehr an der Pause: Solange der Markt geöffnet ist, kannst du auch bei pausiertem Spiel kaufen.

Im Bereich Pflanzenmarkt (`renderPlantShop`) zeigt jede Karte Symbol, Name, Saisonhinweis, Lagerstand („Im Lager: x / 20“) und einen Kaufknopf. Der Kern berechnet den Saatgutpreis mit `seedPrice(cropId)`: 0,40 € bei Kulturen mit Direktsaat (`crop.direct`), sonst 1,50 €. `buySeed(state, cropId)` prüft die Öffnungszeiten (`shopClosed`), bekannte Kultur (`noCrop`), freien Lagerplatz (`seedStorageFull`) und Budget (`noMoney`), bucht die Kosten wie andere Gartenausgaben, erhöht `state.seeds[cropId]` und `state.stats.seedsBought` und meldet `kind: 'seed'`. Das gekaufte Saatgut liegt im selben Lager wie geerntetes Saatgut; beim Anbau verbraucht `plantCrop` automatisch ein Saatgut und senkt die Pflanzkosten auf die Arbeitskosten. Die Werkzeugkarten (`renderTools`) tragen eigene Strichsymbole (SVG) statt Emojis und melden „Du besitzt bereits alle Werkzeuge.“ (`shop.allToolsOwned`), wenn alle Werkzeuge im Besitz sind. Zwischen Werkzeugen und Pflanzenmarkt steht der Bereich Regentonnen (`#barrel-shop`, `renderBarrelShop`) mit Name, Beschreibung, Lagerstand („Im Lager: x“), Preis (35 €) und Kaufknopf „Regentonne kaufen · 35 €“ (`data-barrel-buy`).

Die Ansichten scrollen nur mit der Seite; es gibt kein Haften und kein eigenes Scrollfeld. Ab 1100 px teilen sich Gartenplan und Feldpanel die Breite, darunter folgen Pflanzkalender und Gartenkreislauf/Details; ab 1560 px stehen Gartenplan, Feldpanel und Pflanzkalender in drei Spalten. Die Texte `mainView.*`, `shop.*`, `plantShop.*`, `date.weekday.*`, `status.boughtSeed`, `error.seedStorageFull` und `error.shopClosed` stehen in zehn Sprachen.

### 6.22 Kleinanzeigen-Markt

Der vierte Tab **Kleinanzeigen** (`#view-classifieds`) zeigt jede Woche ein neues Zufallsangebot und Verkaufslisten für eigene Waren. Die Angebote werden deterministisch aus `state.seed` und `state.week` erzeugt (`generateClassifieds`, Zufallsstrom `rand`) und in `state.classifieds = { week, listings, seen }` gespeichert; beim Wochenwechsel entsteht ein neuer Satz mit `seen: false`, alte Stände bekommen ihn beim Laden ergänzt (`normalizeState`). Jede Woche gibt es 2–4 gebrauchte Werkzeuge und 1–2 Spezialpflanzen.

**Werkzeuge:** Jedes Angebot hat einen Zustand von 5 bis 70 % (meist stark abgenutzt, Marke `classifieds.worn` unter 30 %) und einen Preis `max(1, round2(newCost * (0.25 + 0.75 * Zustand/100) * (0.55 + rand * 0.25)))`, also deutlich unter dem Neupreis, bei starkem Verschleiß sehr günstig. `buyClassified(state, listingId)` prüft laufendes Spiel (`paused`), vorhandenes Angebot (`listingGone`), Budget (`noMoney`) und Platz in der Laube (`noLodgeSpace`). Ist das Werkzeug noch nicht vorhanden, wird es als eigenes Werkzeug mit dem Angebotszustand eingetragen; sonst landet es als Ersatzgerät in `state.spares` (`{ id, condition }`, höchstens 12) und belegt einen Lauben-Stellplatz (`lodgeUsedSlots`). Gekaufte Angebote werden als `sold: true` markiert. Bricht ein eigenes Werkzeug bei 0 % Zustand, übernimmt `wearTools` automatisch das passende Ersatzgerät mit dem höchsten Zustand (`bestSpareIndex`): Es wird aus `state.spares` entfernt und als eigenes Werkzeug mit Qualität „gebraucht“ und dem Zustand des Ersatzgeräts eingetragen; der Stellplatz bleibt belegt, alle übrigen Ersatzgeräte bleiben im Inventar. Ohne passendes Ersatzgerät bleibt das Werkzeug kaputt (`toolBroken`). Die Statuszeile meldet den Tausch mit `status.replacedTool`. Jede Werkzeugkarte zeigt außerdem Neupreis, Ersparnis gegenüber dem Neupreis und erwartete Resteinsätze (`toolRemainingUses`, `ceil(Zustand / wear)`). Eine Marke „Neu“ am Tab Kleinanzeigen (`#tab-classifieds-badge`) markiert neue Wochenangebote, bis der Tab geöffnet wird (`markClassifiedsSeen`, `hasNewClassifieds`); alte Stände ohne `seen` gelten einmal als neu.

**Spezialpflanzen:** Die Kulturen `physalis` (Andenbeere) und `chili` (Chili) sind mit `special: true` markiert, kosten 1,20 € Saatgut je Einheit, haben eigene Fenster (15–24 bzw. 17–25) und wachsen nur mit Vorzucht. `buySeed`, der Pflanzenmarkt und der Pflanzkalender überspringen Spezialkulturen; ihr Saatgut gibt es nur über die Kleinanzeigen, wo 1–2 Saatgut für 0,80–1,05 € je Einheit angeboten werden. Gekauftes Saatgut liegt im normalen Saatgutlager und kann wie gewohnt angebaut werden.

**Verkauf:** `sellTool(state, toolId, spareIndex)` verkauft ein eigenes Werkzeug (nicht ausgeliehene: `loanDays > 0` meldet `toolLoaned` und erscheint nicht in der Verkaufsliste; `45 %` des Neupreises bei Qualität „neu“, `25 %` bei „gebraucht“, multipliziert mit dem Zustand) oder ein Ersatzgerät aus `state.spares`. `sellSeed(state, cropId, count)` verkauft `count` Saatgut (Standard 1, ganze Zahl) für die Hälfte des Saatgutpreises je Einheit; in der Ansicht gibt es dafür ein Mengenfeld, „Verkaufen“ und für die ganze Charge „Alles verkaufen“. `sellProduce(state, cropId, amount)` verkauft `amount` Einheiten aus `state.produce` (ohne Menge alles; auch krumme Mengen auf zwei Nachkommastellen), das jede Ernte füllt (Gemüse `points * 0,50 €` je Einheit, Obst 1,50 € je Einheit); in der Ansicht zeigen beide Verkaufszeilen den Stückpreis, ein Mengenfeld und „Verkaufen“ sowie „Alles verkaufen“. Erlöse gehen direkt auf `state.budget`; Verkäufe ohne Ware melden `nothingToSell`, ungültige Mengen `invalidAmount`, zu große Mengen `notEnoughToSell`, pausierte Spiele `paused`. Käufe und Verkäufe nutzen die Rücksetzfunktion.

**Gesuche:** Zu jeder Woche erzeugt `generateClassifieds(seed, week)` deterministisch 1–2 befristete Gesuche (`requests`, IDs `r<Woche>-<n>`) für Ernte (Kultur oder Obst, 1–5 Einheiten), Saatgut (Kultur, 1–3 Saatgut) oder ein Werkzeug (beliebiges Werkzeug). Ein Gesuch gilt nur in seiner Woche: Beim Wochenwechsel werden die alten Gesuche ersetzt, offene verfallen. `requestReward(request, condition, quality)` zahlt 50 % (`REQUEST_BONUS`) mehr als der normale Verkauf: Ernte `producePrice * Menge * 1,5`, Saatgut `seedSellPrice * Menge * 1,5`, Werkzeug `toolSalePrice * 1,5` zum Zustand und zur Qualität beim Abgeben. `fulfillRequest(state, requestId)` verlangt die volle Menge im Lager (`notEnoughToSell`), ein eigenes, nicht ausgeliehenes Werkzeug (`nothingToSell`, `toolLoaned`), ein offenes Gesuch der aktuellen Woche (`requestGone`) und ein laufendes Spiel (`paused`); es entfernt Ware oder Werkzeug, zahlt aus, setzt `done` und meldet `status.requestFulfilled`. Die Ansicht zeigt die Gesuche zwischen Angeboten und Verkauf mit Menge, +50 %-Marke, „Nur diese Woche“ und Knopf mit Erlös; bei fehlendem Werkzeug steht dort ein Hinweis. Alte Stände erhalten beim Laden neue Gesuche für die laufende Woche, erledigte bleiben erhalten. Weitere Texte: `classifieds.requestsTitle`, `classifieds.requestsEmpty`, `classifieds.requestExpires`, `classifieds.requestBonus`, `classifieds.requestProduce`, `classifieds.requestSeed`, `classifieds.requestTool`, `classifieds.fulfill`, `classifieds.fulfillAria`, `classifieds.requestToolNeeded`, `status.requestFulfilled`, `error.requestGone`.

Die Ansicht nutzt die Texte `mainView.classifieds`, `classifieds.*`, `status.*`, `crop.physalis`, `crop.chili`, `error.listingGone` und `error.nothingToSell` in zehn Sprachen.

### 6.23 Versicherungen im Baumarkt

Im Baumarkt (`#view-market`) stehen unter dem Werkzeugangebot drei monatliche Versicherungen aus `INSURANCE`: **Laubenschutz** (`storm`, 3 €/Monat), **Gartenhaftpflicht** (`liability`, 2 €/Monat) und **Werkzeug- und Diebstahlschutz** (`theft`, 2 €/Monat). Die Policen liegen als Wahrheitswerte in `state.insurance = { storm, liability, theft }`; alte Stände starten ohne Police, Speichern und Laden erhalten sie (`normalizeState`). `buyInsurance(state, policy)` verlangt ein laufendes Spiel (`paused`), eine bekannte Police (`unknown`), dass sie noch nicht abgeschlossen ist (`insuranceOwned`) und genug Budget (`noMoney`); der erste Monatsbeitrag wird sofort über `spend` bezahlt und zählt zu den Gartenausgaben. `cancelInsurance(state, policy)` beendet den Schutz jederzeit sofort (`insuranceNotActive` ohne Police); der Beitrag für den laufenden Monat wird nicht erstattet. Die Statuszeile meldet `status.insuranceBought` bzw. `status.insuranceCancelled`.

**Beiträge:** Ein Monat dauert vier Wochen (`BUDGET_PERIOD_WEEKS`), im selben Rhythmus wie der Monatszuschuss. `isInsuranceDueWeek(state)` erkennt den Monatswechsel; dort bucht `renewInsurance` für jede aktive Police den Monatsbeitrag erneut ab (`advanceWeek`, vor dem Monatszuschuss); die Summe steht als `insuranceCost` im Bericht (`report.insuranceCost`). Reicht das Budget nicht, läuft die Police aus (`state.insurance[policy] = false`) und der Bericht meldet `event.insurance_lapsed`. `insuranceMonthly(state)` summiert die laufenden Beiträge.

**Schäden und Erstattung:** `INSURANCE_COVER = 0.8`: Eine aktive Police erstattet 80 % des Schadens, der Rest wird dem Budget abgezogen (nie unter 0). Jeder Schaden erscheint als Ereignis mit `amount` (Schaden) und `claim` (Erstattung); bei einer Erstattung folgt `event.insurance_claim` mit Polcienname und Betrag. Drei Risiken werden bei jedem Wochenwechsel deterministisch geprüft: **Sturm** (`resolveStormDamage`) in Sturmwochen mit 70 % Chance auf einen Schaden an Laube (16 €), Gewächshaus (28 €, nur wenn vorhanden) oder einem Gerät (10 €, nur mit eigenem Werkzeug); **Haftung** (`resolveLiability`) mit 12 % Chance auf einen Ast auf dem Nachbargrundstück (16 € Schadenersatz); **Diebstahl** (`resolveTheft`) mit 8 % Chance, dass ein zufälliges eigenes Werkzeug gestohlen wird (Erstattung 80 % des Gebrauchtpreises `usedCost`); ein ausgeliehenes Werkzeug endet dabei ohne Erstattung und ohne Ersatz (`event.tool_stolen` mit `loaned: true`); ein passendes Ersatzgerät aus `state.spares` mit dem höchsten Zustand übernimmt dabei wie bei Bruch (`event.tool_stolen` mit `spare: true` und `spareCondition`), ohne Ersatz ist das Werkzeug weg. **Bruch:** Bricht ein Werkzeug bei 0 % Zustand durch Verschleiß (`wearTools`), erstattet der Werkzeug- und Diebstahlschutz 80 % des Gebrauchtpreises; der Betrag steht an `state.tools[id].claim` und die Statuszeile meldet `status.insuranceBreakClaim`.

**Ansicht:** `renderInsurance` zeigt im Baumarkt drei Karten mit Name, Beschreibung (`insurance.desc.*`), Monatsbeitrag, Marke „Abgeschlossen“/„Nicht abgeschlossen“ und Knopf „Abschließen“ bzw. „Kündigen“; darunter steht die Summe der laufenden Beiträge (`#insurance-total`). Käufe und Kündigungen nutzen die Rücksetzfunktion. Die Texte `insurance.*`, `status.insurance*`, `event.storm_*`, `event.liability_damage`, `event.tool_stolen`, `event.insurance_*`, `report.insuranceCost` und `error.insurance*` stehen in zehn Sprachen.

### 6.24 Werkzeugleihe und Regentonnen im Baumarkt

Der Baumarkt verkauft nur neue Werkzeuge (`buyTool(state, id, 'new')`, voller `newCost`, Zustand 100 %). Gebrauchte Werkzeuge verleiht er für `LOAN_DAYS = 14` Spieltage: `borrowTool(state, id)` verlangt geöffneten Markt (`shopClosed`), ein freies Werkzeug ohne eigenes oder geliehenes Exemplar (`toolAlreadyOwned`), genug Budget (`noMoney`) und einen freien Lauben-Stellplatz (`noLodgeSpace`), bucht die Leihgebühr `TOOLS[id].loanFee` als Gartenausgabe und trägt das Werkzeug mit Zustand `USED_TOOL_CONDITION` (40 %), `quality: 'used'`, `loanDays: 14` und `broken: false` ein; die Meldung lautet `status.toolLoaned` („Ausgeliehen für 14 Tage, Leihgebühr …“). Das geliehene Werkzeug verhält sich wie ein eigenes, belegt einen Stellplatz und nutzt sich ab; bei 0 % Zustand endet die Leihe ohne Ersatz und ohne Schadensfall (`wearTools` setzt es zurück). `advanceLoans(state, days)` läuft bei jedem Tageswechsel in `tickClock` und liefert die zurückgegebenen Werkzeuge als `returnedTools`; die App meldet sie beim Tageswechsel (`status.loanEnded`) und hängt sie an den Wochenbericht an. `normalizeState` begrenzt `loanDays` auf 1–14, setzt die Qualität dann auf `used` und stellt alte Werkzeugstände ohne `loanDays` auf 0.

Regentonnen müssen vor dem Aufstellen im Baumarkt gekauft werden (siehe 6.6). Der Kauf läuft über `buyBarrel(state)` und den Knopf im Bereich Regentonnen; der Aufbau im Garten verbraucht eine Tonne aus `state.barrels` und meldet ohne Vorrat `noBarrel`. Die Texte `barrel.*`, `tool.loan`, `tool.loaned`, `status.toolLoaned`, `status.loanEnded`, `status.barrelBought`, `status.barrelReturned`, `error.toolNotForSale`, `error.toolLoaned`, `error.noBarrel` und `tools.hint` stehen in zehn Sprachen.

### 6.25 Vorräte: Geld nur im Baumarkt und auf den Kleinanzeigen

Geld wird im Spiel nur an zwei Stellen ausgegeben: im Baumarkt (Werkzeuge, Werkzeugleihe, Regentonnen, Saatgut, Versicherungen und Vorräte) und auf den Kleinanzeigen (gebrauchte Werkzeuge, Spezialpflanzen). Garten- und Laubenaktionen kosten kein Geld mehr. Sie verbrauchen nur, was im Lager liegt.

**Warenkatalog und Lager:** `GOODS` in `src/core.js` führt die Baumarktwaren mit Preis, Kategorie (`build`, `lodge`, `care`) und Name (`nameKey`): `raised_bed` (Hochbeet-Bausatz, 17,50 €), `greenhouse_tile` (15 €), `lodge_expand` (Schuppen-Ausbau, 160 €), `lime` (4 €), `slug_pellets` (12 €), `green_manure_seed` (1 €), `meadow_seed` (1,50 €) und `lawn_seed` (2 €). Dazu kommen feste Waren für Wege (`path_concrete`, `path_slabs`, `path_gravel`), Bewässerung (`hose`, `pipe`), Strukturen (`structure_<id>` für alle baubaren Strukturen außer Regentonne, Gewächshaus und hoher Hecke), Laubenmöbel (`lodge_toolRack`, `lodge_seedRack`, `lodge_workbench`, `lodge_sofa`) und Beetabdeckungen (`net`, `tarp`). Der Lagerstand steht in `state.goods` (0–999, `MAX_GOODS`) und wird von `goodsOf`, `goodCount`, `addGood`, `takeGood` und `goodFailure` verwaltet; `normalizeState` liest alte Stände mit leerem Lager und begrenzt die Werte auf 0–999. `buyGood(state, id)` kauft nur bei geöffnetem Markt (`shopClosed`), bekannter Ware (`unknown`) und genug Budget (`noMoney`), bucht den Preis über `spend` als Gartenausgabe und legt 1 Stück ins Lager (`kind: 'good'`, `stock`). Regentonnen bleiben mit `state.barrels` / `buyBarrel` ein eigener Bestand (siehe 6.6, 6.24).

**Verbrauch statt Bezahlung:** `buildBed` braucht für ein Hochbeet ohne eigenes Holz oder Häcksel 1× `raised_bed`; mit 1 Holz oder 2 Häcksel gilt weiter der Materialweg ohne Ware. `buildPath`, `buildIrrigation`, `buildStructure`, `extendGreenhouse`, `applyBedCover`, `whitewashTree`, `spreadSlugPellets`, `sowGreenManure`, `expandLodge` und `buyLodgeItem` entnehmen ihre Ware aus dem Lager und melden ohne Vorrat `{ ok: false, error: 'missingGood', good, need, have }`. `plantCrop` verbraucht 1 Saatgut aus `state.seeds` (ohne Saatgut `{ ok: false, error: 'noSeed', crop, special }`); `plantCostFor` liefert immer 0. Reinigungs- und Pflegearbeiten wie Flachbeet, Rasen mähen, Hecke schneiden, Beet räumen und Werkzeug aufarbeiten sind kostenlos. `clearCell` und `removeBedCover` geben Strukturen, Wege, Schläuche, leere Gewächshaus-Kacheln, Netze und Planen als `returnedGoods` ins Lager zurück (Regentonnen weiter als `barrelReturned`); das Dach eines Hochbeets aus eigenem Material wird nicht zurückgegeben. Automatische Kosten bleiben: Wasserzähler, Wasserverbrauch, Versicherungsbeiträge sowie Sturm- und Haftungsschäden buchen weiter direkt vom Budget. Kampagnen starten mit einem Startpaket von je 10 Waren und 10 Saatgut (`CAMPAIGN_GOODS`, `CAMPAIGN_SEEDS`), damit ihre Ziele ohne Umweg über den Baumarkt erreichbar sind.

**Anzeige und Hinweis:** Im Baumarkt zeigt der neue Bereich „Vorräte“ (`#good-shop`, `renderGoodsShop`) die Waren nach Kategorien „Bauen & Anlegen“, „Laube & Möbel“ und „Pflege & Saat“ mit Symbol, Name, Lagerstand („Im Lager: x“), Preis und Knopf „Kaufen · Preis“ (`data-good-buy`); außerhalb der Öffnungszeiten sind die Knöpfe gesperrt. Im Garten, in der Laube und im Gartenkreislauf erscheinen Aktionen, deren Ware oder Saatgut fehlt, ausgegraut (`aria-disabled="true"`, Klasse `is-disabled`, `data-hint`, `title`). Ein Klick auf einen ausgegrauten Knopf öffnet das Hinweisfenster `#action-hint` (`showActionHint`, schließt nach 6 Sekunden oder beim Klick daneben) und sagt, was fehlt, wie viel gebraucht wird, wie viel im Lager ist und wo es zu kaufen ist („Bank fehlt (1×, im Lager: 0). Kaufe es im Baumarkt unter ‚Bauen & Anlegen‘.“; Saatgut: „Saatgut Radieschen fehlt. Kaufe es im Baumarkt im Pflanzenmarkt.“; Spezialkulturen: Hinweis auf die Kleinanzeigen). `actionErrorText` wandelt auch abgelehnte Aktionen (`missingGood`, `noSeed`) in diese Texte um; `status.goodBought` und `status.goodsReturned` melden Kauf und Rückgabe. Die neuen Texte `common.free`, `good.*`, `goods.*`, `hint.missingGood`, `hint.missingSeed*`, `hint.missingTool`, `status.goodBought` und `status.goodsReturned` stehen in zehn Sprachen (905 Schlüssel je Sprache).

### 6.26 Zeit, Figur und Aufträge

**Zeit je Arbeit:** Jede Garten- und Kreislaufarbeit hat eine Dauer in Spielminuten (`ORDER_MINUTES` in `src/core.js`): Flachbeet graben 20, Hochbeet 30, Blumenwiese oder Rasen säen je 15, Rasen mähen 20, Bewuchs entfernen 15, Mulchen 10, Baum schneiden 25, Struktur bauen 30, Gewächshaus erweitern 40, Netz oder Plane auflegen je 10, Schutz abnehmen 8, Baum weißeln 20, Weg anlegen 15, Bewässerung verlegen 15, Gießen 8, Anbauen 10, Gründüngung säen 10, Ernten 20, Gründüngung einarbeiten 15, Obst ernten 25, Kompost einarbeiten 12, Hecke schneiden 25, Abräumen 15, Holz häckseln 15, Laub kompostieren 15, Schnecken absammeln 10, Schneckenkorn streuen 10. Käufe, Abbrüche ohne Arbeit und Laubenaktionen bleiben sofort.

**Aufträge statt direkter Ausführung:** Der Spieler gibt nur noch Aufträge. `orderAction(state, idx, action, options)` prüft die Aktion auf einer Kopie des Zustands (nichts ändert sich bei einem Fehler), legt den Auftrag mit Dauer in `state.orders` und liefert `{ ok: true, kind: 'ordered', action, idx, minutes, id }`. `cancelOrder(state, id)` bricht einen Auftrag ab, `moveOrder(state, id, delta)` verschiebt ihn. Die Figur arbeitet immer nur den ersten Auftrag ab; ein Abbruch des laufenden Auftrags setzt sie in die Laube zurück. Die Wirkung tritt erst am Ende der Arbeit ein.

**Figur und Ablauf:** Vor dem Pachten erstellt der Spieler die Figur (`look`: Geschlecht female/male (`WORKER_GENDERS`, Standard female), Haare brown/blond/black/red, Haut light/medium/dark, Hemd blue/green/red/yellow, Hut none/straw/cap; `normalizeLook`, `WORKER_LOOKS`, `WORKER_DEFAULT_LOOK`). Alte Spielstände ohne Geschlecht erhalten female. Weiblich und männlich unterscheiden sich sichtbar: lange Haare mit Zopf und Schürze gegen kurze Haare und breitere Schultern (`workerHairStyle(look)` liefert `long` oder `short`). Das Gesicht ist freundlich gestaltet (`WORKER_FACE`: Brauen, Augen mit Lichtpunkt, Wangen, Lächeln). Im Spiel steht die Figur in `state.worker` (Aussehen, Energie, Hunger, Durst, Phase, Restzeit). `advanceWorker(state, speed)` läuft in `tickClock` und führt sie durch die Phasen: `walk` von der Laubenmitte zum Zielfeld (10 Spielsekunden je Feld, mindestens 60 Sekunden), `work` über die Auftragsdauer, `idle` in der Laube. Die Position für die Anzeige liefert `workerPosition(state)` in Feldkoordinaten; `renderWorker` zeichnet die Figur im Feld, solange sie läuft oder arbeitet, und blendet sie in der Laube aus. Beim Arbeiten hält sie das Werkzeug der Aufgabe in der rechten Hand und bewegt sich je Arbeit anders: `ORDER_TOOLS` und `ORDER_MOTIONS` in `src/core.js` ordnen jeder Aktion in `ORDER_MINUTES` ein Werkzeug (spade, rake, mower, saw, shears, hammer, watercan, basket, wheelbarrow, brush, axe, pitchfork, bucket, net, tarp oder hands) und eine Bewegung (dig, rake, mow, chop, snip, water, pick, push, build, paint, spread) zu; `orderTool(action)`, `orderMotion(action)` und `orderAct(state)` liefern sie. `buildWorkerFigure(look, act)` baut die Figur aus DOM-Formen samt Gesicht, Frisur, Werkzeug und Bewegungsklasse; `data-motion` und `data-tool` am Element `#worker` steuern die CSS-Animationen in `styles.css` (Laufen mit schwingenden Beinen und Armen, eigene Keyframes je Bewegung, `prefers-reduced-motion` stoppt alles). `renderWorkerPanel` zeigt Bedürfnisbalken, Vorrat und die Auftragsliste mit Verschieben und Abbrechen; jeder Aktionsknopf zeigt seine Dauer. `tickClock` liefert erledigte Aufträge als `orders` zurück; die App meldet `status.orderDone` oder `status.orderFailed`. Ein Ansichtswechsel der Felder (A–F, G–L, M–R, S–X) wählt kein Feld aus: `selectionForView(selected, view)` behält die Auswahl nur, wenn das Feld in der neuen Ansicht liegt, sonst ist kein Feld ausgewählt und die Aktionsliste bleibt leer. So erledigt die Figur nur Felder, die der Spieler angeklickt hat.

**Bedürfnisse und Vorräte:** Energie sinkt beim Arbeiten um 20 je Spielstunde, beim Laufen um 6 und im Leerlauf um 2; Ruhen und Schlafen bringen 35 je Stunde. Hunger steigt um 9, Durst um 13 je Stunde (bei Arbeit 12 und 16). Ab 85 Hunger oder Durst isst oder trinkt die Figur 20 bzw. 5 Spielminuten in der Laube; unter 10 Energie ruht sie bis 100; nachts (21 bis 6 Uhr) schläft sie bis zum Morgen. Essen kommt aus `state.goods.pantry_food` (5 Rationen je Kauf für 8 €) oder aus eingelagerter Ernte in `state.produce` (je 1 Einheit); Durst stillt der Wasseranschluss kostenlos, sonst `state.goods.pantry_drinks` (5 Rationen für 5 €). Fehlt der Vorrat, arbeitet die Figur nur noch mit halber Geschwindigkeit; das Panel nennt den fehlenden Vorrat und den Weg zum Baumarkt. `normalizeState` ergänzt Figur und Aufträge bei alten Spielständen.

## 7. Wetter, Licht und Versorgung

Dieser Abschnitt ist die verbindliche Beschreibung der Spielmechanik. Die Werte stehen in `src/core.js`; PRÜFUNG und Anzeige müssen dieselben Werte verwenden.

### 7.1 Die Woche als Wetterfenster

Jede Spielwoche hat genau eine Wetterlage. Sie bestimmt Regen, Temperatur, Wachstumsgrundwert und den Anteil des Tageslichts, der als direkte Sonne ankommt.

| Wetter | Wachstum | Wasserbedarf | Sonnenanteil am Tageslicht | Regen (mm) | Basistemperatur |
| --- | --- | --- | --- | --- | --- |
| Sonnig | 1,05 | 1,00 | 82 % | 0 | 22 °C |
| Bewölkt | 0,90 | 0,75 | 32 % | 0 | 17 °C |
| Regen | 1,00 | 0,35 | 18 % | 8–24 | 15 °C |
| Hitzewelle | 1,12 | 1,65 | 86 % | 0 | 31 °C |
| Sturm | 0,85 | 0,40 | 30 % | 15–35 | 16 °C |
| Trockenphase | 0,95 | 1,30 | 80 % | 0 | 24 °C |

- **Tageslicht:** Frühling 14 h (6–20 Uhr), Sommer 16 h (5–21 Uhr), Herbst 12 h (7–19 Uhr), Winter 9 h (8–17 Uhr).
- **Sonnenstunden der Woche:** Tageslicht × Sonnenanteil, mit einer deterministischen Schwankung von ±6 Prozentpunkten, auf 0,1 h gerundet. Beispiele: sonnige Frühlingswoche 11,5 h, bewölkte Frühlingswoche 4,5 h, Regenwoche 2,5 h.
- **Temperatur:** Basistemperatur ± 2,5 °C, auf ganze Grad gerundet.
- **Regen:** füllt bei Regenwasser den Speicher über die Laubendachfläche (m² × mm × 0,8).
- Alte Spielstände ohne Sonnenstunden erhalten die Werte beim Laden aus Spielstand-Seed und Woche.

### 7.2 Schattenanteil eines Feldes

Der Schatten wird nicht mehr nur zu einem Zeitpunkt gemessen. Für jedes Feld wird der **Schattenanteil** über den gesamten Tag berechnet:

1. Für jede halbe Stunde von Sonnenaufgang bis Sonnenuntergang wird der momentane Schatten (0 = frei, 1 = Halbschatten, 2 = Schatten) aus Laube und Bäumen bestimmt. Die Schattrichtung folgt der Sonne: morgens nach Westen, mittags nach Norden, abends nach Osten.
2. Der Schattenanteil ist der Durchschnitt dieser Werte geteilt durch 2. Er liegt zwischen 0 (volle Sonne) und 1 (ganztägig Schatten).
3. Die Stufe für die Anzeige: 0 bis unter 20 % = volle Sonne, 20 bis unter 55 % = Halbschatten, ab 55 % = Schatten.

Der Schattenanteil ist die zentrale Planungsgröße: Die Laube im Nordwesten des Beets schattet andere Kacheln als im Südosten. Wer Schattenkulturen anbauen will, stellt sie dorthin, wo der Anteil hoch ist; Sonnenkulturen brauchen offene Flächen.

### 7.3 Sonnenanteil des Feldes und Lichtfaktor

- **Sonnenstunden am Feld** = Sonnenstunden der Woche × (1 − 0,9 × Schattenanteil). Schatten lässt 10 % Streulicht durch.
- **Lichtangebot (Sonnenanteil)** = Sonnenstunden am Feld ÷ Tageslichtlänge. Das ist der Anteil der Tagesstunden mit direkter Sonne am Feld.
- Der **Lichtfaktor** einer Kultur hängt von ihrem Lichttyp und diesem Angebot ab. Er liegt zwischen 0,45 und 1,00.

| Lichttyp | Kulturen | Wohlfühlbereich | Faktor außerhalb |
| --- | --- | --- | --- |
| Sonne (`sun`) | Karotte, Kartoffel, Tomate, Gurke, Zucchini, Buschbohne, Zwiebel, Kohlrabi, Kürbis | ab 68 % Sonnenanteil: 1,00 | −0,9 je fehlendem Anteil, mindestens 0,45 |
| Mischlicht (`partial`) | Radieschen, Erbse, Kräuter, Ringelblume, Gründüngung | 34–62 %: 1,00 | −0,055 je Prozentpunkt außerhalb, mindestens 0,65 |
| Schatten (`shade`) | Salat, Spinat | 15–32 %: 1,00 (steigt bis 0 % nicht weiter) | −0,8 je über 32 % liegendem Anteil, mindestens 0,45 |

Wirkung:

- **Ertrag:** Ertragsfaktor × Lichtfaktor (voll).
- **Wachstum:** Wachstumsrate × (0,60 + 0,40 × Lichtfaktor).
- **Gesundheit:** Unter Lichtfaktor 0,78 verliert die Pflanze einmal je Woche (0,78 − Lichtfaktor) × 25 Gesundheitspunkte. Das trifft Sonnenkulturen in schattigen oder sehr trüben Wochen und Schattenkulturen in voller Sonne.
- **Wasser:** Der Lichtfaktor ändert nicht den Wasserbedarf; dafür zählt der Schattenanteil: Faktor = 1 − 0,3 × Schattenanteil (0 % = 1,00; 30 % = 0,91; 60 % = 0,82; 100 % = 0,70).

Beispiel: Ein Feld direkt nördlich der Laube hat 74 % Schatten. In einer sonnigen Frühlingswoche (11,5 h Sonne, 14 h Tageslicht) bleiben 7,6 h für die Berechnung, also 3,8 h Sonnenstunden und 27 % Sonnenanteil. Tomaten erreichen dort nur Faktor 0,63, Salat Faktor 1,00.

### 7.4 Versorgung: Wasser und Nährstoffe

- **Wasser:** Der Wochenbedarf je Beet folgt Kultur, Anbauweise, Wetter, Schattenanteil, Hochbeet und Laubmulch. Bei Anschluss wird immer voll geliefert; die Kosten stehen im Bericht.
- **Regenwasser:** Reicht der Speicher nicht, wird der verfügbare Anteil geliefert (`Wasseranteil` = geliefert ÷ Bedarf). Das Wachstum zählt dann nur mit `Wasseranteil × 0,85`. Die Gesundheit sinkt um `15 × (1 − Wasseranteil)` Punkte, mindestens um 1. Jeder Mangel zählt als Trockenwoche und erhöht den Stress. Bei 0 % Wasser wächst nichts, die Pflanze verliert 15 Punkte.
- **Nährstoffe:** Die Bodenfruchtbarkeit beschleunigt das Wachstum mit `0,8 + 0,05 × Fruchtbarkeit` (1 → 0,85; 3 → 0,95; 5 → 1,05). Starkzehrer auf Fruchtbarkeit 1 oder 2 verlieren zusätzlich 10 %. In den Ertrag geht weiterhin `0,75 + 0,1 × Fruchtbarkeit` ein. Kompost, Gründüngung, Leguminosen und Starkzehrer verändern die Fruchtbarkeit wie bisher.
- **Wasserbedarf und Schatten:** Schatten senkt die Verdunstung; das macht Schattenkulturen und schattige Lagen in Trockenphasen wertvoller.

### 7.5 Wetterstress: Hitze, Kälte, Sturm

- **Hitze:** Ab 28 °C verliert jede Pflanze einmal je Woche Gesundheit: niedrige Wärmeliebe (Salat, Spinat, Radieschen, Erbse) 10, mittlere (Karotte, Kartoffel, Gurke, Zucchini, Buschbohne, Zwiebel, Kohlrabi, Kräuter) 6, hohe (Tomate, Kürbis, Ringelblume) 3 Punkte. Schatten mindert den Schaden um bis zu 60 % (Schattenanteil × 1,1), Laubmulch um weitere 20 %. Das ist der Zielkonflikt beim Licht: Schatten schützt vor Hitze, kostet Sonnenkulturen aber Ertrag.
- **Kälte:** Unter 8 °C verlieren Fruchtgemüse und Kulturen mit hoher Wärmeliebe 6 Gesundheitspunkte.
- **Sturm:** Wie bisher verliert eine betroffene Pflanze 12 Punkte, mit Mischkultur 6.
- **Lichtstress:** Siehe 7.3; unter 0,78 Lichtfaktor sinkt die Gesundheit.

### 7.6 Anzeige und Transparenz

- **Wetter im HUD:** Wetterlage, Temperatur, Regen und Sonnenstunden der Woche.
- **Gartenzeile:** „Diese Woche X h Sonne · mittlerer Schattenanteil im Garten: Y %“.
- **Feldinfo:** Sonnenstunden am Feld, Schattenanteil über den Tag und bei einer Kultur der Lichttyp mit aktuellem Ertragsfaktor. Liegt der Faktor unter 0,78, zeigt die Pflanze „Zu wenig Licht“ oder „Zu viel Sonne“. Dieselbe Warnung steht auf der Karte, in der Feldinfo, im Screenreader-Text und im Wochenbericht.
- **Kulturauswahl:** Jede Kultur trägt Sonne, Mischlicht oder Schatten im Namen.
- **Wochenbericht:** Sonnenstunden, Tageslicht und Regen der abgelaufenen Woche sowie je eine Zeile für Lichtmangel, zu viel Sonne, Hitzestress und Kältestress mit Feldern und Summe der Gesundheitspunkte. Der Verlauf speichert die Sonnenstunden je Woche.
- **Barrierefreiheit:** Alle Werte stehen als Text im Feld und im Bericht; Farbe allein trägt keine Information.

### 7.7 Zahlenübersicht

| Größe | Wert |
| --- | --- |
| Tageslicht | Frühling 14 h, Sommer 16 h, Herbst 12 h, Winter 9 h |
| Sonnenanteil Wetter | Sonne 0,82; Hitze 0,86; Trockenphase 0,80; bewölkt 0,32; Sturm 0,30; Regen 0,18 (± 0,06) |
| Schattenabtastung | alle 0,5 h von Sonnenaufgang bis Sonnenuntergang |
| Streulicht im Schatten | 10 % (Faktor 1 − 0,9 × Schattenanteil) |
| Lichtfaktor-Grenzen | 0,45 bis 1,00; Gesundheitsschwelle 0,78 |
| Wachstum aus Licht | 0,60 + 0,40 × Lichtfaktor |
| Wasseranteil bei Mangel | Wachstum × Anteil × 0,85; Gesundheit −15 × (1 − Anteil) |
| Nährstoffe im Wachstum | 0,8 + 0,05 × Fruchtbarkeit; Starkzehrer tief × 0,9 |
| Hitzestress ab 28 °C | 10 / 6 / 3 Gesundheit; Schatten bis −60 %, Laubmulch −20 % |
| Kältestress unter 8 °C | 6 Gesundheit für Fruchtgemüse und hohe Wärmeliebe |

### 7.8 Warum diese Dynamik trägt

Kein einzelner Faktor entscheidet. Eine sonnige Woche hilft Tomaten, stresst Salat aber mit Hitze und Licht. Eine Regenwoche schont den Wassertank, nimmt Sonnenkulturen aber Licht. Schatten kühlt und spart Wasser, kostet Sonnenkulturen jedoch Ertrag. Kompost und Fruchtfolge wirken über die Nährstoffe, Regenwasser über den Wasseranteil, Laubmulch über Wasser und Hitze. Der Spieler kann jede Wirkung vorher in der Feldinfo lesen und im Wochenbericht nachprüfen.

## 8. Budget und Kampagne

### 8.1 Budget im freien Spiel

Vor dem Start wählst du eine Voreinstellung oder ein eigenes Budget. Der Zuschuss wird nach dem Wochenwechsel gezahlt, wenn die neue Woche seit dem Start durch vier teilbar ist; er erscheint im Wochenbericht und als Zeile im HUD.

| Voreinstellung | Startbudget | Zuschuss alle 4 Wochen | Charakter |
| --- | --- | --- | --- |
| Sparsam (`saving`) | 350 € | +40 € | schwer, knapp |
| Hobby (`hobby`) | 700 € | +100 € | mittel, Standard |
| Reich (`rich`) | 1.600 € | +250 € | leicht, viel Spielraum |
| Eigenes Budget (`custom`) | 0–5.000 € | 0–1.000 € | frei wählbar |

Die Wasseranschluss-Grundgebühr von 45 € wird wie bisher beim Start abgezogen. Alte Spielstände ohne Budgetplan erhalten die Voreinstellung Hobby, alte Saisonstände ohne Startwoche die Woche 10.

### 8.2 Kampagnenmodus

Die Kampagne führt in fünf Szenarien vom ersten Beet bis zu schwierigen Aufgaben. Ein Szenario wird erst frei, wenn das vorige geschafft ist; der Fortschritt liegt im Browser unter `pp.campaign.v1` und wird nicht mit dem Spielstand exportiert.

| Nr. | Szenario | Wochen | Start / Zuschuss | Ziele | Abschluss |
| --- | --- | --- | --- | --- | --- |
| 1 | Tutorial durch den Garten | 10–16 | 480 € / +80 € | 1 Beet, 1 Ernte | früher Abschluss |
| 2 | Der verwilderte Garten | 16–26 | 500 € / +60 € | keine hohe Hecke, 33,3 % Anbaufläche, 12 Gestaltung | früher Abschluss |
| 3 | Der perfekte Garten | 26–34 | 550 € / +100 € | 12 Kulturen am Leben, 0 vertrocknet, 10 Ernten, 0 Trockenwochen | Frist (Halten) |
| 4 | Der Reihenhausgarten | 20–30 | 800 € / +100 € | keine hohe Hecke, 33,3 % Anbaufläche, 16 Gestaltung, 4 Insekten | früher Abschluss |
| 5 | Trocken-Sommer | 24–32 | 450 € / +80 € | 5 Ernten, 6 Kulturen am Leben, 0 Trockenwochen | Frist (Halten) |

Der verwilderte Garten startet mit Wiese, Rasen, zwei hohen Hecken, zwei Obstbäumen und vier vertrockneten Beeten. Der perfekte Garten und Trocken-Sommer haben Regenwasser, gefüllte Speicher und vorbereitete Beete; dort zählen Ernte, Wassersparen und das Überleben der Kulturen. Der Reihenhausgarten startet mit Rasen, Bänken und drei hohen Hecken und verlangt zusätzlich Insekten durch Blumen oder Teich.

### 8.3 Anzeige, Abschluss und Fortschritt

Das Kampagnenfeld über dem Garten zeigt Nummer, Titel, Schwierigkeit, Frist, Ziele mit Fortschritt und den nächsten Schritt. Das Tutorial führt dynamisch durch Beetbau, Radieschen, Warten und Ernte. Nach der Wochenauflösung prüft das Spiel die Ziele: Szenarien mit frühem Abschluss enden sofort, Halte-Szenarien erst zur Frist. Das Ergebnisfenster nennt Erfolg oder Fehlschlag, listet alle Ziele und bietet „Nochmal versuchen“ sowie „Zur Kampagne“. Die HUD-Woche zeigt in der Kampagne die Szenariofrist statt Woche 52.

## 9. Wirtschaftliche Leitplanken

- **Kein Geld aus dem Nichts:** Der Kreislauf spart Kosten (Beetbau, Mulch) oder erhöht den Ertrag (Kompost, Mulch, Vogelschutz), er zahlt kein Bargeld aus.
- **Zeit als Preis:** Wiese braucht zwei Wochen bis zur Blüte, Rasen zwei Wochen bis zur Mahd, Laub gibt es nur im Herbst, Holz nur im Winter. Der Spieler kann nicht alles sofort kaufen.
- **Fläche als Preis:** Jede Wiese und jeder Rasen belegt Platz, der nicht als Beet zählt. Die Drittel-Regel bleibt dadurch ein echtes Spannungsfeld.
- **Lager als Preis:** Kompost (10) und Material (100 je Stoff) sind begrenzt. Wer zu viel sammelt, muss zuerst verbrauchen.
- **Anzeige statt Rätsel:** Jede Wirkung steht als Text in der Gartenansicht und in der Anleitung. Der Spieler muss keine Zahlen erraten.

## 10. Roadmap

Die Roadmap leitet sich aus diesem Konzept ab und steht mit Status in `BACKLOG.md`:

| Nr. | Punkt | Größe |
| --- | --- | --- |
| 25 | Spielekonzept „Kleingartenkreislauf“ und Roadmap (dieses Dokument, Backlog, README) | M |
| 26 | Gründecke und Tiere in der Kernlogik: Blumenwiese, Rasen, Mahd, Kompost, Insekten, Vögel, Gestaltung, Schneckenschutz | L |
| 27 | Stoffkreislauf in der Kernlogik: Laub, Baumschnitt, Häckselgut, Beetbau mit Material, Laubmulch, Laubkompost, Speicherung und Migration | L |
| 28 | Oberfläche, zehn Sprachen, Anleitungen und Dokumentation für den Gartenkreislauf | L |
| 29 | Build, Prüfung, Browserprüfung, Vorschau und Veröffentlichung des Gartenkreislaufs | M |
| 30 | Medaillen für Ertrag, Ökologie und Autarkie: Zähler, Berechnung, Ergebnisanzeige, zehn Sprachen, Anleitungen | M |
| 31 | Saatgut-Vorrat und eigene Saatgutkosten, Anzeige von Vorräten und Statistiken, zehn Sprachen, Anleitungen | M |
| 32 | Optik: grüne, rundere Gestaltung, mehr Grafik, weniger Text | M |
| 33 | Strenge Regeln nach BKleingG: keine Regelbrüche, Lärmfenster, Hecke 1,2 m, Gewächshaus, Anleitungen und Sprachen | L |
| 34 | Feldklick mit direkter Auswahl aller jetzt möglichen Aktionen | L |
| 35 | Langsamere Zeit: 1 Sekunde = 1 Spielminute bis 1 Sekunde = 1 Spielstunde | M |
| 36 | Gartenplan von oben: leichte Wiese, Holzzaun und klares Laubendach | S |
| 37 | Regentonnen nur direkt am Regenabfluss der Laube | S |
| 38 | Anbauregel auf ein Drittel nach § 1 BKleingG und BGH III ZR 281/03 korrigiert | S |
| 39 | Pflanzenzustand und Pflanzenstatus auf den Feldern: Phasen, Wasserbedarf, oranges und rotes Ausrufezeichen, vertrocknete Pflanzen | M |
| 40 | Wettermodell mit Sonnenstunden und Tageslicht je Jahreszeit, Speicherung und Migration | M |
| 41 | Feldlichtprofil: zeitgewichteter Schattenanteil, Sonnenstunden je Feld, Lichttypen für Kulturen, Ertrag und Wachstum | L |
| 42 | Versorgung und Stress: Teilwassergabe, Nährstoffwachstum, Hitze, Kälte, Gesundheitsfolgen und Bericht | L |
| 43 | Oberfläche, zehn Sprachen, Anleitungen, Konzept, README, Backlog und Changelog für Licht und Versorgung | L |
| 44 | Build, Prüfskript, Logik-Tests und Browserprüfung der neuen Dynamik | M |
| 45 | Budgetmodell mit den Voreinstellungen Sparsam, Hobby und Reich sowie eigenem Start- und Monatsbudget, Monatszuschuss und Migration | M |
| 46 | Kampagnenmodus mit fünf Szenarien, Freischaltung, Fortschritt, frühem Abschluss und Frist | L |
| 47 | Oberfläche, zehn Sprachen, Anleitungen, Konzept, README, Backlog und Changelog für Budget und Kampagne | L |
| 48 | Build, Prüfskript, Logik-Tests und Browserprüfung für Budget und Kampagne | M |
| 49 | Kontinuierliches Zeitmodell: „1 s = 1 s“, „1 s = 1 Tag“, „Pause“; Aktionen nur bei laufendem Spiel; automatischer Wochenwechsel | L |
| 50 | Zeitmodell in Oberfläche, zehn Sprachen, Anleitungen und Dokumentation | L |
| 51 | Build, Prüfskript, Logik-Tests und Browserprüfung für das Zeitmodell | M |
| 52 | Sonniger Storybook-Garten: Farbpalette und Kartenstil, aufgewertete Gartenkarte, eigene SVG-Pflanzen, Bienen und Schmetterlinge | L |
| 53 | Wetter- und Tageszeit-Effekte auf der Gartenkarte: wandernde Sonne, Wolken, Regen, warmes Abendlicht, Rücksicht auf reduzierte Bewegung | M |
| 54 | Gießen strukturieren: Handgießen, Regentonnen auch am Anschluss, Schlauch und Erdleitung von der Quelle zum Rasensprenger, Wege aus drei Materialien und Drittel-Regel | L |
| 55 | Werkzeuge für Gartenarbeiten: Flachbeet gratis, Werkzeugkauf neu oder gebraucht, langsamer Verschleiß und Bruch | L |
| 56 | Ruhezeiten trennen: leise Arbeiten auch in der Mittagsruhe, nur Motorarbeit (Mähen, Heckenschnitt, Häckseln) bleibt auf die Lärmfenster beschränkt | M |
| 57 | Gewächshaus bepflanzbar: vier Hochbeet-Kacheln, Regen ohne Wirkung, Sonnenbonus mit Mehrwasser, Kulturverträglichkeit, Ernten/Räumen und Migration | L |
| 58 | Gewächshaus flexibel: 1–10 m² Kachel für Kachel (15 €/m²), Erweitern nur angrenzend, Räumen 5 € je leerer Kachel, weiterhin nur ein Gewächshaus | M |
| 59 | Beetabdeckungen (Schutznetz, Schutzplane), Schneckeninvasion mit Maßnahmen, positive und negative Zufallsereignisse, Spätfrost mit Baumkalk | L |
| 60 | Spieldatum neben der Uhrzeit: Beginn am 1. Januar, Arbeitsjahre ohne Jahrtausendzahlen, zehn Sprachen | S |
| 61 | Laube ausbauen (Schuppen bis 24 m²), Stellplätze für Werkzeuge, Innenraum mit Werkzeugregal, Saatgutregal, Werkbank und Couch zum Ausruhen | L |
| 62 | Name „Schreber-Manager by Digiseb“, GitHub-Link immer in Kopf- und Fußbereich | S |
| 63 | Updates sicher ausliefern: HTML netz-zuerst, Cache-Name mit Build-Stand, Hinweis „Neue Version verfügbar“ mit Neuladen | M |
| 64 | Geführte erste Woche: überspringbare Führung mit fünf kleinen Zielen und Erklärung in zehn Sprachen, für freie Spiele | M |
| 65 | Fehlklick zurücknehmen: Rückgängig-Knopf für die letzte Aktion, 15 Sekunden nur im Arbeitsspeicher, zehn Sprachen | S |
| 66 | Jahresrückblick und Gartenchronik: Zusammenfassung über Ernte, Medaillen, Ausgaben und Stoffkreislauf, Chronik je Jahr | M |
| 67 | Breitbild-Layout für 16:9 und immer sichtbarer Pflanzkalender mit Aussaat, Vorzucht, Obst und kommenden Starts | M |
| 68 | Tempo-Stufen „1 s = 1 Min.“ und „1 s = 1 Std.“ wieder einbauen, neben „1 s = 1 s“ und „1 s = 1 Tag“ | S |
| 69 | Hauptansichten Garten, Laube, Baumarkt und Pflanzenmarkt mit Saatgutkauf, ohne internes Scrollen an der Seitenleiste | M |
| 70 | Kleinanzeigen-Markt: wöchentliche Zufallsangebote für gebrauchte Werkzeuge und Spezialpflanzen, Verkauf von Werkzeugen, Saatgut und Ernte | M |
| 71 | Automatisches Ersatzgerät: Bei Werkzeugbruch übernimmt das passende Ersatzgerät mit dem besten Zustand, der Rest bleibt im Inventar | S |
| 72 | Werkzeugaufarbeitung an der Werkbank: eigene und kaputte Werkzeuge gegen Geld auf 100 % Zustand bringen | M |
| 73 | Kleinanzeigen-Karten mit Neupreis, Ersparnis und erwarteten Resteinsätzen sowie Marke „Neu“ am Tab bei neuen Wochenangeboten | S |
| 74 | Teilmengenverkauf für Ernte und Saatgut, Saatgut zusätzlich als ganze Charge | S |
| 75 | Wöchentlich 1–2 befristete Gesuche für Ernte, Saatgut oder Werkzeuge zu einem besseren Preis | S |
| 76 | Versicherungen im Baumarkt: Laubenschutz, Gartenhaftpflicht sowie Werkzeug- und Diebstahlschutz mit Wochenbeitrag, 80 % Erstattung und Kündigung | M |
| 77 | Fehlerbehebung: alte freie Spielstände ohne erste-Woche-Führung erhalten gebrauchtes Startwerkzeug, Werkzeugdiebstahl mit passendem Ersatzgerät, fehlendes Werkzeug nennt den Baumarkt | S |

## 11. Offene Ideen (noch nicht in der Roadmap)

Diese Ideen sind bewusst nicht umgesetzt. Sie kommen in den Backlog, wenn der Nutzer sie möchte oder wenn ein späterer Punkt sie braucht:

- **Bienenstock** und **Insektenhotel** als Bauwerke mit eigener Bestäubungswirkung (+Ertrag für Obst).
- **Regenwürmer** und **Bodenleben**: langfristiger Fruchtbarkeitsbonus durch Mulch und Kompost.
- **Unkraut und Beikraut**: reduziert Ertrag, wird durch Mulch und Hacken unterdrückt.
- **Gründüngung mit Blüte** (Phacelia, Senf) als Zwischenfrucht vor der Winterpause.
- **Werkzeugverleih** im Verein: Häcksler und Rasenmäher gemeinsam nutzen, statt selbst zu kaufen.
- **Tauschbörse** mit Nachbarn: Überschuss gegen Saatgut oder Kompost.
- **Wetterfolgen für Tiere**: Regen mindert Insekten, Sturm beschädigt Nistplätze.
- **Saisonale Blütezeiten**: Blumenwiese blüht nur Frühling bis Herbst, nicht im Winter.
- **Kohlenstoffspeicher**: Kompost und Mulch langfristig als Klimabeitrag im Ergebnisbericht.

## 12. Pflege dieses Dokuments

- Jeder neue Roadmap-Punkt bekommt hier einen Abschnitt oder einen Eintrag in der Roadmap-Tabelle und in `BACKLOG.md`.
- Wird eine Zahl geändert, werden `src/core.js`, diese Tabelle, die zehn Anleitungen und die Tests im selben Punkt geändert.
- Nicht geprüfte oder nur geplante Teile stehen ausdrücklich unter „Offene Ideen“ und nicht in der Roadmap.
- Das Dokument folgt der Lizenz des Projekts: GPL-3.0-only, Copyright (c) 2026 Schreber-Manager Contributors.
