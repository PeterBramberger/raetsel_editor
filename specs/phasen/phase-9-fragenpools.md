# Phase 9: Fragenpools

Stand: geplant. Baut auf Phase 3 auf und bereitet Phase 10 vor.

## Ziel

Für Kreuzworträtsel braucht es zu jeder Antwort eine Frage. Fragenpools sind dafür, was Wörterlisten für die Wörtersuche sind: zwei mitgelieferte Pools und beliebig viele eigene, die man in der App anlegt und bearbeitet.

## Entschieden

- **Zwei mitgelieferte Pools:** „Allgemeinwissen" und „Haus und Garten", jeweils mindestens 60 Einträge mit leichten bis mittelschweren Fragen.
- **Alle Fragen sind selbst geschrieben.** Nichts wird aus Rätselheften, Zeitschriften, Kreuzworträtsel-Hilfen oder Wiktionary übernommen. Solche Sammlungen sind als Datenbank geschützt oder stehen unter Lizenzen mit Pflichten.
- **Eigene Pools nur von Hand in der App.** Keine KI in der App, weil sie einen Zugangsschlüssel bräuchte, und der gehört nicht ins Frontend.
- **Ein eigener Reiter „Fragenpools"** neben „Wörterlisten". Die beiden Datenarten bleiben getrennt.
- **Gleiches Verhalten wie bei Wörterlisten,** soweit nicht unten anders beschrieben: Mitgelieferte Pools sind änderbar und lassen sich zurücksetzen, eigene lassen sich löschen. Gespeichert wird lokal, die JSON-Datei ist eine freiwillige Sicherung.
- **Mindestens 15 Einträge pro Pool.** Das reicht für das Standard-Kreuzworträtsel mit 12 Antworten und lässt Ersatz, falls einzelne Antworten nicht ins Gitter passen.

## Verhalten

### Mitgelieferte Pools

- Sie liegen in `public/data/cluepools.json` und werden relativ geladen, wie `wordlists.json`.
- Antworten haben 3 bis 10 Buchstaben, damit sie sich gut kreuzen lassen. Fragen sind kurz, eindeutig und ohne Fachwissen lösbar, zum Beispiel „Haustier, das miaut" für „Katze".
- Jede Antwort kommt pro Pool nur einmal vor.

### Pools bearbeiten

- Pro Eintrag gibt es eine Zeile mit zwei Feldern: „Antwort" und „Frage".
- **Neuer Pool:** ein Feld für den Namen und 15 leere Zeilen. Das Plus darunter fügt eine Zeile hinzu.
- **Vorhandener Pool:** Die Einträge stehen da und lassen sich entfernen. Darunter ist eine leere Zeile sichtbar.
- Enter im Fragefeld der letzten Zeile wirkt wie das Plus.
- Beim Speichern gilt:
  - Ganz leere Zeilen werden ignoriert. Ist nur eines der beiden Felder gefüllt, wird das am Feld gemeldet.
  - **Antwort:** Umlaute und ß werden umgewandelt („Brücke" wird „Bruecke"). Erlaubt sind nur Buchstaben, keine Leer- oder Bindestriche, weil jede Antwort eine durchgehende Reihe im Gitter ist. 3 bis 15 Buchstaben. Doppelte Antworten werden gemeldet.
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
      "id": "allgemeinwissen",
      "name": "Allgemeinwissen",
      "entries": [{ "answer": "Katze", "clue": "Haustier, das miaut" }]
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

- [ ] Pool „Allgemeinwissen" schreiben (mindestens 60 Einträge)
- [ ] Pool „Haus und Garten" schreiben (mindestens 60 Einträge)
- [ ] Laden, Speichern, Export und Import der Wörterlisten verallgemeinern
- [ ] Reiter „Fragenpools" mit Anlegen, Ändern, Löschen, Zurücksetzen
- [ ] Prüfregeln beim Speichern und Import

## Tests

- [ ] Beide mitgelieferten Pools erfüllen alle Prüfregeln
- [ ] Jede Prüfregel beim Speichern, auch halb gefüllte Zeilen und eine Frage, die die Antwort enthält
- [ ] Neuer Pool zeigt 15 Zeilen, das Plus ergänzt eine
- [ ] Zurücksetzen stellt den mitgelieferten Pool her
- [ ] Export und anschließender Import ergeben dieselben Pools
- [ ] Eine Datei mit Wörterlisten wird im Reiter „Fragenpools" abgelehnt und umgekehrt
- [ ] Wörterlisten verhalten sich nach dem Verallgemeinern unverändert

## Fertig, wenn

- man einen eigenen Pool anlegen, nach dem Neuladen wiederfinden und exportieren kann,
- alles auch ohne Maus bedienbar ist,
- Tests und Build fehlerfrei durchlaufen.
