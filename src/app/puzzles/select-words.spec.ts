import wordlists from '../../../public/data/wordlists.json';
import { toGridText } from './grid-text';
import { overlaps, selectWords } from './select-words';

describe('toGridText', () => {
  it('wandelt Umlaute, ß, Leer- und Bindestriche um', () => {
    expect(toGridText('Süße Äpfel-Öle')).toBe('SUESSEAEPFELOELE');
    expect(toGridText('Übung')).toBe('UEBUNG');
  });
});

describe('selectWords', () => {
  it('erkennt Teilwörter vorwärts und rückwärts', () => {
    expect(overlaps('SEE', 'STAUSEE')).toBe(true);
    expect(overlaps('BROT', 'TOR')).toBe(true);
    expect(overlaps('WALD', 'WIESE')).toBe(false);
  });

  it('wählt aus allen mitgelieferten Listen 20 Wörter ohne Teilwort-Paar', () => {
    for (const list of wordlists.lists) {
      for (let seed = 0; seed < 20; seed++) {
        const { words, missing } = selectWords(list.words, 20, seed);
        expect(missing).toBe(0);
        expect(words).toHaveLength(20);
        const texts = words.map(toGridText);
        texts.forEach((a, i) =>
          texts.slice(i + 1).forEach((b) => expect(overlaps(a, b), `${a}/${b}`).toBe(false)),
        );
      }
    }
  });

  it('nennt die fehlende Anzahl und zählt gleiche Wörter einmal', () => {
    const result = selectWords(['See', 'Stausee', 'Kueche', 'Küche', 'Wald'], 5, 1);
    expect(result.words).toHaveLength(3);
    expect(result.missing).toBe(2);
  });

  it('ist reproduzierbar', () => {
    const words = wordlists.lists[0].words;
    expect(selectWords(words, 10, 5)).toEqual(selectWords(words, 10, 5));
    expect(selectWords(words, 10, 5)).not.toEqual(selectWords(words, 10, 6));
  });
});
