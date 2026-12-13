import { inject, Injectable } from '@angular/core';
import { createPuzzle, PuzzleResult, PuzzleSettings } from '../puzzles/create-puzzle';
import { Puzzle } from '../puzzles/puzzle';
import { newSeed } from '../shared/new-seed';
import { UnplacedDialog } from './unplaced-dialog';

interface Draft {
  seed: number;
  result: PuzzleResult;
}

const MAX_TRIES = 5;

/** Erzeugt Rätsel für das Heft und fragt bei Wörtern ohne Platz einmal nach. */
@Injectable({ providedIn: 'root' })
export class PuzzleMaker {
  private readonly unplacedDialog = inject(UnplacedDialog);

  /**
   * `preview` zählt mit und wurde schon gezeigt, deshalb fragt das Popup nur nach den übrigen.
   * Es können weniger Rätsel zurückkommen, wenn die Einstellungen kaum eines zulassen.
   */
  async create(
    settings: PuzzleSettings,
    title: string,
    amount: number,
    preview?: Draft,
  ): Promise<{ puzzles: Puzzle[]; settings: PuzzleSettings }> {
    const drafts = preview ? [preview] : [];
    while (drafts.length < amount) {
      const draft = this.draft(settings, title);
      if (!draft) break;
      drafts.push(draft);
    }

    const unplaced = drafts.filter((d) => d !== preview).flatMap((d) => d.result.unplaced);
    if (settings.type === 'word-search' && unplaced.length > 0) {
      const seeds = drafts.map((d) => d.seed);
      const size = await this.unplacedDialog.ask(settings, seeds, unplaced);
      if (size !== null) {
        settings = { ...settings, size };
        for (const draft of drafts) draft.result = createPuzzle(settings, title, draft.seed);
      }
    }
    return { puzzles: drafts.flatMap((d) => d.result.puzzle ?? []), settings };
  }

  private draft(settings: PuzzleSettings, title: string): Draft | null {
    for (let i = 0; i < MAX_TRIES; i++) {
      const seed = newSeed();
      const result = createPuzzle(settings, title, seed);
      if (result.puzzle) return { seed, result };
    }
    return null;
  }
}
