import { computed, inject, signal, WritableSignal } from '@angular/core';
import { sameName } from './collection-file';
import { newSeed } from './new-seed';
import { BrowserStorage } from './storage';

/** Eine Wörterliste oder ein Fragenpool: alles mit Kennung und Namen. */
export interface NamedItem {
  id: string;
  name: string;
}

export type Origin = 'supplied' | 'changed' | 'own';

export interface CollectionConfig<T extends NamedItem> {
  /** Relativ, weil GitHub Pages die App in einem Unterordner ausliefert. */
  url: string;
  /** Schlüssel der Einträge in der Datei, zum Beispiel `lists`. */
  fileKey: string;
  storageKeys: { changed: string; own: string };
  /** Für Meldungen, zum Beispiel „Wörterlisten“. */
  label: string;
  /** Für Meldungen über einen Eintrag, zum Beispiel „Liste“. */
  itemLabel: string;
  isItems: (data: unknown) => data is T[];
  sameContent: (a: T, b: T) => boolean;
}

/**
 * Mitgelieferte Einträge aus einer statischen Datei, darüber lokale Änderungen, dazu eigene.
 * Gemeinsame Grundlage von Wörterlisten und Fragenpools.
 */
export abstract class CollectionStore<T extends NamedItem> {
  private readonly storage = inject(BrowserStorage);
  private readonly supplied = signal<readonly T[]>([]);
  private readonly changed: WritableSignal<readonly T[]>;
  private readonly own: WritableSignal<readonly T[]>;

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly suppliedItems = computed(() =>
    this.supplied().map((item) => this.changed().find((c) => c.id === item.id) ?? item),
  );
  readonly ownItems = computed(() =>
    [...this.own()].sort((a, b) => a.name.localeCompare(b.name, 'de')),
  );
  readonly items = computed<readonly T[]>(() => [...this.suppliedItems(), ...this.ownItems()]);
  /** Eigene und geänderte Einträge, also alles, was nur in diesem Browser liegt. */
  readonly localItems = computed(() =>
    this.items().filter((item) => this.origin(item.id) !== 'supplied'),
  );

  protected constructor(private readonly config: CollectionConfig<T>) {
    const { storageKeys, label, isItems } = config;
    this.changed = signal(
      this.storage.load(storageKeys.changed, `geänderte ${label}`, isItems) ?? [],
    );
    this.own = signal(this.storage.load(storageKeys.own, `eigene ${label}`, isItems) ?? []);
  }

  async load(): Promise<void> {
    this.status.set('loading');
    try {
      // Immer beim Server nachfragen, sonst bleibt nach einer Änderung bis zu 10 Minuten die alte
      // Datei aus dem Browser-Zwischenspeicher stehen.
      const response = await fetch(this.config.url, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const file = await response.json();
      const items = file?.[this.config.fileKey];
      if (!this.config.isItems(items)) throw new Error('Unerwartetes Format');
      this.supplied.set(items);
      this.status.set('ready');
    } catch (error) {
      console.error(`${this.config.label} konnten nicht geladen werden.`, error);
      this.status.set('error');
    }
  }

  origin(id: string): Origin {
    if (!this.supplied().some((item) => item.id === id)) return 'own';
    return this.changed().some((item) => item.id === id) ? 'changed' : 'supplied';
  }

  newId(): string {
    return `eigene-${newSeed().toString(36)}`;
  }

  save(item: T): void {
    const original = this.supplied().find((i) => i.id === item.id);
    if (!original) {
      this.setOwn([...this.own().filter((i) => i.id !== item.id), item]);
      return;
    }
    const others = this.changed().filter((i) => i.id !== item.id);
    // Der Name mitgelieferter Einträge bleibt fest.
    this.setChanged(
      this.config.sameContent(original, item)
        ? others
        : [...others, { ...item, name: original.name }],
    );
  }

  /** Löscht einen eigenen Eintrag. */
  remove(id: string): void {
    this.setOwn(this.own().filter((item) => item.id !== id));
  }

  /** Stellt einen mitgelieferten Eintrag wieder her. */
  reset(id: string): void {
    this.setChanged(this.changed().filter((item) => item.id !== id));
  }

  /** Inhalt der Exportdatei im selben Format wie die mitgelieferte Datei. */
  exportFile(): object {
    return { version: 1, [this.config.fileKey]: this.localItems() };
  }

  /** Teilt importierte Einträge auf und gleicht ihre Kennungen mit vorhandenen ab. */
  planImport(imported: readonly T[]): { added: T[]; existing: T[] } {
    const added: T[] = [];
    const existing: T[] = [];
    const targets = new Set<string>();
    const byName = (name: string) => this.items().find((i) => sameName(i.name, name));
    for (const item of imported) {
      const match = this.items().find((i) => i.id === item.id) ?? byName(item.name);
      const nameOwner = byName(item.name);
      if (match && (targets.has(match.id) || (nameOwner && nameOwner.id !== match.id))) {
        throw new Error(
          `${this.config.itemLabel} „${item.name}“ passt zu mehreren vorhandenen Einträgen.`,
        );
      }
      if (!match) {
        added.push(item);
        continue;
      }
      targets.add(match.id);
      if (!this.config.sameContent(match, item) || match.name !== item.name) {
        existing.push({ ...item, id: match.id });
      }
    }
    return { added, existing };
  }

  private setOwn(items: readonly T[]): void {
    this.own.set(items);
    this.storage.save(this.config.storageKeys.own, items);
  }

  private setChanged(items: readonly T[]): void {
    this.changed.set(items);
    this.storage.save(this.config.storageKeys.changed, items);
  }
}
