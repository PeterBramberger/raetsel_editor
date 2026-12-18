# Phase 9: Fragenpools

Stand: umgesetzt und geprüft. Baut auf Phase 3 auf und bereitet Phase 10 vor.

## Ziel

Für Kreuzworträtsel braucht es zu jeder Antwort eine Frage. Fragenpools sind dafür, was Wörterlisten für die Wörtersuche sind: zwei mitgelieferte Pools und beliebig viele eigene, die man in der App anlegt und bearbeitet.

## Entschieden

- **Drei mitgelieferte Pools:** „Bayern" (Schafkopf, Politik, Orte, Brauchtum, Vereinsleben, Feier- und Namenstage, Brauereien), „Küche, Natur und Alltag (polnisch)" (polnisches Essen und Süßes, Weihnachten, Tiere, Haushaltsgeräte, Pilze, Alltag) und „Küche, Natur und Alltag" (derselbe Pool ohne polnische Inhalte), jeweils mindestens 40, besser 60 Einträge mit leichten bis mittelschweren Fragen.
- **Fragen dürfen mehrdeutig sein,** das macht die Rätsel kniffliger. Erst die Kreuzungen verraten dann die richtige Antwort.
- **Alle Fragen sind selbst geschrieben.** Nichts wird aus Rätselheften, Zeitschriften, Kreuzworträtsel-Hilfen oder Wiktionary übernommen. Solche Sammlungen sind als Datenbank geschützt oder stehen unter Lizenzen mit Pflichten.
- **Eigene Pools nur von Hand in der App.** Keine KI in der App, weil sie einen Zugangsschlüssel bräuchte, und der gehört nicht ins Frontend.
- **Ein eigener Reiter „Fragenpools"** neben „Wörterlisten". Die beiden Datenarten bleiben getrennt.
- **Gleiches Verhalten wie bei Wörterlisten,** soweit nicht unten anders beschrieben: Mitgelieferte Pools sind änderbar und lassen sich zurücksetzen, eigene lassen sich löschen. Gespeichert wird lokal, die JSON-Datei ist eine freiwillige Sicherung.
- **Mindestens 15 Einträge pro Pool.** Das reicht für das Standard-Kreuzworträtsel mit 12 Antworten und lässt Ersatz, falls einzelne Antworten nicht ins Gitter passen.

## Verhalten

### Mitgelieferte Pools

- Sie liegen in `public/data/cluepools.json` und werden relativ geladen, wie `wordlists.json`.
- Antworten haben 3 bis 13 Buchstaben, damit sie sich gut kreuzen lassen. Fragen sind kurz und ohne Fachwissen lösbar, zum Beispiel „Bayerisch für Brötchen" für „Semmel".
- Die Inhalte sind gemeinsam mit dem Ersteller geprüft.
- Ein Pool mit Orts-, Kirch- und Waldnamen aus der Gemeinde Erdweg ist vorerst zurückgestellt.
- Jede Antwort kommt pro Pool nur einmal vor.

### Pools bearbeiten

- Pro Eintrag gibt es eine Zeile mit zwei Feldern: „Antwort" und „Frage".
- **Neuer Pool:** ein Feld für den Namen und 15 leere Zeilen. Das Plus darunter fügt eine Zeile hinzu.
- **Vorhandener Pool:** Die Einträge stehen da und lassen sich entfernen. Darunter ist eine leere Zeile sichtbar.
- Enter im Fragefeld der letzten Zeile wirkt wie das Plus.
- Beim Speichern gilt:
  - Ganz leere Zeilen werden ignoriert. Ist nur eines der beiden Felder gefüllt, wird das am Feld gemeldet.
  - **Antwort:** Umlaute und ß werden umgewandelt („Brücke" wird „Bruecke"). Erlaubt sind nur Buchstaben, keine Leer- oder Bindestriche, weil jede Antwort eine durchgehende Reihe im Gitter ist. 3 bis 15 Buchstaben. Doppelte Antworten werden gemeldet, doppelte Fragen sind erlaubt.
  - **Frage:** 3 bis 80 Zeichen. Umlaute bleiben. Die Frage darf die Antwort nicht enthalten, Groß- und Kleinschreibung zählt nicht.
  - Fehlen Einträge bis zur Mindestanzahl, steht dort, wie viele: „Noch 4 Einträge bis zum Speichern."
  - Der Name darf nicht leer und nicht schon vergeben sein.
- Ungespeicherte Änderungen, Löschen und Zurücksetzen verhalten sich wie bei Wörterlisten.

### Speichern, Export und Import

- Eigene und geänderte mitgelieferte Pools liegen unter einem eigenen Schlüssel in `localStorage`, mit Versionsnummer. Unveränderte mitgelieferte Pools werden nicht gespeichert.
- Export und Import sitzen im Reiter „Fragenpools" und nutzen das Format unten. Die Prüfungen und Rückfragen beim Import sind dieselben wie bei Wörterlisten.
- Eine Datei mit Wörterlisten wird hier abgelehnt, mit dem Hinweis, sie im Reiter „Wörterlisten" zu importieren. Umgekehrt genauso.

### Wiederverwendung

Laden, Speichern, Zurücksetzen, Export und Import der Wörterlisten werden so verallgemeinert, dass beide Datenarten sie nutzen. Den Code nicht kopieren.

## Datenmodell

Pool-Datei:

```json
{
  "version": 1,
  "pools": [
    {
      "id": "bayern",
      "name": "Bayern",
      "entries": [{ "answer": "Semmel", "clue": "Bayerisch für Brötchen" }]
    }
  ]
}
```

```ts
interface ClueEntry {
  /** Normale Schreibweise ohne Umlaute, zum Beispiel „Bruecke". */
  answer: string;
  clue: string;
}

interface CluePool {
  id: string;
  name: string;
  entries: ClueEntry[];
}
```

## Aufgaben

- [x] Pool „Bayern" schreiben (66 Einträge)
- [x] Pool „Küche, Natur und Alltag (polnisch)" schreiben (88 Einträge)
- [x] Pool „Küche, Natur und Alltag" ohne polnische Inhalte (59 Einträge)
- [x] Laden, Speichern, Export und Import der Wörterlisten verallgemeinern
- [x] Reiter „Fragenpools" mit Anlegen, Ändern, Löschen, Zurücksetzen
- [x] Prüfregeln beim Speichern und Import

## Tests

- [x] Alle mitgelieferten Pools erfüllen alle Prüfregeln
- [x] Jede Prüfregel beim Speichern, auch halb gefüllte Zeilen und eine Frage, die die Antwort enthält
- [x] Neuer Pool zeigt 15 Zeilen, das Plus ergänzt eine
- [x] Zurücksetzen stellt den mitgelieferten Pool her
- [x] Export und anschließender Import ergeben dieselben Pools
- [x] Eine Datei mit Wörterlisten wird im Reiter „Fragenpools" abgelehnt und umgekehrt
- [x] Wörterlisten verhalten sich nach dem Verallgemeinern unverändert

## Fertig, wenn

- man einen eigenen Pool anlegen, nach dem Neuladen wiederfinden und exportieren kann,
- alles auch ohne Maus bedienbar ist,
- Tests und Build fehlerfrei durchlaufen.
