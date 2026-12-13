# Phase 1: Such-Generator

Stand: umgesetzt und geprüft.

## Ziel

Aus einer Wörterliste entsteht ein lösbares Suchgitter mit gespeicherter Lösung. Alles sind reine TypeScript-Funktionen mit Tests. Eine Oberfläche gibt es erst in Phase 2.

Datenmodell und allgemeine Generator-Regeln stehen in `specs/tech-stack.md`. Hier steht nur, was für diese Phase dazukommt.

## Entschieden

- **Keine Teilwörter im selben Rätsel.** Steckt ein Wort vorwärts oder rückwärts in einem anderen („See" in „Stausee", „Tor" in „Brot"), kommt höchstens eines von beiden ins Rätsel. Das betrifft 43 der 76 Listen.
- **Zufällige Doppelfunde sind erlaubt.** Ergeben die Füllbuchstaben zufällig ein gesuchtes Wort ein zweites Mal, bleibt das so. Als Lösung gilt die Stelle in `placements`. Für Zahlen regelt Phase 6 das eigens.
- **Wenn Wörter nicht passen, entscheidet der Mensch.** Ein Popup bietet an, das Rätsel ohne diese Wörter zu erstellen oder das Gitter zu vergrößern. Der Generator liefert dafür die Daten, das Popup selbst kommt in Phase 2.
- **Nie Umlaute im Gitter.** Gitter und Füllbuchstaben bestehen nur aus A bis Z. Ä, Ö, Ü und ß werden zu AE, OE, UE und SS.

## Dateien

| Datei in `src/app/puzzles/` | Inhalt |
|---|---|
| `puzzle.ts` | Typen für Rätsel aus `specs/tech-stack.md` |
| `random.ts` | Zufallsgenerator mit Startwert |
| `select-words.ts` | Wörter aus einer Liste auswählen |
| `search-generator.ts` | Wörter platzieren und Gitter auffüllen |

Der Typ für Wörterlisten liegt in `src/app/wordlists/wordlist.ts`. Tests stehen als `*.spec.ts` neben der jeweiligen Datei.

## Verhalten

### Wörter auswählen

- Eingabe: Wörter, gewünschte Anzahl, Startwert.
- Die Wörter werden gemischt und der Reihe nach genommen. Ein Wort, das mit einem schon gewählten ein Teilwort-Paar bildet, wird übersprungen.
- Verglichen wird die Schreibweise im Gitter (Großbuchstaben A bis Z, ohne Leer- und Bindestriche). Gleiche Wörter zählen nur einmal.
- Gibt es nicht genug passende Wörter, kommt die größte gefundene Auswahl zurück und das Ergebnis nennt die fehlende Anzahl.

Bei den mitgelieferten Listen reicht es für 20 Wörter: In einer Simulation mit 3000 zufälligen Reihenfolgen je Liste blieben immer mindestens 23 übrig (Liste „Winter").

### Gitter erzeugen

- Eingabe: Wörter, Spalten, Zeilen, Alphabet, Startwert.
- Lange Wörter werden zuerst platziert, weil sie am schwersten unterzubringen sind.
- Ein Wort, das länger ist als beide Seiten des Gitters, gilt sofort als nicht platzierbar.
- Scheitert ein Versuch, beginnt der Generator mit leerem Gitter neu, bis die feste Höchstzahl an Versuchen erreicht ist.
- Freie Zellen werden mit Zufallszeichen aus dem Alphabet gefüllt. Für Wörter ist das A bis Z.
- Gleiche Eingabe mit gleichem Startwert ergibt dasselbe Rätsel.

### Ergebnis

```ts
interface SearchResult {
  puzzle: SearchPuzzle;  // enthält alle platzierten Wörter
  unplaced: string[];    // leer, wenn alles passt
}
```

Bei mehreren gescheiterten Versuchen zählt der mit den wenigsten fehlenden Wörtern. Ist `unplaced` nicht leer, zeigt Phase 2 das Popup:

- **Ohne diese Wörter erstellen:** `puzzle` wird übernommen, wie es ist.
- **Gitter vergrößern:** Der Generator läuft mit größerem Gitter noch einmal.

## Aufgaben

- [x] Typen für Rätsel und Wörterlisten
- [x] Zufallsgenerator mit Startwert
- [x] Wortauswahl ohne Teilwort-Paare
- [x] Generator mit acht Richtungen und begrenzten Versuchen

## Tests

- [x] Jedes Wort steht an den Zellen seiner `placements`, auch bei Kreuzungen
- [x] Über viele Startwerte kommen alle acht Richtungen vor
- [x] Gleicher Startwert ergibt dasselbe Rätsel, ein anderer ein anderes
- [x] Keine Auswahl enthält ein Teilwort-Paar, geprüft mit allen mitgelieferten Listen
- [x] Umlaute, `ß`, Leer- und Bindestriche werden richtig umgesetzt
- [x] Zu langes Wort und zu volles Gitter: Der Generator endet und nennt die Wörter in `unplaced`

## Fertig, wenn

- aus jeder der 76 Listen mit je 100 Startwerten 20 Wörter vollständig in ein 25×25-Gitter passen,
- unmögliche Eingaben ein Ergebnis mit `unplaced` liefern statt einer Endlosschleife,
- `npm test -- --watch=false` und `npm run build` fehlerfrei durchlaufen.
