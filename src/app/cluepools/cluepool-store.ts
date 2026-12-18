import { Injectable } from '@angular/core';
import { CollectionStore } from '../shared/collection-store';
import { CluePool } from './cluepool';
import { isCluePools } from './validation';

/** Mitgelieferte Fragenpools, darüber lokale Änderungen, dazu eigene Pools. */
@Injectable({ providedIn: 'root' })
export class CluePoolStore extends CollectionStore<CluePool> {
  constructor() {
    super({
      url: 'data/cluepools.json',
      fileKey: 'pools',
      storageKeys: { changed: 'changed-pools', own: 'own-pools' },
      label: 'Fragenpools',
      itemLabel: 'Pool',
      isItems: isCluePools,
      sameContent: (a, b) =>
        a.entries.length === b.entries.length &&
        a.entries.every(
          (entry, i) => entry.answer === b.entries[i].answer && entry.clue === b.entries[i].clue,
        ),
    });
  }
}
