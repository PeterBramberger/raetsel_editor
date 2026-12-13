# Phase 5: Veröffentlichen

Stand: veröffentlicht unter https://peterbramberger.github.io/raetsel_editor/. Der Probelauf mit einem fehlschlagenden Pull Request steht noch aus. Baut auf Phase 4 auf.

## Ziel

Die App ist über GitHub Pages im Browser erreichbar und aktualisiert sich nach jeder geprüften Änderung.

## Entschieden

- **Öffentliches Repository.** Code, Specs und Wörterlisten sind damit für alle sichtbar.
- **Veröffentlicht wird bei jedem Push auf `main`,** aber nur, wenn Tests und Build fehlerfrei sind.

## Verhalten

- Ein Workflow in `.github/workflows/` führt nacheinander `npm ci`, Tests, Build und Veröffentlichung aus. Schlägt ein Schritt fehl, bleibt die alte Version online.
- Bei Pull Requests laufen nur Tests und Build.
- Der Build setzt `--base-href /<Repository-Name>/`. Lokal bleibt es bei `/`.

## Vor dem ersten Push

Was einmal öffentlich war, lässt sich nicht sicher zurückholen. Deshalb vorher prüfen:

- Keine Zugangsdaten in den Dateien und in der gesamten Git-Historie.
- `node_modules`, `dist` und `.angular` sind nicht eingecheckt.
- Für Commits ist die Noreply-Adresse von GitHub eingestellt, sonst ist die private E-Mail-Adresse öffentlich sichtbar.
- Wörterlisten und Specs enthalten nichts Privates, das nicht öffentlich werden soll.

## Aufgaben

- [x] Git-Repository anlegen und die Punkte oben prüfen
- [x] Öffentliches Repository auf GitHub anlegen
- [x] Workflow für Tests, Build und Veröffentlichung
- [x] `base-href` setzen und GitHub Pages auf „GitHub Actions" stellen
- [x] README um den Link zur App ergänzen

## Fertig, wenn

- die App unter der GitHub-Pages-Adresse startet und die Wörterlisten lädt,
- Neuladen, Speichern im Browser und PDF-Download dort funktionieren,
- ein absichtlich fehlschlagender Test in einem Pull Request als Fehler angezeigt wird.
