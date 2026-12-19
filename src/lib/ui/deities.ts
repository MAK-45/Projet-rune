import type { Rune } from '../engine/types';

// Les identifiants restent compatibles avec les parties enregistrées.
export const deities = {
  Saturne: 'Cthulhu',
  Mercure: 'Fafnir',
  Poseidon: 'Athéisme',
  Fortuna: 'Nirriti',
  Orcus: 'Anubis',
  Mars: 'Tiamat',
  Uranus: 'Janus',
  Minerve: 'Arachné',
} satisfies Record<Rune, string>;
