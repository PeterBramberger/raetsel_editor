# Roadmap

Jede Phase endet mit etwas Benutzbarem. `[x]` heißt fertig und geprüft.

## Phase 0: Grundlage

- [x] Angular-Projekt anlegen
- [x] CLAUDE.md und Specs schreiben
- [x] Export-Skript für die Datenbank schreiben
- [x] Datenbank nach `public/data/wordlists.json` exportieren (76 Listen, 2210 Wörter)

## Phase 1: Such-Generator

Details: `specs/phasen/phase-1-such-generator.md`

- [x] Modelle für Rätsel und Wörterlisten
- [x] Zufallsgenerator mit Startwert
- [x] Generator für Wörtersuche mit acht Richtungen
- [x] Tests: alle Wörter auffindbar, Kreuzungen stimmen, zu kleines Gitter wird gemeldet

**Fertig, wenn** 20 Wörter zuverlässig in ein 25×25-Gitter passen und unmögliche Eingaben eine Meldung statt einer Endlosschleife ergeben.

## Phase 2: Ein Rätsel in der Oberfläche

Details: `specs/phasen/phase-2-oberflaeche.md`

- [x] Wörterliste wählen und ihre Wörter anzeigen
- [x] Wortanzahl und Gittergröße einstellen, mit sinnvollen Grenzen
- [x] Vorschau mit ein- und ausblendbarer Lösung

## Phase 3: Warenkorb und eigene Listen

Details: `specs/phasen/phase-3-heft-und-listen.md`

- [x] Mehrere Rätsel auf einmal ins Heft legen
- [x] Umsortieren (Maus und Tastatur), entfernen, neu würfeln
- [x] Wörter ergänzen und eigene Listen anlegen
- [x] Heft und eigene Listen in `localStorage` speichern
- [x] Listen als JSON exportieren und importieren

## Phase 4: PDF

Details: `specs/phasen/phase-4-pdf.md`

- [x] A4-Seite nach `specs/tech-stack.md`, Abschnitt „Seitenlayout"
- [x] Optionale Lösungsseiten
- [ ] Probedruck auf Lesbarkeit prüfen
- [x] Ein Heft mit 71 Rätseln wie das Original als Belastungstest

**Fertig, wenn** das Heft für Oma ohne Excel und Word entsteht.

## Phase 5: Veröffentlichen

Details: `specs/phasen/phase-5-veroeffentlichen.md`

- [x] Git-Repository, GitHub Actions, GitHub Pages
- [x] `base-href` auf den Repository-Namen setzen

## Phase 6: Zahlensuche

Details: `specs/phasen/phase-6-zahlensuche.md`

- [x] Zufällige Zahlen mit einstellbarer Länge erzeugen
- [x] Such-Generator mit Ziffern als Alphabet nutzen
- [x] Verhindern, dass eine gesuchte Zahl zufällig mehrfach im Gitter steht

## Phase 7: Punkteraster

Details: `specs/phasen/phase-7-punkteraster.md`

- [x] Zufällige, zusammenhängende Figuren in drei Schwierigkeitsstufen
- [x] Oben leeres Raster zum Bearbeiten, unten die vorgezeichnete Figur, in Vorschau und PDF
- [x] Außenrahmen um beide Raster

## Phase 8: Sudoku

Details: `specs/phasen/phase-8-sudoku.md`

- [x] Generator mit Startwert, genau eine Lösung, punktsymmetrische Vorgaben
- [x] Fünf Stufen nach Zahl der freien Felder (36 bis 56)
- [x] Auswahl der Stufe, Vorschau mit Lösung, Heft und PDF
- [x] Infokästchen zu jeder Rätselart, kein Regeltext unter dem Sudoku
- [ ] Probedruck auf Lesbarkeit prüfen

## Phase 9: Fragenpools

Details: `specs/phasen/phase-9-fragenpools.md`

- [x] Pool „Bayern" (66 Einträge)
- [x] Pool „Küche, Natur und Alltag (polnisch)" (88 Einträge)
- [x] Pool „Küche, Natur und Alltag" ohne polnische Inhalte (59 Einträge)
- [x] Reiter „Fragenpools": anlegen, ändern, löschen, zurücksetzen
- [x] Speichern in `localStorage`, Export und Import als JSON

## Phase 10: Kreuzworträtsel

Details: `specs/phasen/phase-10-kreuzwortraetsel.md`

- [x] Freies Kreuzworträtsel aus einem Pool, höchstens 15×15
- [x] Nummerierte Fragen „Waagerecht" und „Senkrecht"
- [x] Wählbares Lösungswort aus markierten Feldern
- [x] Vorschau mit Lösung, Heft und PDF
- [ ] Probedruck auf Lesbarkeit prüfen
