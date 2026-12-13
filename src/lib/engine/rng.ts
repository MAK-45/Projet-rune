const max = 0xffffffff;

// Une instance par distribution. Seul l'entier courant est conservé dans la partie.
export class Rng {
  #state: number;

  constructor(seed: number) {
    if (!Number.isInteger(seed) || seed < 0 || seed > max)
      throw new RangeError('Seed hors uint32');
    this.#state = seed || 1;
  }

  get state() {
    return this.#state;
  }

  next() {
    let x = this.#state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.#state = x >>> 0;
    return this.#state;
  }

  below(bound: number) {
    if (!Number.isInteger(bound) || bound < 1 || bound > max)
      throw new RangeError('Borne de tirage invalide');
    // Le cycle ne produit jamais zéro. Écarter la fin du cycle incomplet.
    const limit = bound * Math.floor(max / bound);
    let x = this.next();
    while (x > limit) x = this.next();
    return (x - 1) % bound;
  }

  shuffle<T>(input: readonly T[]): T[] {
    const items = [...input];
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.below(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
}
