import wordlists from '../../../public/data/wordlists.json';
import { toGridText } from './grid-text';
import { SearchPuzzle } from './puzzle';
import { DIRECTIONS, generateSearch, LETTERS } from './search-generator';
import { createWordSearch } from './word-search';

const generate = (words: string[], size: number, seed = 1) =>
  generateSearch({
    type: 'word-search',
    title: 'Test',
    words,
    columns: size,
    rows: size,
    alphabet: LETTERS,
    seed,
  });

function problems(puzzle: SearchPuzzle): string[] {
  return puzzle.placements
    .filter(
      ({ text, cells }) => cells.map((c) => puzzle.grid[c.y]?.[c.x]).join('') !== toGridText(text),
    )
    .map((p) => p.text);
}

describe('generateSearch', () => {
  it('bringt 20 Wörter aus jeder Liste mit 100 Startwerten in 25×25 unter', () => {
    for (const list of wordlists.lists) {
      for (let seed = 0; seed < 100; seed++) {
        const { puzzle, unplaced, missing } = createWordSearch(
          { words: list.words, wordCount: 20, size: 25 },
          list.name,
          seed,
        );
        if (unplaced.length || missing || puzzle.placements.length !== 20) {
          throw new Error(`${list.id}, Startwert ${seed}: ${unplaced} fehlen`);
        }
        if (problems(puzzle).length) throw new Error(`${list.id}, ${seed}: ${problems(puzzle)}`);
      }
    }
  }, 120_000);

  it('kreuzt Wörter nur auf gleichen Buchstaben', () => {
    let crossings = 0;
    for (let seed = 0; seed < 50; seed++) {
      const { puzzle } = generate(
        ['Ananas', 'Banane', 'Kanada', 'Panama', 'Sahara', 'Alaska'],
        7,
        seed,
      );
      expect(problems(puzzle)).toEqual([]);
      const cells = puzzle.placements.flatMap((p) => p.cells.map((c) => `${c.x},${c.y}`));
      crossings += cells.length - new Set(cells).size;
    }
    expect(crossings).toBeGreaterThan(0);
  });

  it('nutzt alle acht Richtungen', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const [a, b] = generate(['Steinpilz'], 15, seed).puzzle.placements[0].cells;
      seen.add(`${b.x - a.x},${b.y - a.y}`);
    }
    expect(seen).toEqual(new Set(DIRECTIONS.map((d) => d.join())));
  });

  it('ist mit gleichem Startwert reproduzierbar', () => {
    expect(generate(['Wald', 'Wiese'], 10, 4)).toEqual(generate(['Wald', 'Wiese'], 10, 4));
    expect(generate(['Wald', 'Wiese'], 10, 4).puzzle.grid).not.toEqual(
      generate(['Wald', 'Wiese'], 10, 5).puzzle.grid,
    );
  });

  it('füllt nur mit A bis Z und behält die normale Schreibweise in der Lösung', () => {
    const { puzzle } = generate(['Süße Äpfel', 'Öl-Ofen'], 15);
    expect(puzzle.grid.flat().every((letter) => /^[A-Z]$/.test(letter))).toBe(true);
    expect(puzzle.placements.map((p) => p.text)).toEqual(['Süße Äpfel', 'Öl-Ofen']);
    expect(problems(puzzle)).toEqual([]);
  });

  it('meldet zu lange Wörter und platziert den Rest', () => {
    const { puzzle, unplaced } = generate(['Selbstverwirklichung', 'Wald'], 15);
    expect(unplaced).toEqual(['Selbstverwirklichung']);
    expect(puzzle.placements.map((p) => p.text)).toEqual(['Wald']);
  });

  it('endet bei zu vollem Gitter und nennt die übrigen Wörter', () => {
    const words = ['ABCD', 'EFGH', 'IJKL', 'MNOP', 'QRST'];
    const { puzzle, unplaced } = generate(words, 4);
    expect(unplaced.length).toBeGreaterThan(0);
    expect([...puzzle.placements.map((p) => p.text), ...unplaced].sort()).toEqual(words);
  });
});
