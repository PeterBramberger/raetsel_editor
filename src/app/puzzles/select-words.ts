import { toGridText } from './grid-text';
import { createRandom, shuffle } from './random';

export interface WordSelection {
  words: string[];
  /** So viele Wörter fehlen zur gewünschten Anzahl. */
  missing: number;
}

const MAX_ATTEMPTS = 50;

/** Wahr, wenn eines der Wörter vorwärts oder rückwärts im anderen steckt. Erwartet Gitterschreibweise. */
export function overlaps(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return long.includes(short) || long.includes([...short].reverse().join(''));
}

/** Wählt zufällig Wörter, von denen keines in einem anderen steckt. */
export function selectWords(words: readonly string[], count: number, seed: number): WordSelection {
  const random = createRandom(seed);
  const candidates = words
    .map((word) => ({ word, text: toGridText(word) }))
    .filter((candidate) => candidate.text !== '');

  let best: typeof candidates = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS && best.length < count; attempt++) {
    const chosen: typeof candidates = [];
    for (const candidate of shuffle(candidates, random)) {
      if (chosen.length === count) break;
      if (!chosen.some((other) => overlaps(other.text, candidate.text))) chosen.push(candidate);
    }
    if (chosen.length > best.length) best = chosen;
    if (candidates.length === best.length) break;
  }
  return { words: best.map((c) => c.word), missing: Math.max(0, count - best.length) };
}
