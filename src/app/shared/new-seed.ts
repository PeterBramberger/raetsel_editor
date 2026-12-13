/** Neuer Startwert für einen Generator. Die Generatoren selbst würfeln nur mit diesem Wert. */
export function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}
