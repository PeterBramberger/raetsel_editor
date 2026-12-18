# Mission

Der Rätsel-Editor ist eine Web-App, mit der man ohne Vorkenntnisse ein eigenes Rätselheft zusammenstellt und als druckfertige PDF herunterlädt.

## Woher das Projekt kommt

Vorgänger ist ein C++-Konsolenprogramm (`../woertersuche`), das Wörter aus Postgres liest und ein Suchgitter ausgibt. Die Gitter wurden von Hand über Excel geprüft und nach Word kopiert. So entstand ein Heft mit 71 Rätseln für Oma, fast alle 25×25 mit 20 Wörtern. Die App ersetzt diesen ganzen Ablauf.

## Für wen

- **Ersteller:** stellen ein Heft zusammen, zum Beispiel für Angehörige.
- **Rätselnde:** lösen das gedruckte Heft, oft ältere Menschen. Gut lesbarer Druck hat deshalb Vorrang vor möglichst vielen Rätseln pro Seite.

## Was die App kann

1. **Rätsel konfigurieren:** Art, Wörterliste, Anzahl der Wörter, Gittergröße und Anzahl der Rätsel wählen.
2. **Heft zusammenstellen:** Rätsel wie in einen Warenkorb legen, umsortieren, entfernen und neu würfeln.
3. **Wörterlisten verwalten:** Wörter einer Liste ansehen und ergänzen oder eine eigene Liste anlegen.
4. **Fragenpools verwalten:** Fragen und Antworten für Kreuzworträtsel ansehen, ergänzen oder einen eigenen Pool anlegen.
5. **PDF herunterladen:** auf Wunsch mit Lösungsseiten am Ende.

## Rätselarten

| Art | Aufgabe |
|---|---|
| Wörtersuche | Wörter in einem Buchstabengitter finden |
| Zahlensuche | Zahlenfolgen in einem Zifferngitter finden, gleiches Prinzip |
| Punkteraster | Unten steht eine Figur aus Punkten und Linien (Graph), oben ein leeres Punkteraster, in das man sie überträgt |
| Sudoku | Klassisches 9×9-Sudoku mit eindeutiger Lösung, fünf Stufen nach Zahl der freien Felder |
| Kreuzworträtsel | Freies Kreuzworträtsel aus einem Fragenpool, Fragen unter dem Gitter, auf Wunsch mit Lösungswort |

Weitere Arten sollen dazukommen können, ohne Warenkorb oder PDF-Export umzubauen.

## Grundsätze

- **Nur Frontend:** kein Server, kein Konto. Eigene Daten bleiben im Browser.
- **Nichts geht still verloren:** Passt ein Wort nicht ins Gitter, sagt die App das.
- **Jedes Rätsel ist lösbar** und hat eine gespeicherte Lösung.
- **Nur eigene Inhalte:** Rätsel erzeugt die App selbst. Wörter und Fragen sind selbst geschrieben, nichts wird aus Rätselheften, Zeitschriften oder Fragensammlungen übernommen.

## Nicht geplant

- Rätsel online lösen
- Figuren für das Punkteraster selbst zeichnen
- Sudoku in anderen Größen oder Varianten (Killer, X-Sudoku)
- Schwedenrätsel und dicht gefüllte Kreuzworträtsel
- Fragenpools per KI in der App erzeugen, weil das einen Zugangsschlüssel im Frontend bräuchte
- Benutzerkonten und Synchronisierung zwischen Geräten (Weitergabe geht per JSON-Datei)
