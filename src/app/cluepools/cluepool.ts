import { ClueEntry } from '../puzzles/puzzle';

export type { ClueEntry } from '../puzzles/puzzle';

export interface CluePool {
  id: string;
  name: string;
  entries: ClueEntry[];
}

/** Format von `public/data/cluepools.json` und der exportierten Datei. */
export interface CluePoolFile {
  version: 1;
  pools: CluePool[];
}
