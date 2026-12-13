/** Schreibweise im Gitter: Großbuchstaben ohne Umlaute, Leer- und Bindestriche. */
export function toGridText(text: string): string {
  return text
    .normalize('NFC')
    .toUpperCase() // macht aus ß bereits SS
    .replaceAll('Ä', 'AE')
    .replaceAll('Ö', 'OE')
    .replaceAll('Ü', 'UE')
    .replaceAll('ẞ', 'SS')
    .replace(/[\s-]/g, '');
}
