# Phase 4: PDF

Stand: umgesetzt, der Probedruck auf Papier steht noch aus. Baut auf Phase 3 auf.

## Ziel

Das Heft lässt sich als druckfertige A4-PDF herunterladen, auf Wunsch mit Lösungen am Ende.

Ränder und Aufbau der Rätselseite stehen in `specs/tech-stack.md`, Abschnitt „Seitenlayout".

## Entschieden

- **Optionales Deckblatt:** Im Reiter „Heft" gibt es ein Feld für den Titel, zum Beispiel „Rätselheft für Oma". Bleibt es leer, entfällt das Deckblatt.
- **Gitterbuchstaben der Wörtersuche immer 14 pt,** egal welche Gittergröße. Kleinere Gitter nehmen weniger Platz ein. Die Zahlensuche wird größer gedruckt, siehe Phase 6.
- **Vier Lösungen pro Seite,** verkleinert und mit hinterlegten Lösungsbuchstaben wie in der Vorschau.
- **Nur Seitenzahlen, keine Rätselnummern.** Jede Lösung verweist deshalb auf ihre Seite, zum Beispiel „Pilze, Seite 12".

## Verhalten

### Reihenfolge

1. Deckblatt, falls ein Titel eingegeben ist
2. Rätsel in der Reihenfolge des Hefts, eines pro Seite
3. Lösungsseiten, falls eingeschaltet

Das Deckblatt zählt als Seite 1, trägt aber keine Seitenzahl. So stimmen die gedruckten Zahlen mit der Anzeige im PDF-Programm überein. Auf allen anderen Seiten steht die Zahl unten in der Mitte.

### Rätselseite

- Alle Zellen der Wörtersuche sind 6,4 mm groß. Ein 25×25-Gitter füllt damit genau die 16 cm zwischen den Rändern, 20×20 ist 12,8 cm breit, 15×15 ist 9,6 cm breit.
- Gitter und Text sind linksbündig. Das Gitter hat nur den äußeren Rahmen.
- Lösungswörter stehen bei 25×25 in drei Spalten, sonst in zwei. Reicht der Platz nicht, kommt eine Spalte dazu. Die Schrift wird nicht kleiner. Reicht auch das nicht, geht es auf einer Fortsetzungsseite weiter.

### Lösungsseite

- Zwei mal zwei Gitter, jedes höchstens 7,5 cm breit, darüber der Verweis „Titel, Seite N".
- Lösungsbuchstaben sind fett und grau hinterlegt.

### Herunterladen

- Knopf „PDF herunterladen" im Reiter „Heft", daneben das Häkchen „Mit Lösungen", anfangs an. Bei leerem Heft ist der Knopf gesperrt.
- Der Dateiname kommt aus dem Titel, sonst `raetselheft.pdf`.
- Während der Erzeugung ist sichtbar, dass die App arbeitet. Ein Fehler wird gemeldet.
- Die Standardschriften können Deutsch, aber zum Beispiel kein „ś“ in Titeln. Solche Buchstaben verlieren ihr Zeichen, alles andere Unbekannte wird zu „?“.
- Titel und Häkchen werden mit dem Heft gespeichert.
- `jspdf` wird erst beim Herunterladen nachgeladen, damit die App schnell startet.

## Aufgaben

- [x] `jspdf` installieren
- [x] Prüfen, ob die Standardschriften Ä, Ö, Ü und ß in Titeln richtig drucken, sonst eine Schrift einbetten
- [x] Rätselseite
- [x] Deckblatt und Seitenzahlen
- [x] Lösungsseiten
- [x] Herunterladen mit Einstellungen

## Tests

- [x] Seitenzahl der PDF stimmt, mit und ohne Deckblatt und Lösungen
- [x] Verweise auf den Lösungsseiten nennen die richtige Seite
- [x] Nichts ragt über die Ränder, geprüft mit allen Größen und der größtmöglichen Wortanzahl
- [x] Lange Titel werden umbrochen statt abgeschnitten

## Fertig, wenn

- ein Probedruck in Originalgröße gut lesbar ist, auch die Lösungsseiten,
- ein Heft mit 71 Rätseln 1 Deckblatt, 71 Rätselseiten und 18 Lösungsseiten ergibt und ohne Absturz entsteht,
- das Heft für Oma ohne Excel und Word entsteht,
- Tests und Build fehlerfrei durchlaufen.
