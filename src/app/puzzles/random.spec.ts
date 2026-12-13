import { createRandom, randomInt, shuffle } from './random';

describe('random', () => {
  it('liefert bei gleichem Startwert dieselbe Folge', () => {
    const draw = (seed: number) => {
      const random = createRandom(seed);
      return Array.from({ length: 20 }, () => random());
    };
    expect(draw(7)).toEqual(draw(7));
    expect(draw(7)).not.toEqual(draw(8));
  });

  it('bleibt in den Grenzen und trifft alle Werte', () => {
    const random = createRandom(1);
    const values = Array.from({ length: 1000 }, () => randomInt(random, 6));
    expect(new Set(values)).toEqual(new Set([0, 1, 2, 3, 4, 5]));
  });

  it('mischt ohne Verlust und ohne die Eingabe zu ändern', () => {
    const input = [1, 2, 3, 4, 5];
    expect(shuffle(input, createRandom(3)).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});
