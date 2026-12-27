# Spielekonzept – Der Kleingarten als Kreislauf

Dieses Dokument beschreibt die Spielidee von Parzellen-Profi als Ganzes und ist die Grundlage für die Roadmap in `BACKLOG.md`. Es wird mit jedem erledigten Roadmap-Punkt aktualisiert. Der Stand unten nennt, was bereits spielbar ist und was noch offen ist.

- **Stand:** Dezember 2026, Roadmap-Punkte 25–39 (Gartenkreislauf, Medaillen, Saatgut und Statistik, Optik, strenge Regeln nach BKleingG, direkte Feldauswahl, langsamere Zeit, Gartenplan von oben, Regentonnen am Regenabfluss, Anbauregel ein Drittel nach BGH, Pflanzenzustand und Pflanzenstatus) umgesetzt; Version 1.0.0.
- **Geltung:** Konzept und Umsetzung. Wenn sich Zahlen ändern, werden zuerst `src/core.js` und die Tabelle in diesem Dokument geändert, danach Anleitungen und Tests.

## 1. Leitidee

Parzellen-Profi ist eine Kleingarten-Simulation, die den Garten nicht als Sammlung einzelner Kulturen zeigt, sondern als **Kreislauf**. Alles, was im Garten wächst, wächst nicht nur für die Ernte, sondern hat eine zweite Aufgabe: Blumen ernähren Insekten, Insekten ernähren Vögel, Vögel fressen Schädlinge, Gras und Laub werden zu Kompost, Kompost wird zu Bodenfruchtbarkeit, Holz wird zu Beetrahmen und Häckselgut.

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
- **Anzeige:** Der Bereich „Gartenkreislauf“ im Seitenpanel zeigt Insekten und Vögel jede Woche sowie die Stoffmengen. Die Feldbeschreibung nennt Art und Alter der Gründecke.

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
| Flachbeet | 3,00 € | 2,25 € (−25 %) | nicht erlaubt |
| Hochbeet | 17,50 € | 10,50 € (−40 %) | 12,25 € (−30 %) |

- Der Preisvorteil gilt je Kachel. Bauen ist Lärmarbeit und nur von 8 bis 13 und von 15 bis 20 Uhr möglich.
- Fehlt Material, meldet das Spiel `error.noWood` oder `error.noChips`; Häckselgut für ein Flachbeet wird mit `error.chipsRaisedOnly` abgelehnt.
- Ein Beet speichert sein Baumaterial (`bedMaterial`) für die Anzeige. Es ändert die Erträge nicht, sondern nur den Baupeis.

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
| Ruhezeiten | Mittagsruhe 13–15 Uhr, Nachtruhe 20–8 Uhr; Bauen, Räumen, Mähen und Heckenschnitt nur 8–13 und 15–20 Uhr; kein Rabatt, kein Verstoßzähler | Vereinsregel |
| Gewächshaus | höchstens eines, 2 × 2 Kacheln (4 m²), Gestaltung +3; angrenzende Beete 2 Wochen früher oder später, 8 % schnelleres Wachstum | Vereinsregel |

- **Alte Spielstände:** Eine 1,8-m-Hecke aus früheren Versionen bleibt erhalten, wird als Problem gemeldet und kann auf 1,2 m zurückgeschnitten werden. Der Verstoßzähler bleibt für die Statistik erhalten, löst aber keine neuen Verstöße mehr aus.
- **Tempo und Tagesrunde:** Die Runde startet um 8:00 Uhr, damit Lärmarbeiten sofort möglich sind, und läuft bis 24:00 Uhr. Jede reale Sekunde bringt 1, 5, 15 oder 60 Spielminuten: langsamste Stufe 1 s = 1 Spielminute (ein Tag mit 24 Stunden dauert 24 Minuten), schnellste Stufe 1 s = 1 Spielstunde (ein Tag dauert 24 Sekunden). Standard sind 15 Spielminuten pro Sekunde (96 Sekunden je Tag). Die Uhr zeigt Stunden und Minuten.
- **Keine Abweichung:** Nicht erlaubte Aktionen erscheinen gar nicht erst in der Auswahl. Ein Gewächshaus ist nur einmal baubar; Bäume und Beete direkt daneben folgen der verschobenen Anbauzeit.

### 6.4 Direkte Feldauswahl

Ein Klick oder Tipp auf ein Feld öffnet im Seitenpanel die Liste aller jetzt möglichen Aktionen als direkte Knöpfe, gruppiert nach Bauen, Bauwerke, Säen, Pflanzen und Pflege. Die Liste filtert nach Feldzustand, Jahreszeit (Anbauzeitfenster), Tageszeit (Lärmfenster) und Bestand (z. B. kein zweites Gewächshaus, nur verfügbares Material).

- **Pflanze zuerst:** Ein Klick auf eine Pflanze zeigt nur die erlaubten Anbauweisen mit Preis und einen Knopf „Andere Pflanze wählen“; ein weiterer Klick pflanzt.
- **Schmale Bildschirme:** Unter 900 px scrollt die Auswahl automatisch ins Seitenpanel, außer beim Klick auf die Laube.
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
- **Schutz in der Kernlogik:** `rainBarrelSpot` prüft Versorgung, Nähe zum Abfluss und freie Wiese; `buildStructure` lehnt jede andere Stelle mit `error.rainBarrelDownpipe` ab. Bei Wasseranschluss bleibt es bei `error.rainOnly`.
- **Alte Spielstände und Tank:** Regentonnen aus früheren Ständen bleiben stehen und zählen weiter mit. Der Wassertank (1000 L) ist nicht an den Abfluss gebunden und passt überall auf freie Wiese.
- **Sammelmenge:** Die Regensammlung bleibt die Laubendachfläche in m² × Regen in mm × 0.8. Jede Tonne fasst 300 L; die Tonnen bestimmen nur die Speichermenge.

### 6.7 Pflanzenzustand und Pflanzenstatus

Jede Beetkachel mit Pflanze zeigt von oben, wie die Pflanze steht. Die Zeichnung ist ein kleines Inline-SVG, keine Fremdbilder, und nutzt die Fruchtfarbe der Kultur:

| Phase | Anteil der Wachstumswochen | Darstellung |
| --- | --- | --- |
| Steckling | unter 20 % | zwei kleine Blätter, kurzer Stängel |
| Wachstum | 20 % bis unter 55 % | größere Blätter |
| Fruchtansatz | 55 % bis unter 80 % | Pflanze mit zwei kleinen Früchten |
| Frucht wächst | 80 % bis unter 100 % | Pflanze mit drei größeren Früchten |
| Erntereif | ab 100 % | fünf große Früchte, zusätzlich ✓ |
| Vertrocknet | Gesundheit 0 | braune, hängende Blätter und Stängel |

Gründüngung nutzt dieselben Phasen und zeigt statt Früchten gelbe Knospen und Blüten. Unter der Pflanze sitzt ein kleines blaues Wasserzeichen mit dem Wasserbedarf pro Woche (z. B. „💧2,5“; die Feldinfo nennt Liter und Woche ausgeschrieben). Vertrocknete Pflanzen zeigen kein Wasserzeichen.

Ein Ausrufezeichen oben links fasst den Zustand zusammen:

| Stufe | Bedeutung | Regeln |
| --- | --- | --- |
| Orange `!` | Warnung: etwas fehlt | Gesundheit 31–60, ein trockener Tag, Fruchtbarkeit 2 bei Starkzehrern, Schatten für sonnenliebende Kulturen |
| Rot `!` | Problem: jetzt handeln | Gesundheit ≤ 30, zwei trockene Wochen, Fruchtbarkeit 1 bei Starkzehrern, Pflanze vertrocknet |

Bei mehreren Meldungen zeigt die Kachel die schwerste Stufe; die Feldinfo listet jede Meldung einzeln auf. Die Unterscheidung hängt nicht allein an der Farbe: Das Ausrufezeichen, die Umrandung der Kachel und die Klartextzeilen in der Feldinfo und im Screenreader-Text tragen dieselbe Information.

Eine Pflanze, deren Gesundheit auf 0 fällt, wird nicht mehr still entfernt. Sie bleibt als vertrocknetes Gerippe auf dem Beet (`withered: true`), wächst nicht weiter, braucht kein Wasser und lässt sich weder ernten noch überpflanzen. Erst „Feld räumen“ entfernt Beet und Gerippe; danach ist das Beet wieder frei. Das gilt auch für Gründüngung. Alte Spielstände kennen das Merkmal nicht und laden mit `withered: false`.

## 7. Wirtschaftliche Leitplanken

- **Kein Geld aus dem Nichts:** Der Kreislauf spart Kosten (Beetbau, Mulch) oder erhöht den Ertrag (Kompost, Mulch, Vogelschutz), er zahlt kein Bargeld aus.
- **Zeit als Preis:** Wiese braucht zwei Wochen bis zur Blüte, Rasen zwei Wochen bis zur Mahd, Laub gibt es nur im Herbst, Holz nur im Winter. Der Spieler kann nicht alles sofort kaufen.
- **Fläche als Preis:** Jede Wiese und jeder Rasen belegt Platz, der nicht als Beet zählt. Die Drittel-Regel bleibt dadurch ein echtes Spannungsfeld.
- **Lager als Preis:** Kompost (10) und Material (100 je Stoff) sind begrenzt. Wer zu viel sammelt, muss zuerst verbrauchen.
- **Anzeige statt Rätsel:** Jede Wirkung steht als Text im Seitenpanel und in der Anleitung. Der Spieler muss keine Zahlen erraten.

## 8. Roadmap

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

## 9. Offene Ideen (noch nicht in der Roadmap)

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

## 10. Pflege dieses Dokuments

- Jeder neue Roadmap-Punkt bekommt hier einen Abschnitt oder einen Eintrag in der Roadmap-Tabelle und in `BACKLOG.md`.
- Wird eine Zahl geändert, werden `src/core.js`, diese Tabelle, die zehn Anleitungen und die Tests im selben Punkt geändert.
- Nicht geprüfte oder nur geplante Teile stehen ausdrücklich unter „Offene Ideen“ und nicht in der Roadmap.
- Das Dokument folgt der Lizenz des Projekts: GPL-3.0-only, Copyright (c) 2026 Parzellen-Profi Contributors.
