# Rätsel-Editor

Angular-App ohne Backend, mit der man Rätselhefte zusammenstellt und als PDF exportiert.

Vor größeren Änderungen lesen:
- `specs/mission.md`: Ziel, Zielgruppe, was nicht geplant ist
- `specs/tech-stack.md`: Entscheidungen, Datenmodell, Generator-Regeln
- `specs/roadmap.md`: Phasen und aktueller Stand
- `specs/phasen/`: Details, Tests und Abschlusskriterien je Phase

## Befehle

```
npm start                    Entwicklungsserver auf http://localhost:4200
npm test -- --watch=false    Tests einmal ausführen
npm run build                Produktions-Build nach dist/
```

## Regeln

- Nur Frontend: kein Server, keine Datenbank zur Laufzeit.
- Nie Zugangsdaten ins Repository schreiben. Das alte Programm in `../woertersuche` enthält ein Passwort im Quelltext; diesen Teil nicht übernehmen.
- Generatoren in `src/app/puzzles/` sind reine TypeScript-Funktionen ohne Angular-Import und haben Tests.
- Zufall in Generatoren nur über den übergebenen Startwert, nie direkt `Math.random()`.
- Neue Rätselarten erweitern die Union `Puzzle`.
- Standalone Components, Signals und die Template-Syntax `@if`/`@for`.
- Code und Bezeichner auf Englisch, Texte der Oberfläche und Specs auf Deutsch mit echten Umlauten.
- Daten unter `public/` relativ laden (`data/wordlists.json`), weil GitHub Pages die App in einem Unterordner ausliefert.
- Pakete erst installieren, wenn die Roadmap-Phase sie braucht.
- Erledigte Punkte in `specs/roadmap.md` abhaken, sobald sie geprüft sind.
