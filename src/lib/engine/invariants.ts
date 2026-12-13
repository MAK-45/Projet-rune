import { getCatalog } from './catalog';
import type { Config, Family, GameState } from './types';

function check(ok: boolean, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}

function integer(
  n: number,
  label: string,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
) {
  check(Number.isSafeInteger(n) && n >= min && n <= max, `${label} invalide`);
}

export function assertConfig(config: Config) {
  check(config?.rules === 'prototype-1', 'Version des règles inconnue');
  const { power } = getCatalog(config.catalog);
  integer(config.seed, 'Seed', 0, 0xffffffff);
  check(Array.isArray(config.seats), 'Sièges absents');
  integer(config.seats.length, 'Nombre de sièges', 2, 5);
  const colors = new Set<string>();
  const fixed = new Set<string>();
  for (const seat of config.seats) {
    check(
      ['red', 'yellow', 'green', 'blue', 'black'].includes(seat?.color),
      'Couleur inconnue',
    );
    check(!colors.has(seat.color), 'Couleur répétée');
    colors.add(seat.color);
    if (seat.rune === 'random') continue;
    check(
      typeof seat.rune === 'string' && Object.hasOwn(power, seat.rune),
      'Rune inconnue',
    );
    check(!fixed.has(seat.rune), 'Rune répétée');
    fixed.add(seat.rune);
  }
}

function checkCards(state: GameState) {
  const catalog = getCatalog(state.config.catalog);
  const cards = new Map<string, Family>();
  for (const card of [
    ...catalog.miracles,
    ...catalog.intrigues,
    ...catalog.privileges,
  ])
    cards.set(card.id, card.family);
  const seen = new Set<string>();
  function visit(id: string, zone: Family | 'hand' | 'held') {
    const family = cards.get(id);
    check(family !== undefined, 'Carte inconnue');
    check(!seen.has(id), 'Carte dupliquée');
    check(
      zone === 'held' ||
        zone === family ||
        (zone === 'hand' && family !== 'privilege'),
      'Carte dans une zone incompatible',
    );
    seen.add(id);
  }
  for (const family of ['miracle', 'privilege', 'intrigue'] as const) {
    for (const id of state.piles[family]) visit(id, family);
  }
  check(state.market.length === 3, 'Taille du marché invalide');
  for (const id of state.market) if (id !== null) visit(id, 'privilege');
  for (const p of state.players) {
    for (const id of p.hand) visit(id, 'hand');
    for (const id of p.privileges) visit(id, 'privilege');
  }
  for (const frame of state.stack) {
    if (frame.kind === 'keep')
      for (const id of frame.drawn) visit(id, 'intrigue');
    if (frame.kind === 'resolve')
      for (const id of frame.held) visit(id, 'held');
  }
  check(seen.size === cards.size, 'Carte manquante');
}

function checkPieces({ pieces, players }: GameState) {
  const stakes = new Set<number>();
  const altars = new Set<string>();
  let total = 0;
  for (const [id, { seat, value, zone }] of Object.entries(pieces)) {
    integer(seat, 'Siège du Prêtre', 0, players.length - 1);
    if (value === 'patriarch') {
      check(id === seat + ':P', 'Identifiant du Patriarche invalide');
      check(
        zone.kind !== 'stock' && zone.kind !== 'altar',
        'Zone du Patriarche invalide',
      );
    } else {
      integer(value, 'Valeur du jeton', 1, 5);
      check(
        ['a', 'b', 'c'].some((copy) => id === `${seat}:${value}:${copy}`),
        'Identifiant du jeton invalide',
      );
    }
    check(
      ['ready', 'stock', 'ritual', 'altar', 'board'].includes(zone.kind),
      'Zone inconnue',
    );
    if (zone.kind !== 'board' && 'stake' in zone)
      throw new Error('Mise sans porteur');
    if (zone.kind === 'altar' || zone.kind === 'board')
      integer(zone.at, 'Lieu', 1, 13);
    if (zone.kind === 'altar') {
      const key = seat + ':' + zone.at;
      check(!altars.has(key), 'Autel en double');
      altars.add(key);
    }
    if (zone.kind === 'board') {
      integer(zone.boost, 'Renforcement');
      if (zone.stake === 0) continue;
      check(zone.at >= 3 && zone.stake === zone.at, 'Mise hors destination');
      check(!stakes.has(zone.at), 'Collision de mises');
      stakes.add(zone.at);
      total += zone.stake;
    }
  }
  // Les identifiants valides sont uniques et limités à 15 jetons et 1 figurine par siège.
  check(Object.keys(pieces).length === 16 * players.length, 'Prêtre manquant');
  return total;
}

function checkSeats(state: GameState) {
  function seat(index: number) {
    integer(index, 'Siège', 0, state.players.length - 1);
  }
  seat(state.first);
  if (state.lastWinner !== null) seat(state.lastWinner);
  if (state.celebrating !== null) seat(state.celebrating);
  if (state.supremacy) seat(state.supremacy.owner);
  if (state.outcome) seat(state.outcome.winner);
  if (state.contest) {
    const { control, result } = state.contest;
    if (control !== null) seat(control);
    if (result) {
      if (result.winner !== null) seat(result.winner);
      result.eligible.forEach(seat);
      result.usedCommunity.forEach(seat);
    }
  }
  for (const frame of state.stack) {
    if ('actor' in frame) seat(frame.actor);
    if ('queue' in frame) frame.queue.forEach(seat);
    if (frame.kind === 'give') seat(frame.to);
  }
}

export function assertInvariants(state: GameState) {
  assertConfig(state.config);
  integer(state.revision, 'Révision');
  integer(state.turn, 'Tour', 1);
  integer(state.rng, 'Générateur', 1, 0xffffffff);
  const { players, config } = state;
  check(players.length === config.seats.length, 'Nombre de joueurs invalide');
  checkSeats(state);
  const { power } = getCatalog(config.catalog);
  const runes = new Set<string>();
  let coins = checkPieces(state);
  let crowds = 0;
  for (const [i, p] of players.entries()) {
    const choice = config.seats[i];
    check(p.color === choice.color, 'Couleur du siège invalide');
    check(
      typeof p.rune === 'string' &&
        Object.hasOwn(power, p.rune) &&
        !runes.has(p.rune),
      'Rune invalide ou répétée',
    );
    check(
      choice.rune === 'random' || choice.rune === p.rune,
      'Rune imposée non respectée',
    );
    runes.add(p.rune);
    integer(p.followers, 'Fidèles', 0, 9);
    integer(p.invocations, 'Invocations', 0, 2);
    integer(p.placements, 'Nombre de poses');
    integer(p.coins, 'Pièces');
    integer(p.crowds, 'Foules');
    coins += p.coins;
    crowds += p.crowds;
  }
  check(coins <= 100, 'Banque négative');
  check(crowds <= 16, 'Stock de Foules négatif');
  checkCards(state);
}
