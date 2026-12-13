import type { Option } from './actions';
import { playableCard, preparePlay } from './cards';
import { getCatalog } from './catalog';
import { payCost } from './costs';
import { replaceTop, type SelectionFrame } from './frames';
import {
  buildAltar,
  movePriest,
  placePriest,
  readyPriests,
  reinforce,
  returnPriest,
} from './pieces';
import { gain } from './resources';

import type { Choice, GameState, Place, Seat } from './types';

type Effect = (state: GameState) => GameState | null;

// L'engagement et l'annonce publique attendent la dernière sélection.
function commit(
  state: GameState,
  actor: Seat,
  id: string,
  choices: Choice[],
  effect: Effect,
  mode: SelectionFrame['mode'],
) {
  return preparePlay(
    state,
    actor,
    id,
    () => (current) => {
      const next = effect(current);
      if (!next) throw new Error('Miracle sans réalisation');
      return {
        state: next,
        events: [
          {
            code: 'miracle',
            values: [actor, id, ...choices.map((c) => c.value)],
            audience: 'public',
          },
        ],
      };
    },
    mode,
  );
}

function crowd(state: GameState, actor: Seat) {
  const paid = payCost(state, actor, { followers: 4 });
  return paid && gain(paid, actor, 'crowds', 1);
}

export const miracleActions = (
  state: GameState,
  actor: Seat,
  mode: 'hand' | 'duplicity' = 'hand',
): Option[] => {
  if (!state.contest || state.contest.result) return [];
  const options: Option[] = [];
  for (const id of state.players[actor].hand) {
    const card = playableCard(state, actor, id, mode);
    if (card?.family !== 'miracle') continue;
    const decision = { kind: 'play', card: id } as const;
    if (card.effect === 'M6') {
      if (!crowd(state, actor)) continue;
      const apply = commit(
        state,
        actor,
        id,
        [],
        (current) => crowd(current, actor),
        mode,
      );
      if (apply) options.push({ decision, apply });
      continue;
    }
    const frame: SelectionFrame = {
      kind: 'select',
      id: 'miracle',
      mode,
      actor,
      source: decision,
      picked: [],
    };
    if (!miracleOptions(state, frame).length) continue;
    options.push({
      decision,
      apply: (current) => ({
        state: { ...current, stack: [...current.stack, frame] },
        events: [{ code: 'selection', values: [0], audience: [actor] }],
      }),
    });
  }
  return options;
};

export function miracleOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, source, picked } = frame;
  if (
    source === 'revealed' ||
    source.kind !== 'play' ||
    !state.contest ||
    state.contest.result
  )
    return [];
  const id = source.card;
  const card = playableCard(state, actor, id, frame.mode);
  if (card?.family !== 'miracle' || (picked.length && card.effect !== 'M2'))
    return [];
  const { at } = state.contest;
  const { places } = getCatalog(state.config.catalog);
  const followers = state.players[actor].followers;
  const options: Option[] = [];
  function offer(choice: Choice, effect: Effect) {
    if (!effect(state)) return;
    const apply = commit(
      state,
      actor,
      id,
      [...picked, choice],
      effect,
      frame.mode,
    );
    if (apply)
      options.push({
        decision: { kind: 'pick', choice },
        apply: (current) => apply(replaceTop(current)),
      });
  }
  if (card.effect === 'M7') {
    for (const value of ['followers', 'coins'] as const) {
      offer({ field: 'variant', value }, (current) =>
        gain(current, actor, value, card[value]),
      );
    }
    return options;
  }
  if (card.effect === 'M1') {
    if (followers < places[at].minFollowers) return [];
    for (const value of readyPriests(state, actor)) {
      offer({ field: 'piece', value }, (current) =>
        placePriest(current, actor, value, at),
      );
    }
    return options;
  }
  const here = Object.keys(state.pieces).filter((key) => {
    const { seat, zone } = state.pieces[key];
    return seat === actor && zone.kind === 'board' && zone.at === at;
  });
  if (card.effect === 'M2') {
    const destinations = (Object.keys(places).map(Number) as Place[]).filter(
      (to) => to > at && followers >= places[to].minFollowers,
    );
    if (!destinations.length) return [];
    if (!picked.length)
      return here.map((value) => {
        const choice = { field: 'piece', value } as const;
        return {
          decision: { kind: 'pick', choice },
          apply: (current) => ({
            state: replaceTop(current, { ...frame, picked: [choice] }),
            events: [{ code: 'selection', values: [1], audience: [actor] }],
          }),
        };
      });
    const { field, value } = picked[0];
    if (
      picked.length !== 1 ||
      field !== 'piece' ||
      typeof value !== 'string' ||
      !here.includes(value)
    )
      return [];
    for (const to of destinations)
      offer({ field: 'place', value: to }, (current) =>
        movePriest(current, actor, value, to),
      );
    return options;
  }
  for (const value of here) {
    const choice = { field: 'piece', value } as const;
    switch (card.effect) {
      case 'M3':
        offer(choice, (current) =>
          reinforce(current, actor, value, card.boost),
        );
        break;
      case 'M4':
        offer(choice, (current) => {
          const released = returnPriest(current, value);
          return released && gain(released, actor, 'coins', 7);
        });
        break;
      case 'M5':
        offer(choice, (current) => {
          const paid = payCost(current, actor, { followers: 3 });
          return paid && buildAltar(paid, actor, value);
        });
        break;
    }
  }
  return options;
}
