import { computed, inject, Injectable, signal } from '@angular/core';
import { newSeed } from '../shared/new-seed';
import { BrowserStorage } from '../shared/storage';
import { isWordlists, sameName } from './validation';
import { Wordlist, WordlistFile } from './wordlist';

export type Origin = 'supplied' | 'changed' | 'own';

const sameWords = (a: Wordlist, b: Wordlist) =>
  a.words.length === b.words.length && a.words.every((word, i) => word === b.words[i]);

/** Mitgelieferte Listen, darüber lokale Änderungen, dazu eigene Listen. */
@Injectable({ providedIn: 'root' })
export class WordlistStore {
  private readonly storage = inject(BrowserStorage);
  private readonly supplied = signal<readonly Wordlist[]>([]);
  private readonly changed = signal<readonly Wordlist[]>(
    this.storage.load('changed-lists', 'geänderte Wörterlisten', isWordlists) ?? [],
  );
  private readonly own = signal<readonly Wordlist[]>(
    this.storage.load('own-lists', 'eigene Wörterlisten', isWordlists) ?? [],
  );

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly suppliedLists = computed(() =>
    this.supplied().map((list) => this.changed().find((c) => c.id === list.id) ?? list),
  );
  readonly ownLists = computed(() =>
    [...this.own()].sort((a, b) => a.name.localeCompare(b.name, 'de')),
  );
  readonly lists = computed<readonly Wordlist[]>(() => [
    ...this.suppliedLists(),
    ...this.ownLists(),
  ]);
  /** Eigene und geänderte Listen, also alles, was nur in diesem Browser liegt. */
  readonly localLists = computed(() =>
    this.lists().filter((list) => this.origin(list.id) !== 'supplied'),
  );

  async load(): Promise<void> {
    this.status.set('loading');
    try {
      // Relativ, weil GitHub Pages die App in einem Unterordner ausliefert.
      const response = await fetch('data/wordlists.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const file: WordlistFile = await response.json();
      if (!isWordlists(file.lists)) throw new Error('Unerwartetes Format');
      this.supplied.set(file.lists);
      this.status.set('ready');
    } catch (error) {
      console.error('Wörterlisten konnten nicht geladen werden.', error);
      this.status.set('error');
    }
  }

  origin(id: string): Origin {
    if (!this.supplied().some((list) => list.id === id)) return 'own';
    return this.changed().some((list) => list.id === id) ? 'changed' : 'supplied';
  }

  newId(): string {
    return `eigene-${newSeed().toString(36)}`;
  }

  save(list: Wordlist): void {
    const original = this.supplied().find((l) => l.id === list.id);
    if (!original) {
      this.setOwn([...this.own().filter((l) => l.id !== list.id), list]);
      return;
    }
    const others = this.changed().filter((l) => l.id !== list.id);
    // Der Name mitgelieferter Listen bleibt fest.
    this.setChanged(
      sameWords(original, list) ? others : [...others, { ...list, name: original.name }],
    );
  }

  /** Löscht eine eigene Liste. */
  remove(id: string): void {
    this.setOwn(this.own().filter((list) => list.id !== id));
  }

  /** Stellt eine mitgelieferte Liste wieder her. */
  reset(id: string): void {
    this.setChanged(this.changed().filter((list) => list.id !== id));
  }

  exportFile(): WordlistFile {
    return { version: 1, lists: this.localLists() };
  }

  /** Teilt importierte Listen auf und gleicht ihre Kennungen mit vorhandenen Listen ab. */
  planImport(imported: readonly Wordlist[]): { added: Wordlist[]; existing: Wordlist[] } {
    const added: Wordlist[] = [];
    const existing: Wordlist[] = [];
    const targets = new Set<string>();
    for (const list of imported) {
      const match =
        this.lists().find((l) => l.id === list.id) ??
        this.lists().find((l) => sameName(l.name, list.name));
      const nameOwner = this.lists().find((l) => sameName(l.name, list.name));
      if (match && (targets.has(match.id) || (nameOwner && nameOwner.id !== match.id))) {
        throw new Error(`Liste „${list.name}“ passt zu mehreren vorhandenen Listen.`);
      }
      if (!match) {
        added.push(list);
        continue;
      }
      targets.add(match.id);
      if (!sameWords(match, list) || match.name !== list.name) {
        existing.push({ ...list, id: match.id });
      }
    }
    return { added, existing };
  }

  private setOwn(lists: readonly Wordlist[]): void {
    this.own.set(lists);
    this.storage.save('own-lists', lists);
  }

  private setChanged(lists: readonly Wordlist[]): void {
    this.changed.set(lists);
    this.storage.save('changed-lists', lists);
  }
}
