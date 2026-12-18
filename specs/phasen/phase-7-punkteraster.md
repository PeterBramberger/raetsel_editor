# Phase 7: Punkteraster

Stand: umgesetzt, der Probedruck auf Papier steht noch aus. Baut auf den Phasen 2 bis 4 auf.

## Ziel

Eine dritte Rätselart: Unten steht eine Figur aus Punkten und Linien, oben ein leeres Punkteraster, in das man sie überträgt.

## Entschieden

- **Drei Stufen:**

  | Stufe | Punkte | Linien |
  |---|---|---|
  | Leicht | 5×5 | 8 |
  | Mittel (Standard) | 7×7 | 14 |
  | Schwer | 9×9 | 22 |

- **Nur gerade Linien:** Jede verbindet zwei direkt benachbarte Punkte, waagerecht oder senkrecht.
- **Figuren sind zufällig** und zusammenhängend.
- **Figuren selbst zeichnen ist nicht geplant.**

## Verhalten

### Generator

- Eine reine Funktion in `src/app/puzzles/`. Eingabe: Spalten, Zeilen, Linienanzahl, Startwert. Ergebnis: ein `DotGridPuzzle`.
- Die erste Linie ist zufällig. Jede weitere beginnt an einem Punkt, der schon zur Figur gehört. So bleibt die Figur immer zusammenhängend.
- Keine Linie kommt doppelt vor.
- Die Figur reicht in Breite und Höhe mindestens über die Hälfte des Rasters, damit sie nicht in einer Ecke klumpt. Sonst wird neu gewürfelt, mit begrenzter Zahl an Versuchen.

### Oberfläche

- „Punkteraster" kommt als dritte Art zur Auswahl aus Phase 6 dazu. Einstellbar ist nur die Stufe.
- Der Titel ist „Punkteraster".
- Die Vorschau zeigt wie der Druck beide Raster untereinander. „Lösung anzeigen" entfällt, weil die Figur unten schon die Lösung ist.
- Ins Heft legen, umsortieren und neu würfeln funktioniert wie bei den anderen Arten.

### PDF

- Beide Raster sind gleich groß: 10 cm breit und hoch, linksbündig. Zwischen den Punkten liegen damit 2,5 cm, 1,7 cm oder 1,25 cm.
- Punkte sind gut sichtbar (2 mm), Linien kräftig (1 mm).
- Jedes Raster hat einen dünnen Außenrahmen (0,3 mm) mit 5 mm Abstand zu den äußeren Punkten, in Vorschau und PDF.
- Punkteraster stehen nicht auf den Lösungsseiten.

## Aufgaben

- [x] Generator für Figuren
- [x] Auswahl der Art und Stufe
- [x] Vorschau mit beiden Rastern
- [x] Heft und PDF

## Tests

- [x] Figur ist zusammenhängend und hat genau die eingestellte Zahl an Linien, über viele Startwerte
- [x] Alle Linien sind waagerecht oder senkrecht, einen Punktabstand lang und im Raster
- [x] Gleicher Startwert ergibt dieselbe Figur
- [x] Lösungsseiten überspringen Punkteraster, die Seitenverweise der übrigen stimmen

## Fertig, wenn

- ein Heft mit allen drei Rätselarten als PDF stimmt,
- ein Probedruck zeigt, dass man im oberen Raster bequem mit dem Stift zeichnen kann,
- Tests und Build fehlerfrei durchlaufen.
