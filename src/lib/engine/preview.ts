import { ordered, type Option } from './actions';
import { scoreContest, currentContest } from './contest';
import { finishPlay } from './cards';
import { resumeAbility } from './abilities/nested';
import { placeRules } from './places';
import type { Frame, GameState, Place, Seat } from './types';
import type { View } from './view';

// Reconstruction depuis le seul écran privé. Les cartes anonymes n'ont aucun effet.
// Une projection s'arrête aux réponses et aux révélations, avant le prochain siège.
export function position(view: View, actor: Seat): GameState {
  const {
    turn,
    revision,
    first,
    lastWinner,
    celebrating,
    supremacy,
    contest,
    pieces,
    market,
    outcome,
  } = view;
  const players = view.players.map((p, i) => ({
    ...p,
    hand:
      i === actor
        ? view.hand
        : Array<string>(p.miracles + p.intrigues).fill('?'),
  }));
  const frame: Frame = view.selection ?? {
    kind: view.window as 'round',
    queue: [actor],
  };
  return {
    turn,
    revision,
    first,
    lastWinner,
    celebrating,
    supremacy,
    contest,
    pieces,
    market,
    outcome,
    players,
    config: {
      seed: 0,
      catalog: view.catalog,
      rules: 'prototype-1',
      seats: players.map(({ rune, color }) => ({ rune, color })),
    },
    rng: 1,
    stack: [frame],
    piles: {
      miracle: Array<string>(view.piles.miracle).fill('?'),
      intrigue: Array<string>(view.piles.intrigue).fill('?'),
      privilege: [],
    },
  };
}

export function ranking(state: GameState, at: Place) {
  const contest =
    state.contest?.at === at
      ? state.contest
      : { at, control: null, blocked: false, invert: false, result: null };
  return currentContest(scoreContest({ ...state, contest })).result!;
}

const rules = placeRules();
export function previewOptions(state: GameState, actor: Seat) {
  const frame = state.stack.at(-1)!;
  return ordered(rules.options(state, frame, actor));
}
export function preview(state: GameState, option: Option) {
  const frame = state.stack.at(-1);
  if (
    frame?.kind === 'select' &&
    frame.id === 'E2' &&
    state.piles.intrigue.length
  )
    return state;
  let next = option.apply(state).state;
  for (;;) {
    const top = next.stack.at(-1);
    if (top?.kind !== 'resolve' || top.id === 'F3') return next;
    next = (
      top.id === 'playedCard' ? finishPlay(next, top) : resumeAbility(next, top)
    ).state;
  }
}
