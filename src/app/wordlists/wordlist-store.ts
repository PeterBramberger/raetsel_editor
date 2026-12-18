import { Injectable } from '@angular/core';
import { CollectionStore } from '../shared/collection-store';
import { isWordlists } from './validation';
import { Wordlist } from './wordlist';

export type { Origin } from '../shared/collection-store';

/** Mitgelieferte Listen, darüber lokale Änderungen, dazu eigene Listen. */
@Injectable({ providedIn: 'root' })
export class WordlistStore extends CollectionStore<Wordlist> {
  readonly lists = this.items;
  readonly suppliedLists = this.suppliedItems;
  readonly ownLists = this.ownItems;
  readonly localLists = this.localItems;

  constructor() {
    super({
      url: 'data/wordlists.json',
      fileKey: 'lists',
      storageKeys: { changed: 'changed-lists', own: 'own-lists' },
      label: 'Wörterlisten',
      itemLabel: 'Liste',
      isItems: isWordlists,
      sameContent: (a, b) =>
        a.words.length === b.words.length && a.words.every((word, i) => word === b.words[i]),
    });
  }
}
