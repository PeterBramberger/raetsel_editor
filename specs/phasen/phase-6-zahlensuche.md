# Phase 6: Zahlensuche

Stand: umgesetzt und geprüft. Baut auf den Phasen 1 bis 4 auf.

## Ziel

Neben Wörtern lassen sich auch Zahlen in einem Zifferngitter suchen, mit demselben Generator, Heft und PDF-Export.

## Entschieden

- **Zahlen sind immer zufällig.** Eigene Zahlen kann man nicht eingeben.
- **Die Länge ist einstellbar,** voreingestellt sind 2 bis 4 Ziffern.
- **Eigene, kleinere Gittergrößen** mit voreingestellter Anzahl:

  | Größe | Gitter | Zahlen |
  |---|---|---|
  | Klein | 6×6 | 5 |
  | Mittel | 8×8 | 8 |
  | Groß (Standard) | 10×10 | 10 |

- **Größerer Druck als bei der Wörtersuche,** weil die Seite sonst fast leer wäre.
- **Jede gesuchte Zahl steht genau einmal im Gitter.** Anders als bei Wörtern sind zufällige Doppelfunde nicht erlaubt, weil sie bei kurzen Zahlen ständig vorkämen.

## Verhalten

### Oberfläche

- Im Reiter „Rätsel" wählt man zuerst die Art: „Wörtersuche" oder „Zahlensuche".
- Neben jeder Art steht ein Infokästchen (ⓘ). Beim Drüberfahren mit der Maus oder per Tastaturfokus erklärt es in ein bis zwei Sätzen, wie das Rätsel funktioniert.
- Bei der Zahlensuche ersetzen „Kürzeste Zahl" und „Längste Zahl" die Wörterliste. Möglich sind 2 bis 6 Ziffern, damit jede Zahl auch ins kleinste Gitter passt.
- Ein Wechsel der Größe setzt die Anzahl auf den voreingestellten Wert.
- Der Titel ist „Zahlensuche", die Überschrift unter dem Gitter „Lösungszahlen".

### PDF

- Ein Rätsel pro Seite, Aufbau wie bei der Wörtersuche. Zellen sind 1,2 cm groß, Ziffern etwa 26 pt. 10×10 ist damit 12 cm breit.
- Die Lösungszahlen stehen in zwei Spalten.
- Auf den Lösungsseiten gilt dasselbe Raster mit vier Gittern wie in Phase 4.

### Zahlen auswählen

- Die erste Ziffer ist nie 0.
- Keine Zahl steckt vorwärts oder rückwärts in einer anderen.
- Zahlen, die rückwärts gleich sind, zum Beispiel 22 oder 474, kommen nicht vor. Sie wären immer in zwei Richtungen lesbar.

### Doppelfunde verhindern

1. Nach dem Platzieren und Auffüllen sucht der Generator jede Zahl in allen acht Richtungen.
2. Liegt ein zusätzlicher Fund auf mindestens einer Füllzelle, wird dort eine andere Ziffer eingesetzt und erneut geprüft.
3. Besteht er nur aus Ziffern platzierter Zahlen, beginnt ein neuer Versuch.

Auch hier ist die Zahl der Versuche begrenzt.

Wie oft ein einzelner Versuch mit 2 bis 4 Ziffern gelingt, zeigt eine Simulation mit je 1000 Versuchen:

| Gitter | Zahlen | gelungen |
|---|---|---|
| 6×6 | 5 | 53 % |
| 8×8 | 8 | 30 % |
| 10×10 | 10 | 23 % |

Der Standard braucht also meist mehrere Versuche. Mit höchstens 200 Versuchen klappt er praktisch immer, ein Versuch dauert unter einer Millisekunde. Mehr Zahlen im selben Gitter senken die Quote deutlich: 12 Zahlen in 10×10 gelingen nur noch in 10 % der Versuche.

Klappt es nicht, erscheint statt des Popups aus Phase 2 ein Hinweis: „Mit so kurzen Zahlen geht das nicht. Wähle längere oder weniger Zahlen oder ein größeres Gitter."

## Aufgaben

- [x] Zahlen nach den Regeln oben erzeugen
- [x] Such-Generator mit Ziffern als Alphabet nutzen
- [x] Doppelfunde verhindern
- [x] Auswahl der Rätselart und Einstellungen
- [x] Vorschau, Heft und PDF mit Zahlen prüfen

## Tests

- [x] Jede Zahl ist genau einmal im Gitter zu finden, über viele Startwerte
- [x] Keine Zahl ist in einer anderen enthalten oder rückwärts gleich
- [x] Unmögliche Einstellungen enden mit dem Hinweis statt in einer Endlosschleife
- [x] Die Wörtersuche verhält sich unverändert

## Fertig, wenn

- die Standardeinstellung bei allen drei Größen mit je 100 Startwerten ein Rätsel ergibt, jedes in höchstens einer Sekunde,
- ein Heft mit Wörter- und Zahlensuchen als PDF stimmt,
- Tests und Build fehlerfrei durchlaufen.
