import { createWordSearch, SearchSettings, WORD_SEARCH_SIZES } from './word-search';

/** Die kleinste größere Größe, in der bei allen Startwerten jedes Wort Platz hat, sonst `null`. */
export function findFittingSize(settings: SearchSettings, seeds: readonly number[]): number | null {
  const fitting = WORD_SEARCH_SIZES.filter(({ size }) => size > settings.size).find(({ size }) =>
    seeds.every((seed) => createWordSearch({ ...settings, size }, '', seed).unplaced.length === 0),
  );
  return fitting?.size ?? null;
}
