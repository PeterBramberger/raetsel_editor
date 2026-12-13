# Tech-Stack

## Überblick

| Bereich | Wahl | Stand |
|---|---|---|
| Framework | Angular 22, Standalone Components, Signals | eingerichtet |
| Sprache | TypeScript 6, strict | eingerichtet |
| Styling | Einfaches CSS | eingerichtet |
| Tests | Vitest über `ng test` | eingerichtet |
| Sortieren per Drag-and-drop | `@angular/cdk` | eingerichtet |
| PDF | `jspdf` | eingerichtet |
| Speicher | `localStorage` | eingerichtet |
| Hosting | GitHub Pages über GitHub Actions | eingerichtet |

Pakete werden erst installiert, wenn ihre Phase beginnt.

## Entscheidungen

**Kein Backend.** Mitgelieferte Wörterlisten sind eine statische JSON-Datei. Eigene Listen und das aktuelle Heft liegen in `localStorage`. Sie bleiben dort, bis jemand die Browserdaten löscht, und gelten nur für diesen Browser. JSON-Export und -Import dienen als Sicherung für Wörterlisten, nicht für das Heft.

**PDF direkt zeichnen.** jsPDF zeichnet Text und Linien als Vektoren. Das bleibt im Druck scharf, anders als ein Screenshot der Seite. Das Punkteraster braucht ohnehin Linien und Kreise. Die jsPDF-Standardschriften decken Ä, Ö, Ü und ß ab.

**Keine Umlaute in Wörtern und Gittern.** „Kueche" steht so in der Wörterliste und als KUECHE im Gitter. Nicht automatisch in Umlaute umwandeln. Nur die Listennamen haben echte Umlaute. In selbst eingegebenen Wörtern wird ä zu ae, ö zu oe, ü zu ue und ß zu ss.

**Kein Router.** Die App ist eine einzelne Arbeitsfläche. Damit entfällt auch das 404-Problem von GitHub Pages bei Unterseiten.

**Generatoren ohne Angular.** Sie sind reine TypeScript-Funktionen und dadurch leicht testbar.

## Struktur

```
public/data/wordlists.json   mitgelieferte Wörterlisten
tools/                       einmalige Hilfsskripte, nicht Teil der App
src/app/puzzles/             Modelle und Generatoren, kein Angular-Import
src/app/wordlists/           Laden, Bearbeiten, Speichern von Listen
src/app/puzzle-editor/       Einstellungen, Vorschau und Popup
src/app/booklet/             Warenkorb
src/app/pdf/                 PDF-Export
src/app/shared/              Speicher, Rückfragen, Meldungen
```

## Datenmodell (Entwurf)

Wörterlisten-Datei:

```json
{ "version": 1, "lists": [{ "id": "pilze", "name": "Pilze", "words": ["Steinpilz"] }] }
```

Rätsel sind eine Union mit dem Unterscheidungsfeld `type`. Warenkorb und PDF-Export kennen nur diese Union:

```ts
interface Cell { x: number; y: number }
interface Placement { text: string; cells: Cell[] }

interface SearchPuzzle {
  type: 'word-search' | 'number-search';
  id: string;
  title: string;
  seed: number;
  grid: string[][];
  placements: Placement[]; // die Lösung
}

interface DotGridPuzzle {
  type: 'dot-grid';
  id: string;
  title: string;
  seed: number;
  columns: number;
  rows: number;
  edges: [Cell, Cell][]; // die Figur, zugleich die Lösung
}

type Puzzle = SearchPuzzle | DotGridPuzzle;
```

## Seitenlayout

Vorbild für die Wörtersuche ist `../woertersuche/woertersuche_fuer_oma_sobota.pdf`.

**Wörtersuche und Zahlensuche**, ein Rätsel pro A4-Seite (Hochformat), alles linksbündig:

1. Titel: groß und fett, Name der Wörterliste
2. Gitter: serifenlose Großbuchstaben, 14 pt wie im Vorbild, zentriert in gleich großen Zellen. Zahlensuche: etwa 26 pt in 1,2 cm großen Zellen
3. Überschrift „Lösungswörter", bei der Zahlensuche „Lösungszahlen"
4. Wörter in normaler Schreibweise, ohne Linien: drei Spalten im 25×25-Rätsel, sonst zwei

Ränder im Vorbild: 2,5 cm links, rechts und oben, 2 cm unten.

**Abweichung vom Vorbild:** Das Gitter hat **keine inneren Linien**, nur den äußeren Rahmen. Das gilt auch für die Vorschau.

**Punkteraster**, ein Rätsel pro A4-Seite: oben das leere Raster zum Bearbeiten, unten die vorgezeichnete Figur. Beide Raster sind gleich groß und haben gleich viele Punkte.

## Regeln für den Such-Generator

- Wörter- und Zahlensuche nutzen denselben Generator, nur Alphabet und Einträge unterscheiden sich.
- Acht Richtungen als `dx`/`dy`-Paare in einer Schleife, nicht als acht Codeblöcke.
- Zufall kommt aus einem Generator mit Startwert (`seed`), damit Tests reproduzierbar sind.
- Wörter dürfen sich nur auf gleichen Buchstaben kreuzen.
- Die Zahl der Versuche ist begrenzt. Danach meldet der Generator, welche Wörter nicht passen. Das C++-Programm läuft hier endlos.
- Im Gitter stehen Großbuchstaben. Erlaubt sind nur A bis Z: Ä, Ö, Ü und ß werden zu AE, OE, UE und SS. Leer- und Bindestriche fallen im Gitter weg, in der Wörterliste bleibt die normale Schreibweise.
- Die Lösung steht in `placements`. Der Kleinbuchstaben-Trick des C++-Programms entfällt.
