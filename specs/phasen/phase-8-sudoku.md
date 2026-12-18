# Phase 8: Sudoku

Stand: umgesetzt, der Probedruck auf Papier steht noch aus. Baut auf den Phasen 2 bis 4 auf.

## Ziel

Eine vierte Rätselart: klassisches Sudoku mit 9×9 Feldern in fünf Schwierigkeitsstufen, mit Lösung, Heft und PDF wie bei den anderen Arten.

## Entschieden

- **Nur 9×9.** Kleinere Größen und Varianten wie Killer- oder X-Sudoku sind nicht geplant.
- **Fünf Stufen nach der Zahl der freien Felder:** Mehr freie Felder heißt schwieriger.

  | Stufe | Freie Felder | Vorgaben |
  |---|---|---|
  | Sehr leicht | 36 | 45 |
  | Leicht | 42 | 39 |
  | Mittel (Standard) | 48 | 33 |
  | Schwer | 52 | 29 |
  | Sehr schwer | 56 | 25 |

- **Genau eine Lösung,** sonst wäre das Sudoku nicht eindeutig lösbar.
- **Lösungsschritte werden nicht bewertet.** Zwei Sudokus mit gleich vielen freien Feldern können sich deshalb unterschiedlich schwer anfühlen. Ab „Schwer" kann es vorkommen, dass man fortgeschrittene Schritte braucht.
- **Punktsymmetrische Vorgaben** wie in Zeitungen.
- **Keine neuen Pakete.** Generator und Löser sind eigene, reine TypeScript-Funktionen.

## Verhalten

### Generator

Eine reine Funktion in `src/app/puzzles/sudoku.ts`. Eingabe: Zahl der freien Felder und Startwert. Ergebnis: ein `SudokuPuzzle` oder `null`.

1. **Volle Lösung:** per Backtracking füllen, die Reihenfolge der Ziffern kommt aus dem Zufallsgenerator mit Startwert.
2. **Felder leeren:** Feld und Spiegelfeld werden paarweise in zufälliger Reihenfolge geleert. Ein Paar bleibt leer, wenn das Sudoku weiterhin genau eine Lösung hat. Das prüft ein Löser, der nach der zweiten Lösung abbricht.
3. **Mitte:** Das mittlere Feld ist sein eigenes Spiegelfeld. Es wird nur bei ungerader Zielzahl geleert.
4. **Ende:** Ist die Zielzahl erreicht, ist das Sudoku fertig. Lassen sich vorher keine Paare mehr leeren, beginnt ein neuer Versuch. Höchstens 100 Versuche.

Klappt es nicht, meldet die Oberfläche: „Gerade ließ sich kein passendes Sudoku erzeugen. Bitte neu würfeln."

Eine Simulation mit je 100 Startwerten zeigt, wo die Grenze liegt:

| Freie Felder | gelungen | Zeit im Schnitt | Zeit höchstens |
|---|---|---|---|
| 36 bis 52 | 100 % | unter 1 ms | 4 ms |
| 54 | 100 % | 2 ms | 6 ms |
| 56 | 100 % | 9 ms | 43 ms |
| 58 | 38 % | 78 ms | 144 ms |
| 60 | 0 % | 101 ms | 177 ms |

Deshalb hört die schwerste Stufe bei 56 auf.

### Oberfläche

- „Sudoku" kommt als vierte Art zur Auswahl dazu. Einstellbar ist nur die Stufe.
- Der Titel ist „Sudoku – Mittel" usw.
- Die Vorschau zeigt das Gitter wie im Druck. „Lösung anzeigen" füllt die freien Felder mit grauen Ziffern.
- Die Zeile im Heft zeigt „9×9, 48 freie Felder".
- Ins Heft legen, umsortieren und neu würfeln funktioniert wie bei den anderen Arten.

### PDF

- Ein Sudoku pro A4-Seite, linksbündig wie die anderen Arten.
- Felder sind 1,6 cm groß, das Gitter ist damit 14,4 cm breit. Ziffern 28 pt, zentriert.
- Dünne Linien (0,3 mm) zwischen den Feldern, kräftige Linien (0,8 mm) um die 3×3-Blöcke und außen. Die Regel „keine inneren Linien" gilt nur für Wörter- und Zahlensuche.
- Unter dem Gitter steht die Regel: „Trage die Ziffern 1 bis 9 so ein, dass jede in jeder Zeile, jeder Spalte und jedem Block genau einmal vorkommt."
- **Lösungsseiten:** dasselbe Raster mit vier Gittern wie in Phase 4, jedes 7,2 cm breit. Vorgaben schwarz und fett, ergänzte Ziffern grau.

## Datenmodell

```ts
interface SudokuPuzzle {
  type: 'sudoku';
  id: string;
  title: string;
  seed: number;
  /** Zeilenweise: `givens[y][x]`, `null` heißt freies Feld. */
  givens: (number | null)[][];
  /** Die Lösung, vollständig ausgefüllt. */
  solution: number[][];
}

interface SudokuSettings {
  type: 'sudoku';
  emptyCells: number;
}
```

`Puzzle` und `PuzzleSettings` werden um diese Typen erweitert.

## Aufgaben

- [x] Volle Lösung per Backtracking mit Startwert
- [x] Zählender Löser
- [x] Generator mit Symmetrie und begrenzten Versuchen
- [x] Simulation der Erfolgsquote
- [x] Auswahl der Art und Stufe
- [x] Vorschau mit ein- und ausblendbarer Lösung
- [x] Heft, PDF-Seite und Lösungsseiten

## Tests

- [x] Jede Lösung ist ein gültiges Sudoku: jede Ziffer einmal pro Zeile, Spalte und Block
- [x] Die Vorgaben stimmen mit der Lösung überein und sind punktsymmetrisch
- [x] Jede Stufe hat genau so viele freie Felder wie eingestellt und genau eine Lösung, über viele Startwerte
- [x] Gleicher Startwert ergibt dasselbe Sudoku
- [x] Lösungsseiten zeigen Sudokus mit richtigem Seitenverweis, zusammen mit den anderen Arten

## Fertig, wenn

- jede Stufe mit je 100 Startwerten ein Sudoku ergibt, jedes in höchstens einer Sekunde,
- ein Heft mit allen vier Rätselarten als PDF stimmt,
- ein Probedruck zeigt, dass die Ziffern gut lesbar sind und man bequem in die Felder schreiben kann,
- Tests und Build fehlerfrei durchlaufen.
