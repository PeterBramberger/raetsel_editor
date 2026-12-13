import { generateSearch, LETTERS, SearchResult } from './search-generator';
import { selectWords } from './select-words';

export interface SearchSettings {
  type: 'word-search';
  /** Wörter, aus denen gewählt wird. */
  words: string[];
  wordCount: number;
  size: number;
}

export interface WordSearchResult extends SearchResult {
  /** So viele Wörter fehlen, weil sich die übrigen überschneiden. */
  missing: number;
}

export interface SizePreset {
  label: string;
  size: number;
  wordCount: number;
}

export const WORD_SEARCH_SIZES: readonly SizePreset[] = [
  { label: 'Klein', size: 15, wordCount: 10 },
  { label: 'Mittel', size: 20, wordCount: 15 },
  { label: 'Groß', size: 25, wordCount: 20 },
];

export function createWordSearch(
  settings: Omit<SearchSettings, 'type'>,
  title: string,
  seed: number,
): WordSearchResult {
  const { words, missing } = selectWords(settings.words, settings.wordCount, seed);
  const result = generateSearch({
    type: 'word-search',
    title,
    words,
    columns: settings.size,
    rows: settings.size,
    alphabet: LETTERS,
    seed,
  });
  return { ...result, missing };
}
