/** Zeichen, die die PDF-Standardschriften über Latin-1 hinaus kennen (Windows-1252). */
const EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const WITHOUT_DECOMPOSITION: Record<string, string> = {
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ı: 'i',
  ẞ: 'SS',
};

const isPrintable = (char: string) => /[ -~ -ÿ]/.test(char) || EXTRA.includes(char);

/**
 * Die Standardschriften decken Deutsch ab, aber zum Beispiel kein „ś“.
 * Solche Buchstaben verlieren ihr Zeichen, alles andere wird zu „?“.
 */
export function toPrintable(text: string): string {
  return Array.from(text.normalize('NFC'), (char) => {
    if (isPrintable(char)) return char;
    const base = WITHOUT_DECOMPOSITION[char] ?? char.normalize('NFD').replace(/\p{M}/gu, '');
    return base !== '' && [...base].every(isPrintable) ? base : '?';
  }).join('');
}
