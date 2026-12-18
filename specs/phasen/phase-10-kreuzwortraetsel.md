# Phase 10: Kreuzworträtsel

Stand: umgesetzt, der Probedruck auf Papier steht noch aus. Baut auf den Phasen 2 bis 4 und 9 auf.

## Ziel

Eine fünfte Rätselart: ein freies Kreuzworträtsel aus den Einträgen eines Fragenpools, mit nummerierten Fragen und auf Wunsch einem Lösungswort.

## Entschieden

- **Freies Kreuzworträtsel statt Schwedenrätsel.**
  - Die Antworten kreuzen sich locker, alle übrigen Felder bleiben frei.
  - Ein dichtes Gitter bräuchte ein Wörterbuch mit Zehntausenden Einträgen.
  - Fragen in Kästchen wären für die Zielgruppe zu klein gedruckt.
- **Fragen stehen unter dem Gitter,** getrennt nach „Waagerecht" und „Senkrecht", in normaler Schriftgröße.
- **Lösungswort wählbar, anfangs an:** Markierte Felder ergeben in einer Reihe unter dem Gitter ein Wort.
- **Anzahl der Antworten einstellbar:** 8 bis 18, Standard 12, höchstens so viele, wie der Pool hat.
- **Die Gittergröße ergibt sich aus dem Generator,** höchstens 15×15. Einstellen lässt sie sich nicht.
- **Ein Kreuzworträtsel pro Seite,** reicht der Platz für die Fragen nicht, geht es auf einer Fortsetzungsseite weiter wie in Phase 4.

## Verhalten

### Generator

Eine reine Funktion in `src/app/puzzles/`. Eingabe: Einträge des Pools, Anzahl, Lösungswort an oder aus, Startwert. Ergebnis: ein `CrosswordPuzzle` oder `null` mit Grund.

**Antworten wählen und platzieren:**

1. Die gewünschte Anzahl Einträge zufällig aus dem Pool ziehen.
2. Nach Länge absteigend sortieren. Die längste Antwort liegt waagerecht in der Mitte.
3. Für jede weitere Antwort alle Lagen sammeln, in denen sie mindestens eine liegende Antwort auf einem gleichen Buchstaben kreuzt. Eine Lage ist nur gültig, wenn
   - kein Feld einen anderen Buchstaben trägt,
   - die Felder direkt vor dem ersten und hinter dem letzten Buchstaben frei sind,
   - neben der Antwort nur dort Buchstaben stehen, wo sie eine andere kreuzt (sonst entstünden ungewollte Wörter),
   - das Gitter nicht größer als 15×15 wird.
4. Gewählt wird die Lage mit den meisten Kreuzungen, dann die mit dem kleinsten Gitter. Bei Gleichstand entscheidet der Zufallsgenerator.
5. Findet eine Antwort keine Lage, kommt sie ans Ende der Reihe und wird noch einmal versucht. Passt sie dann immer noch nicht, wird sie durch einen noch ungenutzten Eintrag des Pools ersetzt.
6. Gelingt das nicht, beginnt ein neuer Versuch mit anderer Reihenfolge. Die Zahl der Versuche ist begrenzt. Von allen gelungenen Versuchen gewinnt der mit dem kleinsten Gitter.

Durch die Kreuzungsregel hängt das Rätsel immer zusammen.

Eine Simulation mit je 100 Startwerten und beiden mitgelieferten Pools zeigt, wo die Grenze liegt:

| Antworten | gelungen | Zeit höchstens |
|---|---|---|
| 8 bis 15 | 100 % | 0,1 s |
| 18 | 100 % | 0,3 s |
| 20 | 30 bis 43 % | 0,3 s |

Mehr als 18 Antworten passen nicht zuverlässig in 15×15, deshalb hört die Einstellung bei 18 auf. Jedes gelungene Rätsel hatte ein Lösungswort.

**Nummerieren:** Die Felder werden zeilenweise von links oben durchgegangen. Jedes Feld, an dem eine waagerechte oder senkrechte Antwort beginnt, bekommt die nächste Nummer. Beginnen dort beide, teilen sie sich die Nummer.

**Lösungswort:**

- Kandidaten sind Antworten desselben Pools, die nicht im Rätsel vorkommen, mit 5 bis 8 Buchstaben.
- Ein Kandidat passt, wenn sich jedem seiner Buchstaben ein eigenes Feld mit diesem Buchstaben zuordnen lässt.
- Die Felder sollen auf möglichst viele verschiedene Antworten verteilt sein, damit man das Wort nicht aus einer einzigen Antwort abliest.
- Passt kein Kandidat, entsteht das Rätsel ohne Lösungswort. Die Oberfläche meldet: „Für dieses Rätsel hat sich kein Lösungswort gefunden."

**Fehlschläge:** Hat der Pool zu wenige Einträge oder passen die Antworten nicht zusammen, kommt ein Hinweis statt eines Rätsels: „Aus diesem Pool lassen sich nicht genug Antworten kreuzen. Wähle weniger Antworten oder ergänze den Pool."

### Oberfläche

- „Kreuzworträtsel" kommt als fünfte Art zur Auswahl dazu.
- Einstellbar sind Fragenpool, Anzahl der Antworten und das Häkchen „Mit Lösungswort".
- Der Titel ist der Name des Pools, wie bei der Wörtersuche.
- Die Vorschau zeigt das leere Gitter mit Nummern, die Markierungen für das Lösungswort und die Fragen. „Lösung anzeigen" füllt die Buchstaben ein und zeigt das Lösungswort.
- Die Zeile im Heft zeigt „11×13, 12 Fragen, mit Lösungswort".
- Wie bei den Wörterlisten hält das Rätsel im Heft die Einträge fest, die beim Hineinlegen im Pool standen. Neu würfeln nutzt diese, auch wenn der Pool sich inzwischen geändert hat.

### PDF

- Reihenfolge auf der Seite: Titel, Gitter, Lösungswort, Fragen.
- **Gitter:**
  - Felder sind 1 cm groß, 15×15 ist damit 15 cm breit.
  - Nur Felder mit Buchstaben bekommen einen Rahmen (0,3 mm). Freie Felder bleiben weiß, das spart Tinte und ist ruhiger als Schwarz.
  - Nummern stehen in 7 pt oben links im Feld.
  - Felder für das Lösungswort tragen einen Kreis mit kleiner Ziffer unten rechts, die ihre Stelle im Lösungswort angibt.
- **Lösungswort:** eine Reihe leerer Kästchen in Feldgröße mit denselben kleinen Ziffern, darüber „Lösungswort".
- **Fragen:**
  - Zwei Spalten: links „Waagerecht", rechts „Senkrecht".
  - Jede Zeile beginnt mit der Nummer, dahinter steht die Frage und in Klammern die Zahl der Buchstaben, zum Beispiel „7 Bayerisch für Brötchen (6)".
  - Schrift 12 pt, lange Fragen werden umbrochen.
- **Lösungsseiten:** dasselbe Raster mit vier Gittern wie in Phase 4. Die Felder werden so verkleinert, dass das Gitter höchstens 7,5 cm breit ist. Die Buchstaben sind eingetragen, darunter steht das Lösungswort.

### Umlaute

Wie in der Wörtersuche stehen im Gitter nur A bis Z: „Bruecke" wird BRUECKE. In Kreuzworträtseln ist diese Schreibweise üblich. Die Zahl in Klammern zählt die Felder, bei „Bruecke" also 7.

## Datenmodell

```ts
interface CrosswordEntry {
  number: number;
  direction: 'across' | 'down';
  /** Normale Schreibweise aus dem Pool. */
  answer: string;
  clue: string;
  cells: Cell[];
}

interface CrosswordPuzzle {
  type: 'crossword';
  id: string;
  title: string;
  seed: number;
  /** Zeilenweise: `grid[y][x]`, Großbuchstabe der Lösung oder `null` für ein freies Feld. */
  grid: (string | null)[][];
  entries: CrosswordEntry[];
  /** `null`, wenn ausgeschaltet oder kein Wort gepasst hat. */
  solutionWord: { word: string; cells: Cell[] } | null;
}

interface CrosswordSettings {
  type: 'crossword';
  entries: ClueEntry[]; // beim Hineinlegen im Pool
  count: number;
  withSolutionWord: boolean;
}
```

## Aufgaben

- [x] Platzieren mit Kreuzungs- und Nachbarregeln
- [x] Ersatz nicht passender Antworten und begrenzte Versuche
- [x] Nummerieren
- [x] Lösungswort wählen und Felder zuordnen
- [x] Auswahl der Art, des Pools, der Anzahl und des Lösungsworts
- [x] Vorschau mit Nummern, Fragen und ein- und ausblendbarer Lösung
- [x] Heft, PDF-Seite mit Fortsetzung und Lösungsseiten

## Tests

- [x] Jede Antwort steht genau an ihren Feldern, und alle Kreuzungen tragen denselben Buchstaben, über viele Startwerte
- [x] Im Gitter steht keine waagerechte oder senkrechte Buchstabenreihe aus zwei oder mehr Feldern, die keine Antwort ist
- [x] Alle Antworten hängen zusammen, das Gitter ist höchstens 15×15
- [x] Nummern steigen zeilenweise und gehören zu den richtigen Anfangsfeldern
- [x] Die Felder des Lösungsworts sind verschieden und ergeben das Wort, das Wort kommt nicht als Antwort im Rätsel vor
- [x] Zu kleiner Pool endet mit dem Hinweis statt in einer Endlosschleife
- [x] Gleicher Startwert ergibt dasselbe Rätsel
- [x] Nichts ragt über die Ränder, mit 18 Antworten und langen Fragen

## Fertig, wenn

- beide mitgelieferten Pools mit der Standardeinstellung bei je 100 Startwerten ein Rätsel mit Lösungswort ergeben, jedes in höchstens einer Sekunde,
- ein Heft mit allen fünf Rätselarten als PDF stimmt,
- ein Probedruck zeigt, dass Nummern, Fragen und Felder gut lesbar sind und man bequem hineinschreiben kann,
- Tests und Build fehlerfrei durchlaufen.
