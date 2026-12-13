# Phase 3: Heft und eigene Listen

Stand: umgesetzt und geprüft. Baut auf Phase 2 auf.

## Ziel

Man sammelt Rätsel in einem Heft und pflegt eigene Wörterlisten. Beides ist nach dem Neuladen der Seite noch da.

## Entschieden

- **Drei Reiter:** „Rätsel" (Ansicht aus Phase 2), „Heft" mit der Anzahl der Rätsel und „Wörterlisten". Umgesetzt ohne Router.
- **Mehrere Rätsel auf einmal:** Neben „Ins Heft legen" steht eine Anzahl. Alle Rätsel kommen aus der gewählten Liste.
- **Wörter sind immer rein zufällig gewählt.** Rätsel aus derselben Liste dürfen sich also stark ähneln.
- **Mitgelieferte Listen sind änderbar.** „Zurücksetzen" stellt das Original wieder her.
- **Ein Eingabefeld pro Wort,** gespeichert wird alles zusammen mit „Speichern".
- **Mindestens 10 Wörter pro Liste.** Das reicht für die Größe „Klein".
- **Eigene Listen und Änderungen werden nur lokal gespeichert,** also in diesem Browser. `wordlists.json` selbst ändert sich nie.
- **Export als JSON-Datei ist eine freiwillige Sicherung** und enthält nur Listen, nicht das Heft.

## Verhalten

### Ins Heft legen

- Bei Anzahl 1 kommt genau das Rätsel aus der Vorschau ins Heft. Bei mehr kommen weitere mit denselben Einstellungen und anderem Startwert dazu.
- Passen bei mehreren Rätseln Wörter nicht, erscheint das Popup aus Phase 2 nur einmal. Die Antwort gilt für alle Rätsel dieses Vorgangs.
- Danach bestätigt eine kurze Meldung die Anzahl, und die Vorschau zeigt ein neues Rätsel.

### Heft

- Jede Zeile zeigt Nummer, Titel, Größe und Wortanzahl.
- Umsortieren mit der Maus per Ziehen (`@angular/cdk`) und mit der Tastatur über die Knöpfe „Nach oben" und „Nach unten".
- „Neu würfeln" ersetzt ein Rätsel an derselben Stelle durch eines mit denselben Einstellungen.
- „Entfernen" wirkt sofort und lässt sich über „Rückgängig" in der Meldung zurücknehmen. „Heft leeren" fragt vorher nach.
- Rätsel im Heft sind eigenständig. Wird ihre Liste geändert oder gelöscht, bleiben sie gleich. Auch „Neu würfeln" nutzt die Wörter, die beim Hineinlegen angehakt waren.

### Wörterlisten bearbeiten

- **Neue Liste:** ein Feld für den Namen und 10 leere Wortfelder. Das Plus darunter fügt ein weiteres Feld hinzu.
- **Vorhandene Liste:** Die Wörter stehen da und lassen sich entfernen. Darunter ist ein leeres Feld sichtbar, das Plus fügt weitere hinzu.
- Enter im letzten Feld wirkt wie das Plus, damit man zügig tippen kann.
- Beim Speichern gilt:
  - Leere Felder werden ignoriert.
  - Umlaute und ß werden umgewandelt („Küche" wird „Kueche").
  - Erlaubt sind Buchstaben, Leer- und Bindestriche. Andere Zeichen, doppelte Wörter und Wörter mit weniger als 2 oder mehr als 25 Buchstaben werden direkt am Feld gemeldet.
  - Fehlen Wörter bis zur Mindestanzahl, steht dort, wie viele: „Noch 3 Wörter bis zum Speichern."
  - Der Name darf nicht leer und nicht schon vergeben sein. Umlaute im Namen bleiben.
- Verlässt man die Bearbeitung mit ungespeicherten Änderungen, fragt die App nach.
- Eigene Listen lassen sich nach Rückfrage löschen, mitgelieferte nur zurücksetzen.

### Speichern im Browser

- Heft, eigene Listen und geänderte mitgelieferte Listen liegen getrennt in `localStorage`, jeweils mit Versionsnummer.
- Unveränderte mitgelieferte Listen werden nicht gespeichert. So kommen spätere Korrekturen an `wordlists.json` an.
- Ist der Speicher voll oder gesperrt, erscheint eine Meldung. Die App läuft weiter.
- Sind gespeicherte Daten unlesbar, meldet die App das und überschreibt sie nicht ungefragt.

### Export und Import

- Der Export enthält eigene und geänderte Listen im Format aus `specs/tech-stack.md`.
- Beim Import gelten dieselben Prüfungen wie beim Speichern. Ist die Datei ungültig, wird nichts übernommen und die App nennt den Grund.
- Gibt es eine Liste schon, fragt die App, ob sie ersetzt oder übersprungen werden soll.

## Datenmodell

```ts
interface BookletEntry {
  puzzle: Puzzle;
  settings: SearchSettings; // zum Neuwürfeln
}

interface SearchSettings {
  words: string[]; // beim Hineinlegen angehakte Wörter
  wordCount: number;
  size: number;
}
```

Der PDF-Export nutzt nur `puzzle`. Für Zahlensuche und Punkteraster kommen in Phase 6 und 7 eigene Einstellungstypen dazu, `settings` wird dann eine Union wie `Puzzle`.

## Aufgaben

- [x] `@angular/cdk` installieren
- [x] Reiter
- [x] Ein oder mehrere Rätsel ins Heft legen
- [x] Heft: umsortieren, entfernen, neu würfeln, leeren
- [x] Wörterlisten anlegen, ändern, löschen, zurücksetzen
- [x] In `localStorage` speichern und laden
- [x] Listen als JSON exportieren und importieren

## Tests

- [x] Umsortieren per Knopf, Entfernen mit Rückgängig, Neu würfeln behält Platz und Einstellungen
- [x] Änderung an einer Liste lässt Rätsel im Heft unverändert
- [x] Neue Liste zeigt 10 Felder, das Plus ergänzt eines
- [x] Jede Prüfregel beim Speichern
- [x] Zurücksetzen stellt die mitgelieferte Liste her
- [x] Speichern und Laden ergibt denselben Stand, auch bei vollem Speicher oder defekten Daten kein Absturz
- [x] Export und anschließender Import ergeben dieselben Listen

## Fertig, wenn

- Heft und Listen ein Neuladen der Seite überstehen,
- ein Heft mit 71 Rätseln in `localStorage` passt und flüssig bedienbar bleibt,
- alles auch ohne Maus bedienbar ist,
- Tests und Build fehlerfrei durchlaufen.
