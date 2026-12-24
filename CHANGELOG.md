# Changelog

Alle wesentlichen Änderungen an Parzellen-Profi stehen in dieser Datei. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionen folgen [Semantischer Versionierung](https://semver.org/lang/de/).

## [Unreleased]

Noch keine Änderungen.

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
