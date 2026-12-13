import type { Option } from './actions';
import { getCatalog } from './catalog';
import { replaceTop } from './frames';
import { afterPlay } from './privileges';
import type { RoundActions } from './round';
import type { CardId, Frame, GameState, Seat, Transition } from './types';

export function secretCard(state: GameState, id: CardId) {
  const catalog = getCatalog(state.config.catalog);
  return (
    catalog.miracles.find((c) => c.id === id) ??
    catalog.intrigues.find((c) => c.id === id)
  );
}
type Secret = NonNullable<ReturnType<typeof secretCard>>;
type Source = 'hand' | 'duplicity' | 'revealed';
export type CardEffect = (
  state: GameState,
  actor: Seat,
  card: Secret,
) => Option['apply'] | null;

export function discardableCards(state: GameState, actor: Seat) {
  const player = state.players[actor];
  const ids = [...player.hand, ...player.privileges];
  if (state.supremacy?.owner === actor) ids.push('SUP');
  return ids;
}

// Les cartes de chaque famille rejoignent le dessous dans l'ordre choisi.
export function discardCards(
  state: GameState,
  actor: Seat,
  ids: readonly CardId[],
): GameState | null {
  const owned = new Set(discardableCards(state, actor));
  const discarded = new Set(ids);
  if (discarded.size !== ids.length || ids.some((id) => !owned.has(id)))
    return null;
  const players = state.players.slice();
  const player = players[actor];
  const piles = { ...state.piles };
  const bottom: GameState['piles'] = {
    miracle: [],
    intrigue: [],
    privilege: [],
  };
  for (const id of ids) {
    if (id === 'SUP') continue;
    const family = secretCard(state, id)?.family ?? 'privilege';
    bottom[family].push(id);
  }
  for (const family of ['miracle', 'intrigue', 'privilege'] as const) {
    if (bottom[family].length)
      piles[family] = [...piles[family], ...bottom[family]];
  }
  players[actor] = {
    ...player,
    hand: player.hand.filter((id) => !discarded.has(id)),
    privileges: player.privileges.filter((id) => !discarded.has(id)),
  };
  return {
    ...state,
    players,
    piles,
    supremacy: discarded.has('SUP') ? null : state.supremacy,
  };
}

export function playableCard(
  state: GameState,
  actor: Seat,
  id: CardId,
  source: Source = 'hand',
) {
  const card = secretCard(state, id);
  if (!card) return null;
  const player = state.players[actor];
  if (source === 'revealed') {
    if (card.family !== 'intrigue' || id !== state.piles.intrigue[0])
      return null;
  } else if (!player.hand.includes(id)) return null;
  if (source === 'duplicity')
    return player.rune === 'Mars' && player.invocations === 0 && card.sealed
      ? card
      : null;
  return !card.sealed || player.invocations > 0 ? card : null;
}

export function preparePlay(
  state: GameState,
  actor: Seat,
  id: CardId,
  effect: CardEffect,
  source: Source = 'hand',
): Option['apply'] | null {
  const card = playableCard(state, actor, id, source);
  if (!card) return null;
  // Les conditions comme le maximum de main d'I3 précèdent l'engagement.
  const apply = effect(state, actor, card);
  if (!apply) return null;
  return (current) => {
    const frame: Frame = {
      kind: 'resolve',
      actor,
      id: 'playedCard',
      held: [id],
      picked: [],
      step: 0,
      remaining: 0,
    };
    const pending = { ...current, stack: [...current.stack, frame] };
    if (source === 'revealed') {
      pending.piles = {
        ...current.piles,
        intrigue: current.piles.intrigue.slice(1),
      };
    } else {
      const player = current.players[actor];
      pending.players = current.players.slice();
      pending.players[actor] = {
        ...player,
        hand: player.hand.filter((c) => c !== id),
      };
    }
    const result = apply(pending);
    return {
      state: result.state,
      events: [
        { code: 'play', values: [actor, id], audience: 'public' },
        ...result.events,
      ],
    };
  };
}

export function cardActions(effect: CardEffect): RoundActions {
  return (state, actor) => {
    const options: Option[] = [];
    for (const card of state.players[actor].hand) {
      const apply = preparePlay(state, actor, card, effect);
      if (apply) options.push({ decision: { kind: 'play', card }, apply });
    }
    return options;
  };
}

// Après toutes les réponses, terminer cette carte avant le programme parent.
export function finishPlay(
  state: GameState,
  frame: Extract<Frame, { kind: 'resolve' }>,
): Transition {
  const card = secretCard(state, frame.held[0]);
  if (!card || frame.held.length !== 1)
    throw new Error('Carte en attente invalide');
  const piles = {
    ...state.piles,
    [card.family]: [...state.piles[card.family], card.id],
  };
  return afterPlay(replaceTop({ ...state, piles }), frame.actor, card.family);
}

export function revealIntrigue(
  state: GameState,
  actor: Seat,
  effect?: CardEffect,
): Transition | null {
  const [id, ...rest] = state.piles.intrigue;
  if (!id) return null;
  const apply = effect && preparePlay(state, actor, id, effect, 'revealed');
  if (apply) return apply(state);
  return {
    state: { ...state, piles: { ...state.piles, intrigue: [...rest, id] } },
    events: [{ code: 'reveal', values: [actor, id], audience: 'public' }],
  };
}
