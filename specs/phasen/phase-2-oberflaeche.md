# Phase 2: Ein Rätsel in der Oberfläche

Stand: umgesetzt und geprüft. Baut auf Phase 1 auf.

## Ziel

Man wählt eine mitgelieferte Wörterliste, stellt das Rätsel ein und sieht es sofort als Vorschau, auf Wunsch mit Lösung.

## Entschieden

- **Zwei Spalten:** links die Einstellungen, rechts die Vorschau. Auf schmalen Bildschirmen stehen sie untereinander.
- **Drei feste Größen** mit voreingestellter Wortanzahl:

  | Größe | Gitter | Wörter |
  |---|---|---|
  | Klein | 15×15 | 10 |
  | Mittel | 20×20 | 15 |
  | Groß (Standard) | 25×25 | 20 |

- **Wörter werden zufällig gewählt.** Einzelne Wörter der Liste lassen sich abwählen und kommen dann nicht vor.
- **Die Vorschau erneuert sich sofort** bei jeder Änderung. „Neu würfeln" erzeugt mit denselben Einstellungen ein anderes Rätsel.
- **Die Lösung wird hinterlegt:** Lösungsbuchstaben sind fett und grau hinterlegt, damit sie auch schwarz-weiß erkennbar sind.

## Verhalten

### Einstellungen

- Beim Start ist die erste Liste mit Größe „Groß" gewählt, die Vorschau ist also nie leer.
- Alle Wörter der Liste stehen mit Häkchen da, anfangs sind alle angehakt.
- Ein Wechsel der Größe setzt die Wortanzahl auf den voreingestellten Wert. Ein Wechsel der Liste hakt wieder alle Wörter an.
- Die Wortanzahl geht von 1 bis zur Zahl der angehakten Wörter. Hakt man so viele ab, dass die Anzahl zu hoch ist, sinkt sie mit.
- Reicht die Auswahl wegen der Teilwort-Regel nicht, steht ein Hinweis neben der Wortanzahl, zum Beispiel: „Nur 23 Wörter möglich, weil sich einige überschneiden."
- Ist kein Wort angehakt, zeigt die Vorschau einen Hinweis statt eines Gitters.

### Vorschau

- Aufbau wie in `specs/tech-stack.md`, Abschnitt „Seitenlayout": Titel, Gitter nur mit äußerem Rahmen, darunter „Lösungswörter".
- „Lösung anzeigen" ist anfangs aus und ändert das Rätsel nicht.
- Ein neues Rätsel entsteht erst, wenn eine Eingabe abgeschlossen ist, nicht bei jedem Tastendruck im Zahlenfeld.

### Popup, wenn Wörter nicht passen

Es erscheint, wenn der Generator Wörter in `unplaced` meldet, und nennt diese Wörter.

- **Gitter vergrößern:** Die App probiert die größeren der drei Größen der Reihe nach und bietet die erste an, in die alle Wörter passen, zum Beispiel „Auf 20×20 vergrößern". Wörter und Anzahl bleiben dabei gleich.
- **Ohne diese Wörter erstellen:** Das Rätsel wird mit den platzierten Wörtern übernommen. Esc wirkt genauso.
- Passt es in keiner größeren Größe, fehlt der Knopf zum Vergrößern und das Popup sagt warum.

### Laden der Wörterlisten

- Geladen wird relativ aus `data/wordlists.json`.
- Schlägt das fehl, erscheint eine Fehlermeldung mit „Erneut versuchen".

## Aufgaben

- [x] Wörterlisten laden, mit Fehlermeldung
- [x] Einstellungen: Liste, Größe, Wortanzahl, Wörter abwählen
- [x] Vorschau mit ein- und ausblendbarer Lösung
- [x] „Neu würfeln"
- [x] Popup für nicht passende Wörter

## Tests

- [x] Größenwechsel setzt die Wortanzahl, Listenwechsel hakt alle Wörter an
- [x] Abgewählte Wörter kommen nie im Rätsel vor
- [x] Lösung ein- und ausblenden ändert das Gitter nicht
- [x] Popup: beide Wege, dazu der Fall ohne passende größere Größe
- [x] Fehler beim Laden zeigt die Meldung

## Fertig, wenn

- man aus jeder Liste ein Rätsel erzeugen und die Lösung ansehen kann,
- alle Bedienelemente mit der Tastatur erreichbar und beschriftet sind,
- Tests und Build fehlerfrei durchlaufen.
