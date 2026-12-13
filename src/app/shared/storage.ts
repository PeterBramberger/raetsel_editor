import { computed, inject, Injectable, signal } from '@angular/core';
import { DialogService } from './dialog';

const VERSION = 1;
const PREFIX = 'raetsel-editor.';

/** Speichert Daten mit Versionsnummer in `localStorage`. Probleme stehen in `problems`. */
@Injectable({ providedIn: 'root' })
export class BrowserStorage {
  private readonly dialogs = inject(DialogService);
  private readonly unreadable = new Set<string>();
  private readonly problemByKey = signal<ReadonlyMap<string, string>>(new Map());
  readonly problems = computed(() => [...new Set(this.problemByKey().values())]);

  /** Liefert `null`, wenn nichts oder nichts Lesbares gespeichert ist. `name` ist für Meldungen. */
  load<T>(key: string, name: string, isValid: (data: unknown) => data is T): T | null {
    let raw: string | null;
    try {
      raw = localStorage.getItem(PREFIX + key);
    } catch {
      this.setProblem(
        key,
        'Der Browser erlaubt kein Speichern. Änderungen gehen beim Schließen verloren.',
      );
      return null;
    }
    if (raw === null) return null;
    try {
      const stored = JSON.parse(raw);
      if (stored?.version === VERSION && isValid(stored.data)) return stored.data;
    } catch {
      // Kein gültiges JSON: wird unten wie andere unlesbare Daten behandelt.
    }
    this.unreadable.add(key);
    this.setProblem(
      key,
      `Gespeicherte Daten sind unlesbar (${name}) und werden nicht überschrieben. Neue Änderungen daran werden nicht gespeichert.`,
    );
    void this.askToDiscard(key, name);
    return null;
  }

  save(key: string, data: unknown): void {
    if (this.unreadable.has(key)) return;
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify({ version: VERSION, data }));
      this.setProblem(key, null);
    } catch {
      this.setProblem(
        key,
        'Speichern im Browser ist fehlgeschlagen, der Speicher ist voll oder gesperrt. Änderungen gehen beim Schließen verloren.',
      );
    }
  }

  private async askToDiscard(key: string, name: string): Promise<void> {
    const discard = await this.dialogs.ask({
      title: 'Gespeicherte Daten sind unlesbar',
      text: `Betroffen: ${name}. Beim Verwerfen werden diese Daten gelöscht und du beginnst neu. Beim Behalten bleiben sie unverändert, neue Änderungen daran werden aber nicht gespeichert.`,
      buttons: [
        { label: 'Behalten', value: false, primary: true },
        { label: 'Verwerfen', value: true },
      ],
      escape: false,
    });
    if (!discard) return;
    this.unreadable.delete(key);
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      // Beim nächsten Speichern erscheint die passende Meldung.
    }
    this.setProblem(key, null);
  }

  private setProblem(key: string, text: string | null): void {
    if ((this.problemByKey().get(key) ?? null) === text) return;
    this.problemByKey.update((problems) => {
      const next = new Map(problems);
      if (text === null) next.delete(key);
      else next.set(key, text);
      return next;
    });
  }
}
