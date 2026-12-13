import { inject, Injectable } from '@angular/core';
import { findFittingSize } from '../puzzles/fitting-size';
import { SearchSettings } from '../puzzles/word-search';
import { DialogService } from '../shared/dialog';

/** Popup für Wörter, die nicht ins Gitter passen. */
@Injectable({ providedIn: 'root' })
export class UnplacedDialog {
  private readonly dialogs = inject(DialogService);

  /** Liefert die neue Gittergröße oder `null` für „ohne diese Wörter“. */
  ask(
    settings: SearchSettings,
    seeds: readonly number[],
    unplaced: readonly string[],
  ): Promise<number | null> {
    const size = findFittingSize(settings, seeds);
    const without = { label: 'Ohne diese Wörter erstellen', value: null, primary: size === null };
    return this.dialogs.ask<number | null>({
      title: 'Nicht alle Wörter passen',
      text:
        `Im ${settings.size}×${settings.size}-Gitter ist für die folgenden Wörter kein Platz.` +
        (size === null ? ' Auch ein größeres Gitter reicht dafür nicht.' : ''),
      items: [...new Set(unplaced)],
      buttons:
        size === null
          ? [without]
          : [{ label: `Auf ${size}×${size} vergrößern`, value: size, primary: true }, without],
      escape: null,
    });
  }
}
